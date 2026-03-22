const express = require('express');
const Loan = require('../models/Loan');
const Equipment = require('../models/Equipment');
const User = require('../models/User');
const { auth, adminOnly } = require('../middleware/auth');
const { 
    isAnyAdmin, 
    isSuperAdmin, 
    canManageCommunity, 
    getAccessibleCommunities 
} = require('../config/roles');

const router = express.Router();

// Tüm ödünçleri getir (Admin - sadece erişebildiği topluluklar)
router.get('/', auth, adminOnly, async (req, res) => {
    try {
        const currentUser = await User.findByPk(req.userId);
        const accessibleCommunities = getAccessibleCommunities(currentUser);
        
        const includeOptions = [
            { model: Equipment, attributes: ['id', 'name', 'category', 'assignedToCommunity'] },
            { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] }
        ];
        
        let loans;
        
        // Super admin tüm loan'ları görebilir
        if (isSuperAdmin(currentUser)) {
            loans = await Loan.findAll({
                include: includeOptions,
                order: [['borrowDate', 'DESC']]
            });
        } else {
            // Topluluk admini sadece kendi topluluğuna ait ekipmanların loan'larını görebilir
            loans = await Loan.findAll({
                include: includeOptions,
                order: [['borrowDate', 'DESC']]
            });
            
            // Equipment'in assignedToCommunity'sine göre filtrele
            loans = loans.filter(loan => {
                if (!loan.Equipment) return false;
                const equipmentCommunity = loan.Equipment.assignedToCommunity;
                return equipmentCommunity && accessibleCommunities.includes(equipmentCommunity);
            });
        }

        res.json(loans);
    } catch (error) {
        console.error('Loans list error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Kullanıcının ödünç geçmişi
router.get('/user/:userId', auth, async (req, res) => {
    try {
        // Yetki kontrol et (kendi veya Admin)
        const user = await User.findByPk(req.userId);
        
        if (String(req.params.userId) !== String(req.userId) && !isAnyAdmin(user)) {
            return res.status(403).json({ message: 'Yetkiniz yok' });
        }

        const loans = await Loan.findAll({
            where: { borrowerId: req.params.userId },
            include: [{ model: Equipment, attributes: ['id', 'name', 'category'] }],
            order: [['borrowDate', 'DESC']]
        });

        res.json(loans);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Aktif kullanıcının ödünçleri
router.get('/my', auth, async (req, res) => {
    try {
        const loans = await Loan.findAll({
            where: { borrowerId: req.userId },
            include: [{ model: Equipment, attributes: ['id', 'name', 'category'] }],
            order: [['borrowDate', 'DESC']]
        });

        res.json(loans);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Ödünç ver (Sadece admin - üyeye ekipman verir)
router.post('/', auth, adminOnly, async (req, res) => {
    try {
        const { equipmentId, borrowerId, quantity, expectedReturnDate } = req.body;
        const requestedQuantity = Number(quantity) || 1;

        if (!borrowerId) {
            return res.status(400).json({ message: 'Ödünç verilecek üye seçilmeli' });
        }

        // Üyeyi kontrol et
        const borrower = await User.findByPk(borrowerId);
        if (!borrower) {
            return res.status(404).json({ message: 'Üye bulunamadı' });
        }

        // Ekipmanı kontrol et
        const equipment = await Equipment.findByPk(equipmentId);
        if (!equipment) {
            return res.status(404).json({ message: 'Ekipman bulunamadı' });
        }

        // Topluluk admini yetki kontrolü
        const currentUser = await User.findByPk(req.userId);
        if (!isSuperAdmin(currentUser)) {
            const equipmentCommunity = equipment.assignedToCommunity || equipment.category;
            if (!canManageCommunity(currentUser, equipmentCommunity)) {
                return res.status(403).json({ message: 'Bu ekipman başka bir topluluğa ait' });
            }
        }

        if (requestedQuantity < 1) {
            return res.status(400).json({ message: 'Miktar en az 1 olmalı' });
        }

        if (!expectedReturnDate) {
            return res.status(400).json({ message: 'Beklenen iade tarihi zorunlu' });
        }

        // Yeterli miktar var mı?
        if (equipment.availableQuantity < requestedQuantity) {
            return res.status(400).json({ 
                message: `Yeterli miktar yok. Mevcut: ${equipment.availableQuantity}` 
            });
        }

        // Ödünç kaydı oluştur
        const loan = await Loan.create({
            equipmentId,
            borrowerId: borrowerId,
            quantity: requestedQuantity,
            expectedReturnDate,
            status: 'Ödünç Verilen'
        });

        // Mevcut miktarı azalt
        equipment.availableQuantity -= requestedQuantity;
        await equipment.save();

        const populatedLoan = await Loan.findByPk(loan.id, {
            include: [
                { model: Equipment, attributes: ['id', 'name', 'category'] },
                { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] }
            ]
        });

        res.status(201).json(populatedLoan);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Üye iade talebi gönderir (stok henüz geri eklenmez)
router.put('/:id/return', auth, async (req, res) => {
    try {
        const loan = await Loan.findByPk(req.params.id, {
            include: [{ model: Equipment, attributes: ['id', 'name', 'category', 'assignedToCommunity'] }]
        });
        
        if (!loan) {
            return res.status(404).json({ message: 'Ödünç kaydı bulunamadı' });
        }

        // Sadece ödünç alan kişi iade talebi gönderebilir
        if (String(loan.borrowerId) !== String(req.userId)) {
            return res.status(403).json({ message: 'Sadece ödünç alan kişi iade talebi gönderebilir' });
        }

        if (loan.status !== 'Ödünç Verilen') {
            return res.status(400).json({ message: 'Bu ödünç kaydı için iade talebi gönderilemez' });
        }

        loan.status = 'İade Bekliyor';
        await loan.save();

        const updatedLoan = await Loan.findByPk(loan.id, {
            include: [{ model: Equipment, attributes: ['id', 'name', 'category', 'assignedToCommunity'] }]
        });

        res.json(updatedLoan);
    } catch (error) {
        console.error('Loan return request error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Admin iade onayı (stok geri eklenir)
router.put('/:id/approve-return', auth, adminOnly, async (req, res) => {
    try {
        const loan = await Loan.findByPk(req.params.id, {
            include: [{ model: Equipment, attributes: ['id', 'name', 'category', 'assignedToCommunity'] }]
        });

        if (!loan) {
            return res.status(404).json({ message: 'Ödünç kaydı bulunamadı' });
        }

        // Topluluk admini yetki kontrolü
        const currentUser = await User.findByPk(req.userId);
        if (!isSuperAdmin(currentUser)) {
            const equipmentCommunity = loan.Equipment?.assignedToCommunity;
            if (equipmentCommunity && !canManageCommunity(currentUser, equipmentCommunity)) {
                return res.status(403).json({ message: 'Bu ekipman başka bir topluluğa ait' });
            }
        }

        if (loan.status !== 'İade Bekliyor') {
            return res.status(400).json({ message: 'Bu kayıt onay bekleyen bir iade değil' });
        }

        // Stok geri ekle
        const equipment = await Equipment.findByPk(loan.equipmentId);
        if (!equipment) {
            return res.status(404).json({ message: 'Ekipman bulunamadı' });
        }

        equipment.availableQuantity += loan.quantity;

        // Hasar varsa
        if (req.body.damageReport) {
            equipment.condition = req.body.damageReport.includes('Hasar') ? 'Onarım Gerekli' : 'İyi';
            loan.damageReport = req.body.damageReport;
            loan.status = 'Hasar Gördü';
        } else {
            loan.status = 'Döndürüldü';
        }

        loan.returnDate = new Date();

        await equipment.save();
        await loan.save();

        const updatedLoan = await Loan.findByPk(loan.id, {
            include: [
                { model: Equipment, attributes: ['id', 'name', 'category', 'assignedToCommunity'] },
                { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] }
            ]
        });

        res.json(updatedLoan);
    } catch (error) {
        console.error('Approve return error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Admin iade reddi (tekrar "Ödünç Verilen" olur)
router.put('/:id/reject-return', auth, adminOnly, async (req, res) => {
    try {
        const loan = await Loan.findByPk(req.params.id, {
            include: [{ model: Equipment, attributes: ['id', 'name', 'category', 'assignedToCommunity'] }]
        });

        if (!loan) {
            return res.status(404).json({ message: 'Ödünç kaydı bulunamadı' });
        }

        const currentUser = await User.findByPk(req.userId);
        if (!isSuperAdmin(currentUser)) {
            const equipmentCommunity = loan.Equipment?.assignedToCommunity;
            if (equipmentCommunity && !canManageCommunity(currentUser, equipmentCommunity)) {
                return res.status(403).json({ message: 'Bu ekipman başka bir topluluğa ait' });
            }
        }

        if (loan.status !== 'İade Bekliyor') {
            return res.status(400).json({ message: 'Bu kayıt onay bekleyen bir iade değil' });
        }

        loan.status = 'Ödünç Verilen';
        await loan.save();

        const updatedLoan = await Loan.findByPk(loan.id, {
            include: [
                { model: Equipment, attributes: ['id', 'name', 'category', 'assignedToCommunity'] },
                { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] }
            ]
        });

        res.json(updatedLoan);
    } catch (error) {
        console.error('Reject return error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Ödünç kaydını güncelle (Admin)
router.put('/:id', auth, adminOnly, async (req, res) => {
    try {
        let loan = await Loan.findByPk(req.params.id);
        
        if (!loan) {
            return res.status(404).json({ message: 'Ödünç kaydı bulunamadı' });
        }

        await loan.update(req.body);

        res.json(loan);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

module.exports = router;
