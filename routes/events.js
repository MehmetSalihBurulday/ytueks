const express = require('express');
const { body, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const Event = require('../models/Event');
const User = require('../models/User');
const EventRegistration = require('../models/EventRegistration');
const { auth, adminOnly } = require('../middleware/auth');
const { isAnyAdmin, isSuperAdmin, getAccessibleCommunities } = require('../config/roles');
const { sendEventEmail, sendBulkEmail } = require('../services/emailService');

const router = express.Router();

// Tüm aktif etkinlikleri getir (public)
router.get('/', async (req, res) => {
    try {
        const { category, upcoming } = req.query;
        const where = { isActive: true };

        if (category) where.category = category;
        if (upcoming === 'true') where.date = { [Op.gte]: new Date() };

        const events = await Event.findAll({
            where,
            order: [['date', 'ASC']],
            include: [{ model: User, as: 'createdBy', attributes: ['firstName', 'lastName'] }]
        });

        res.json({ events });
    } catch (error) {
        console.error('Events list error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Kullanicinin kayitli etkinlikleri (must be before /:id)
router.get('/my/registrations', auth, async (req, res) => {
    try {
        const registrations = await EventRegistration.findAll({
            where: { userId: req.userId },
            attributes: ['eventId']
        });
        const eventIds = registrations.map(r => r.eventId);

        let events = [];
        if (eventIds.length) {
            events = await Event.findAll({
                where: { id: eventIds },
                order: [['date', 'ASC']]
            });
        }

        res.json({ eventIds, events });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Tek etkinlik
router.get('/:id', async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id, {
            include: [{ model: User, as: 'createdBy', attributes: ['firstName', 'lastName'] }]
        });
        if (!event) return res.status(404).json({ message: 'Etkinlik bulunamadi' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Etkinlik oluştur (Admin)
router.post('/', auth, adminOnly, [
    body('title').notEmpty().withMessage('Baslik zorunlu'),
    body('date').notEmpty().withMessage('Tarih zorunlu'),
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const event = await Event.create({
            title: req.body.title,
            description: req.body.description,
            category: req.body.category || 'Genel',
            date: req.body.date,
            endDate: req.body.endDate || null,
            location: req.body.location,
            capacity: req.body.capacity || 0,
            createdById: req.userId
        });

        res.status(201).json(event);
    } catch (error) {
        console.error('Event create error:', error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Etkinlik güncelle (Admin)
router.put('/:id', auth, adminOnly, async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) return res.status(404).json({ message: 'Etkinlik bulunamadi' });

        const allowed = ['title', 'description', 'category', 'date', 'endDate', 'location', 'capacity', 'isActive'];
        const updates = {};
        for (const key of allowed) {
            if (req.body[key] !== undefined) updates[key] = req.body[key];
        }

        await event.update(updates);
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Etkinlik sil (Admin)
router.delete('/:id', auth, adminOnly, async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) return res.status(404).json({ message: 'Etkinlik bulunamadi' });

        await event.destroy();
        res.json({ message: 'Etkinlik silindi' });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Etkinlik duyurusu maili gönder (Admin)
router.post('/:id/notify', auth, adminOnly, async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) return res.status(404).json({ message: 'Etkinlik bulunamadi' });

        const currentUser = await User.findByPk(req.userId);

        // Hedef kitle: kategori filtresiyle veya tum uyeler
        let whereClause = { isActive: true };

        // Opsiyonel: sadece belirli topluluklara gonder
        const targetCommunity = req.body.targetCommunity || event.category;
        if (targetCommunity && targetCommunity !== 'Genel' && targetCommunity !== 'Tumu') {
            // Not: SQLite uyumluluk icin JS filtresi kullanilacak
        }

        const users = await User.findAll({
            where: whereClause,
            attributes: ['email', 'firstName', 'memberOfCommunities']
        });

        // Topluluk filtresi (uygulama katmani)
        let recipients = users;
        if (targetCommunity && targetCommunity !== 'Genel' && targetCommunity !== 'Tumu') {
            recipients = users.filter(u => {
                const memberships = Array.isArray(u.memberOfCommunities) ? u.memberOfCommunities : [];
                return memberships.includes(targetCommunity);
            });
        }

        if (!recipients.length) {
            return res.json({ message: 'Gonderilecek uye bulunamadi', sent: 0, failed: 0 });
        }

        const results = [];
        for (const user of recipients) {
            const result = await sendEventEmail(user.email, event, currentUser.email);
            results.push({ email: user.email, ...result });
        }

        await event.update({ emailSent: true });

        const sent = results.filter(r => r.success).length;
        const failed = results.filter(r => !r.success).length;

        res.json({
            message: `${sent} kişiye mail gönderildi${failed > 0 ? `, ${failed} başarısız` : ''}`,
            sent,
            failed,
            details: results
        });
    } catch (error) {
        console.error('Event notify error:', error);
        res.status(500).json({ message: 'Mail gonderim hatasi' });
    }
});

// Genel toplu mail gönder (Admin)
router.post('/bulk-email', auth, adminOnly, [
    body('subject').notEmpty().withMessage('Konu zorunlu'),
    body('message').notEmpty().withMessage('Mesaj zorunlu'),
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { subject, message, targetCommunity } = req.body;

        const users = await User.findAll({
            where: { isActive: true },
            attributes: ['email', 'memberOfCommunities']
        });

        let recipients = users;
        if (targetCommunity && targetCommunity !== 'Tumu') {
            recipients = users.filter(u => {
                const memberships = Array.isArray(u.memberOfCommunities) ? u.memberOfCommunities : [];
                return memberships.includes(targetCommunity);
            });
        }

        const emails = recipients.map(u => u.email);

        if (!emails.length) {
            return res.json({ message: 'Gonderilecek uye bulunamadi', sent: 0, failed: 0 });
        }

        const senderUser = await User.findByPk(req.userId, { attributes: ['email'] });
        const results = await sendBulkEmail(emails, subject, message, senderUser?.email);
        const sent = results.filter(r => r.success).length;
        const failed = results.filter(r => !r.success).length;

        res.json({
            message: `${sent} kisiye mail gonderildi${failed > 0 ? `, ${failed} basarisiz` : ''}`,
            sent,
            failed
        });
    } catch (error) {
        console.error('Bulk email error:', error);
        res.status(500).json({ message: 'Mail gonderim hatasi' });
    }
});

// Etkinlige kayit ol (Authenticated)
router.post('/:id/register', auth, async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) return res.status(404).json({ message: 'Etkinlik bulunamadi' });

        // Zaten kayitli mi?
        const existing = await EventRegistration.findOne({
            where: { eventId: event.id, userId: req.userId }
        });
        if (existing) return res.status(400).json({ message: 'Bu etkinlige zaten kayitlisiniz' });

        // Kapasite kontrolu
        if (event.capacity > 0 && event.registeredCount >= event.capacity) {
            return res.status(400).json({ message: 'Etkinlik kapasitesi dolu' });
        }

        await EventRegistration.create({ eventId: event.id, userId: req.userId });
        await event.increment('registeredCount');

        res.json({ message: 'Etkinlige basariyla kayit oldunuz' });
    } catch (error) {
        console.error('Event register error:', error);
        res.status(500).json({ message: 'Kayit hatasi' });
    }
});

// Etkinlik kaydini iptal et (Authenticated)
router.delete('/:id/register', auth, async (req, res) => {
    try {
        const registration = await EventRegistration.findOne({
            where: { eventId: req.params.id, userId: req.userId }
        });
        if (!registration) return res.status(404).json({ message: 'Kayit bulunamadi' });

        await registration.destroy();

        const event = await Event.findByPk(req.params.id);
        if (event && event.registeredCount > 0) {
            await event.decrement('registeredCount');
        }

        res.json({ message: 'Kaydiniz iptal edildi' });
    } catch (error) {
        console.error('Event unregister error:', error);
        res.status(500).json({ message: 'Iptal hatasi' });
    }
});

module.exports = router;
