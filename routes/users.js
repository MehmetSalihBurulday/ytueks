const express = require('express');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const User = require('../models/User');
const { auth, adminOnly, superAdminOnly } = require('../middleware/auth');
const { 
    COMMUNITY_ADMIN_ROLES, 
    ALLOWED_ROLES, 
    ROLE_LABELS, 
    isAnyAdmin, 
    isSuperAdmin,
    getAccessibleCommunities 
} = require('../config/roles');

const router = express.Router();

// Tüm üyeleri getir (Admin - sadece erişebildiği topluluklar)
router.get('/', auth, adminOnly, async (req, res) => {
    try {
        const currentUser = await User.findByPk(req.userId);
        const accessibleCommunities = getAccessibleCommunities(currentUser);

        // Super admin tüm üyeleri görebilir.
        if (isSuperAdmin(currentUser)) {
            const users = await User.findAll({
                attributes: { exclude: ['password'] }
            });
            return res.json(users);
        }

        // Postgres'te overlap operatörünü kullan, SQLite'ta uygulama katmanında filtrele.
        if (sequelize.getDialect() === 'postgres') {
            const users = await User.findAll({
                where: {
                    memberOfCommunities: {
                        [Op.overlap]: accessibleCommunities
                    }
                },
                attributes: { exclude: ['password'] }
            });
            return res.json(users);
        }

        const allUsers = await User.findAll({
            attributes: { exclude: ['password'] }
        });

        const users = allUsers.filter((user) => {
            const memberships = Array.isArray(user.memberOfCommunities) ? user.memberOfCommunities : [];
            return memberships.some((community) => accessibleCommunities.includes(community));
        });
        
        res.json(users);
    } catch (error) {
        console.error('Users list error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Bir üyeyi getir
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id, {
            attributes: { exclude: ['password'] }
        });
        
        if (!user) {
            return res.status(404).json({ message: 'Üye bulunamadı' });
        }

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Profil güncelle
router.put('/:id', auth, async (req, res) => {
    try {
        // Yetki kontrol et
        if (String(req.params.id) !== String(req.userId)) {
            const user = await User.findByPk(req.userId);
            if (!isAnyAdmin(user)) {
                return res.status(403).json({ message: 'Yetkiniz yok' });
            }
        }

        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'Üye bulunamadı' });
        }

        const updatePayload = {};
        const allowedFields = ['firstName', 'lastName', 'phone', 'faculty', 'interests', 'experienceLevel', 'profileImage'];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updatePayload[field] = req.body[field];
            }
        });

        await user.update(updatePayload);

        res.json({
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            faculty: user.faculty,
            interests: user.interests,
            experienceLevel: user.experienceLevel,
            profileImage: user.profileImage,
            role: user.role
        });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Üye deaktif et/aktif et (Admin)
router.put('/:id/status', auth, adminOnly, async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'Üye bulunamadı' });
        }

        await user.update({ isActive: req.body.isActive });

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Üye rolü değiştir (Admin)
router.put('/:id/role', auth, adminOnly, async (req, res) => {
    try {
        const { role } = req.body;
        const currentUser = await User.findByPk(req.userId);

        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({ message: 'Geçersiz rol' });
        }

        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'Üye bulunamadı' });
        }

        if (role === 'super_admin' && String(req.params.id) === String(req.userId)) {
            return res.status(400).json({ message: 'Kendi süper admin rolünüzü bu uçtan değiştiremezsiniz' });
        }

        // Super admin: her rolü atayabilir
        // Diger adminler: sadece member <-> editor arasında geçiş yapabilir
        if (!isSuperAdmin(currentUser)) {
            const allowedByAdmin = ['member', 'editor'];
            if (!allowedByAdmin.includes(role)) {
                return res.status(403).json({ message: 'Sadece editor rolü atayabilirsiniz' });
            }

            if (!allowedByAdmin.includes(user.role)) {
                return res.status(403).json({ message: 'Sadece member/editor kullanıcılar arasında rol değişimi yapabilirsiniz' });
            }
        }

        if (COMMUNITY_ADMIN_ROLES.includes(role)) {
            const existingCommunityAdmin = await User.findOne({
                where: {
                    role,
                    isActive: true
                }
            });

            if (existingCommunityAdmin && String(existingCommunityAdmin.id) !== String(user.id)) {
                return res.status(400).json({
                    message: `Bu topluluk için zaten admin atanmış: ${existingCommunityAdmin.firstName} ${existingCommunityAdmin.lastName}`
                });
            }
        }

        await user.update({ role });

        const cleanUser = user.toJSON();
        delete cleanUser.password;

        res.json({
            user: cleanUser,
            roleLabel: ROLE_LABELS[user.role] || user.role
        });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Roller listesi (Süper Admin)
router.get('/meta/roles', auth, superAdminOnly, async (req, res) => {
    try {
        const assignedCommunityAdmins = await User.findAll({
            where: { role: { [Op.in]: COMMUNITY_ADMIN_ROLES }, isActive: true },
            attributes: ['id', 'firstName', 'lastName', 'email', 'role']
        });

        const assignedByRole = assignedCommunityAdmins.reduce((acc, current) => {
            acc[current.role] = current;
            return acc;
        }, {});

        res.json({
            roles: ALLOWED_ROLES.map((role) => ({
                value: role,
                label: ROLE_LABELS[role] || role,
                takenBy: COMMUNITY_ADMIN_ROLES.includes(role) ? (assignedByRole[role] || null) : null
            }))
        });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

module.exports = router;
