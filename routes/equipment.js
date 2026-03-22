const express = require('express');
const Equipment = require('../models/Equipment');
const { auth, adminOnly } = require('../middleware/auth');
const { 
    isAnyAdmin, 
    isSuperAdmin, 
    canManageCommunity, 
    getAccessibleCommunities 
} = require('../config/roles');
const User = require('../models/User');

const router = express.Router();

// Tüm ekipmanları getir (topluluk adminleri sadece kendi topluluklarını görür)
router.get('/', async (req, res) => {
    try {
        const { category } = req.query;
        const token = req.headers.authorization?.split(' ')[1];
        
        let where = {};
        if (category) {
            where.category = category;
        }

        // Eğer yetkili kullanıcı ise (admin) filtreleme yap
        if (token) {
            try {
                const jwt = require('jsonwebtoken');
                const { JWT_PUBLIC_KEY } = require('../config/jwt');
                const decoded = jwt.verify(token, JWT_PUBLIC_KEY, { algorithms: ['RS256'] });
                const user = await User.findByPk(decoded.id);
                
                if (user && isAnyAdmin(user) && !isSuperAdmin(user)) {
                    // Topluluk admini sadece kendi topluluğuna tahsis edilmiş ekipmanları görebilir
                    const accessibleCommunities = getAccessibleCommunities(user);
                    where.assignedToCommunity = accessibleCommunities;
                }
                // Super admin veya normal üye tüm ekipmanları görebilir
            } catch (err) {
                // Token geçersiz, devam et
            }
        }

        const equipment = await Equipment.findAll({
            where: where,
            include: ['User']
        });
        
        res.json(equipment);
    } catch (error) {
        console.error('Equipment list error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Kategorileri getir
router.get('/categories', (req, res) => {
    const categories = ['Kayak', 'Kürek', 'Buz Sporları', 'Parkour', 'Wing Chun', 'Yıldız Teker', 'Flow Arts', 'Genel'];
    res.json({ categories });
});

// Bir ekipmanı getir
router.get('/:id', async (req, res) => {
    try {
        const equipment = await Equipment.findByPk(req.params.id, {
            include: ['User']
        });
        
        if (!equipment) {
            return res.status(404).json({ message: 'Ekipman bulunamadı' });
        }

        res.json(equipment);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Yeni ekipman ekle (Sadece Admin)
router.post('/', auth, adminOnly, async (req, res) => {
    try {
        const currentUser = await User.findByPk(req.userId);
        
        const equipmentData = {
            name: req.body.name,
            category: req.body.category,
            description: req.body.description,
            condition: req.body.condition || 'İyi',
            quantity: req.body.quantity || 1,
            availableQuantity: req.body.availableQuantity || req.body.quantity || 1,
            ownerId: req.body.belongsToClub ? null : req.userId,
            belongsToClub: req.body.belongsToClub || false,
            location: req.body.location,
            image: req.body.image,
            notes: req.body.notes
        };
        
        // Sadece super admin assignedToCommunity atayabilir
        if (req.body.assignedToCommunity) {
            if (isSuperAdmin(currentUser)) {
                equipmentData.assignedToCommunity = req.body.assignedToCommunity;
            } else {
                // Topluluk admini sadece kendi topluluğuna ekipman ekleyebilir
                const accessibleCommunities = getAccessibleCommunities(currentUser);
                if (accessibleCommunities.length > 0) {
                    equipmentData.assignedToCommunity = accessibleCommunities[0];
                }
            }
        }
        
        const equipment = await Equipment.create(equipmentData);

        res.status(201).json(equipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hata', error: error.message });
    }
});

// Ekipmanı güncelle (Sahip veya Admin)
router.put('/:id', auth, async (req, res) => {
    try {
        let equipment = await Equipment.findByPk(req.params.id);
        
        if (!equipment) {
            return res.status(404).json({ message: 'Ekipman bulunamadı' });
        }

        // Yetki kontrol et
        const user = await User.findByPk(req.userId);
        
        // Sahip değilse ve admin değilse
        if (String(equipment.ownerId) !== String(req.userId) && !isAnyAdmin(user)) {
            return res.status(403).json({ message: 'Yetkiniz yok' });
        }
        
        // Topluluk admini sadece kendi topluluğuna ait ekipmanı güncelleyebilir
        if (isAnyAdmin(user) && !isSuperAdmin(user)) {
            if (equipment.assignedToCommunity && !canManageCommunity(user, equipment.assignedToCommunity)) {
                return res.status(403).json({ message: 'Bu ekipman başka bir topluluğa ait' });
            }
        }
        
        const updateData = { ...req.body };
        
        // Sadece super admin assignedToCommunity değiştirebilir
        if (updateData.assignedToCommunity && !isSuperAdmin(user)) {
            delete updateData.assignedToCommunity;
        }

        await equipment.update(updateData);

        res.json(equipment);
    } catch (error) {
        console.error('Equipment update error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Ekipmanı sil (Sahip veya Admin)
router.delete('/:id', auth, async (req, res) => {
    try {
        const equipment = await Equipment.findByPk(req.params.id);
        
        if (!equipment) {
            return res.status(404).json({ message: 'Ekipman bulunamadı' });
        }

        // Yetki kontrol et
        const user = await User.findByPk(req.userId);
        
        if (String(equipment.ownerId) !== String(req.userId) && !isAnyAdmin(user)) {
            return res.status(403).json({ message: 'Yetkiniz yok' });
        }
        
        // Topluluk admini sadece kendi topluluğuna ait ekipmanı silebilir
        if (isAnyAdmin(user) && !isSuperAdmin(user)) {
            if (equipment.assignedToCommunity && !canManageCommunity(user, equipment.assignedToCommunity)) {
                return res.status(403).json({ message: 'Bu ekipman başka bir topluluğa ait' });
            }
        }

        await equipment.destroy();
        res.json({ message: 'Ekipman silindi' });
    } catch (error) {
        console.error('Equipment delete error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

module.exports = router;
