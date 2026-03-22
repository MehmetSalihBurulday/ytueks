const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { sendWelcomeEmail } = require('../services/emailService');
const { JWT_PRIVATE_KEY } = require('../config/jwt');

const router = express.Router();

// Kayıt
router.post('/register', [
    body('firstName').notEmpty().withMessage('Ad zorunlu'),
    body('lastName').notEmpty().withMessage('Soyad zorunlu'),
    body('email').isEmail().withMessage('Geçerli email girin'),
    body('password').isLength({ min: 6 }).withMessage('Şifre en az 6 karakter olmalı')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        // Kullanıcı zaten var mı?
        const existingUser = await User.findOne({ where: { email: req.body.email } });
        if (existingUser) {
            return res.status(400).json({ message: 'Bu email zaten kayıtlı' });
        }

        // Yeni kullanıcı oluştur
        const user = await User.create({
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            email: req.body.email.toLowerCase(),
            phone: req.body.phone || '',
            password: req.body.password,
            faculty: req.body.faculty || '',
            interests: req.body.interests || [],
            experienceLevel: req.body.experienceLevel || 'Başlangıç seviyesi'
        });

        // JWT Token oluştur
        const token = jwt.sign(
            { id: user.id },
            JWT_PRIVATE_KEY,
            { algorithm: 'RS256', expiresIn: '7d' }
        );

        // Hosgeldin maili gonder (async, hata engelleme)
        sendWelcomeEmail(user).catch(err => console.error('[Email] Welcome mail hata:', err.message));

        res.json({
            token,
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Register Error:', error);
        res.status(500).json({ message: 'Kayıt sırasında hata: ' + error.message });
    }
});

// Giriş
router.post('/login', [
    body('email').isEmail().withMessage('Geçerli email girin'),
    body('password').notEmpty().withMessage('Şifre zorunlu')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const user = await User.findOne({ where: { email: req.body.email.toLowerCase() } });
        if (!user) {
            return res.status(400).json({ message: 'Kullanıcı bulunamadı' });
        }

        const isMatch = await user.matchPassword(req.body.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Geçersiz şifre' });
        }

        const token = jwt.sign(
            { id: user.id },
            JWT_PRIVATE_KEY,
            { algorithm: 'RS256', expiresIn: '7d' }
        );

        res.json({
            message: 'Giriş başarılı',
            token,
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Sunucu hatası' });
    }
});

// Mevcut kullanıcı bilgisi
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.userId);
        if (!user) {
            return res.status(404).json({ message: 'Kullanıcı bulunamadı' });
        }
        const cleanUser = user.toJSON();
        delete cleanUser.password;
        res.json(cleanUser);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

module.exports = router;
