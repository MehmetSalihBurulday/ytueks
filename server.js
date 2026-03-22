require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const sequelize = require('./config/database');

// ── Ortam değişkeni doğrulama ─────────────────────────────
const isProd = process.env.NODE_ENV === 'production';

const fs = require('fs');
const privateKeyPath = process.env.JWT_PRIVATE_KEY_PATH || 'private.pem';
const publicKeyPath = process.env.JWT_PUBLIC_KEY_PATH || 'public.pem';

if (!fs.existsSync(privateKeyPath) || !fs.existsSync(publicKeyPath)) {
    if (isProd) {
        console.error('HATA: JWT PEM anahtarları bulunamadı! private.pem ve public.pem dosyalarını oluşturun.');
        process.exit(1);
    } else {
        console.warn('UYARI: JWT PEM anahtarları bulunamadı. README talimatlarını takip edin.');
    }
}

const app = express();

// ── Güvenlik & Performans Middleware ──────────────────────
app.set('trust proxy', 1);

app.use(helmet({
    contentSecurityPolicy: false, // Static HTML sayfaları inline script kullanıyor
    crossOriginEmbedderPolicy: false
}));

app.use(compression());

// CORS — üretim ortamında sadece kendi domain'e izin ver
const corsOptions = {
    origin: isProd
        ? (process.env.ALLOWED_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean)
        : true,
    credentials: true,
    optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Genel rate limiter
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Çok fazla istek. Lütfen bekleyin.' }
});
app.use('/api/', generalLimiter);

// Auth rate limiter (brute-force koruması)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Çok fazla giriş denemesi. 15 dakika sonra tekrar deneyin.' }
});

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: false, limit: '5mb' }));

// Statik dosyalar — cache ayarları
app.use(express.static(path.join(__dirname, 'public'), {
    maxAge: isProd ? '1d' : 0,
    etag: true
}));

// ── Modelleri import et ───────────────────────────────────
const User = require('./models/User');
const Blog = require('./models/Blog');
const Equipment = require('./models/Equipment');
const Loan = require('./models/Loan');
const Event = require('./models/Event');
const EventRegistration = require('./models/EventRegistration');

// Model associations
User.hasMany(Equipment, { foreignKey: 'ownerId' });
Equipment.belongsTo(User, { foreignKey: 'ownerId' });

User.hasMany(Blog, { foreignKey: 'authorId', as: 'blogs' });
Blog.belongsTo(User, { foreignKey: 'authorId', as: 'author' });

User.hasMany(Loan, { foreignKey: 'borrowerId', as: 'loans' });
Loan.belongsTo(User, { foreignKey: 'borrowerId', as: 'borrower' });

Equipment.hasMany(Loan, { foreignKey: 'equipmentId' });
Loan.belongsTo(Equipment, { foreignKey: 'equipmentId' });

User.hasMany(Event, { foreignKey: 'createdById', as: 'events' });
Event.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });

Event.hasMany(EventRegistration, { foreignKey: 'eventId' });
EventRegistration.belongsTo(Event, { foreignKey: 'eventId' });
User.hasMany(EventRegistration, { foreignKey: 'userId' });
EventRegistration.belongsTo(User, { foreignKey: 'userId' });

// ── Veritabanı senkronizasyonu ────────────────────────────
sequelize.sync({ force: false }).then(() => {
    console.log('Veritabanı senkronize edildi');
}).catch((err) => {
    console.error('Veritabanı senkronizasyon hatası:', err);
    if (isProd) process.exit(1);
});

// ── Routes ────────────────────────────────────────────────
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/blog', require('./routes/blog'));
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/loans', require('./routes/loans'));
app.use('/api/users', require('./routes/users'));
app.use('/api/events', require('./routes/events'));

// Sayfa yönlendirmeleri
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/blog', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'blog.html'));
});

app.get('/member', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'member-panel.html'));
});

// 404 handler — bilinmeyen API endpoint'leri için
app.use('/api/*', (req, res) => {
    res.status(404).json({ message: 'Endpoint bulunamadı' });
});

// Genel hata yakalayıcı
app.use((err, req, res, next) => {
    console.error('Sunucu hatası:', err.message);
    res.status(err.status || 500).json({
        message: isProd ? 'Sunucu hatası' : err.message
    });
});

// ── Sunucu başlat ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
    console.log(`[${isProd ? 'PRODUCTION' : 'DEVELOPMENT'}] Server ${PORT} portunda çalışıyor`);
});

// ── Graceful shutdown ─────────────────────────────────────
function shutdown(signal) {
    console.log(`\n${signal} alındı. Sunucu kapatılıyor...`);
    server.close(async () => {
        try {
            await sequelize.close();
            console.log('Veritabanı bağlantısı kapatıldı.');
        } catch (e) { /* ignore */ }
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
    console.error('Yakalanmamış Promise hatası:', reason);
});
process.on('uncaughtException', (err) => {
    console.error('Yakalanmamış hata:', err);
    if (isProd) shutdown('uncaughtException');
});
