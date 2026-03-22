const jwt = require('jsonwebtoken');
const { isAnyAdmin, isSuperAdmin } = require('../config/roles');
const { JWT_PUBLIC_KEY } = require('../config/jwt');

const auth = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ message: 'Token bulunamadı' });
        }

        const decoded = jwt.verify(token, JWT_PUBLIC_KEY, { algorithms: ['RS256'] });
        req.userId = decoded.id;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Geçersiz token' });
    }
};

const adminOnly = async (req, res, next) => {
    try {
        const User = require('../models/User');
        const user = await User.findByPk(req.userId);
        
        if (!user || !isAnyAdmin(user)) {
            return res.status(403).json({ message: 'Yönetici yetkisi gerekli' });
        }

        req.currentUser = user;
        next();
    } catch (err) {
        res.status(500).json({ message: 'Hata' });
    }
};

const superAdminOnly = async (req, res, next) => {
    try {
        const User = require('../models/User');
        const user = await User.findByPk(req.userId);

        if (!user || !isSuperAdmin(user)) {
            return res.status(403).json({ message: 'Süper admin yetkisi gerekli' });
        }

        req.currentUser = user;
        next();
    } catch (err) {
        res.status(500).json({ message: 'Hata' });
    }
};

module.exports = { auth, adminOnly, superAdminOnly };
