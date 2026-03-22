const express = require('express');
const { body, validationResult } = require('express-validator');
const Blog = require('../models/Blog');
const { auth } = require('../middleware/auth');
const { isAnyAdmin, canApproveBlog } = require('../config/roles');
const User = require('../models/User');
const { sendBlogApprovedEmail } = require('../services/emailService');

const router = express.Router();

// Slug oluştur
function generateSlug(title) {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

async function generateUniqueSlug(title) {
    const base = generateSlug(title);
    let candidate = base;
    let counter = 1;

    while (await Blog.findOne({ where: { slug: candidate } })) {
        candidate = `${base}-${counter}`;
        counter += 1;
    }

    return candidate;
}

async function resolveOrCreateAuthor(firstName, lastName, email) {
    const normalizedEmail = String(email || '').toLowerCase().trim();
    if (!normalizedEmail) return null;

    let user = await User.findOne({ where: { email: normalizedEmail } });
    if (user) return user;

    // Public yazarlarda minimum zorunlu alanlarla otomatik üye kaydı açılır.
    const randomPassword = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    user = await User.create({
        firstName,
        lastName,
        email: normalizedEmail,
        phone: '00000000000',
        password: randomPassword,
        faculty: 'Dis Katilim',
        role: 'member',
        isActive: true
    });

    return user;
}

// Tüm yayınlanan blog yazıları getir
router.get('/', async (req, res) => {
    try {
        const { category, tag, page = 1, limit = 10 } = req.query;
        
        let where = { published: true };
        
        if (category) {
            where.category = category;
        }

        const offset = (page - 1) * limit;
        
        const { count, rows: blogs } = await Blog.findAndCountAll({
            where: where,
            include: [{ model: require('../models/User'), as: 'author', attributes: ['firstName', 'lastName'] }],
            order: [['createdAt', 'DESC']],
            offset: parseInt(offset),
            limit: parseInt(limit)
        });

        res.json({
            blogs,
            pagination: {
                total: count,
                page: parseInt(page),
                pages: Math.ceil(count / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Onay bekleyen blog yazıları (Editor/Admin)
router.get('/moderation/pending', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.userId);

        if (!canApproveBlog(user)) {
            return res.status(403).json({ message: 'Bu listeyi gormek icin editor veya admin yetkisi gerekli' });
        }

        const blogs = await Blog.findAll({
            where: { published: false },
            include: [{ model: require('../models/User'), as: 'author', attributes: ['firstName', 'lastName', 'email'] }],
            order: [['createdAt', 'DESC']]
        });

        res.json({ blogs });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Kategorileri getir
router.get('/categories', (req, res) => {
    const categories = ['Kayak', 'Kürek', 'Buz Sporları', 'Parkour', 'Wing Chun', 'Yıldız Teker', 'Flow Arts', 'Haberler', 'İpuçları', 'Diğer'];
    res.json({ categories });
});

// Slug ile blog yazısı getir
router.get('/:slug', async (req, res) => {
    try {
        const blog = await Blog.findOne({
            where: { slug: req.params.slug, published: true },
            include: [{ model: require('../models/User'), as: 'author', attributes: ['firstName', 'lastName'] }]
        });
        
        if (!blog) {
            return res.status(404).json({ message: 'Blog yazısı bulunamadı' });
        }

        // Views artır
        await blog.increment('views');

        res.json(blog);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Yeni blog yazısı oluştur (Kayıtlı kullanıcılar)
router.post('/', auth, [
    body('title').notEmpty().withMessage('Başlık zorunlu'),
    body('content').notEmpty().withMessage('İçerik zorunlu'),
    body('category').isIn(['Kayak', 'Kürek', 'Buz Sporları', 'Parkour', 'Wing Chun', 'Yıldız Teker', 'Flow Arts', 'Haberler', 'İpuçları', 'Diğer']).withMessage('Geçerli kategori seç')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const currentUser = await User.findByPk(req.userId);

        const slug = await generateUniqueSlug(req.body.title);

        const blog = await Blog.create({
            title: req.body.title,
            slug: slug,
            content: req.body.content,
            excerpt: req.body.excerpt,
            category: req.body.category,
            tags: req.body.tags || [],
            authorId: req.userId,
            thumbnail: req.body.thumbnail,
            published: canApproveBlog(currentUser) ? Boolean(req.body.published) : false
        });

        res.status(201).json(blog);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Herkes blog taslağı gönderebilir (Editor onayı olmadan yayınlanmaz)
router.post('/public', [
    body('firstName').notEmpty().withMessage('Ad zorunlu'),
    body('lastName').notEmpty().withMessage('Soyad zorunlu'),
    body('email').isEmail().withMessage('Gecerli email girin'),
    body('title').notEmpty().withMessage('Baslik zorunlu'),
    body('content').notEmpty().withMessage('Icerik zorunlu'),
    body('category').isIn(['Kayak', 'Kürek', 'Buz Sporları', 'Parkour', 'Wing Chun', 'Yıldız Teker', 'Flow Arts', 'Haberler', 'İpuçları', 'Diğer']).withMessage('Gecerli kategori sec')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const author = await resolveOrCreateAuthor(
            req.body.firstName,
            req.body.lastName,
            req.body.email
        );

        const slug = await generateUniqueSlug(req.body.title);

        const blog = await Blog.create({
            title: req.body.title,
            slug,
            content: req.body.content,
            excerpt: req.body.excerpt,
            category: req.body.category,
            tags: req.body.tags || [],
            authorId: author.id,
            thumbnail: req.body.thumbnail,
            // Public gönderimler sadece editor/admin onayı sonrası yayınlanır.
            published: false
        });

        res.status(201).json({
            message: 'Yaziniz alindi. Editor onayindan sonra yayina alinacaktir.',
            blogId: blog.id
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hata' });
    }
});

// Blog yazısını güncelle (Yazar veya Admin)
router.put('/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findByPk(req.params.id);
        
        if (!blog) {
            return res.status(404).json({ message: 'Blog yazısı bulunamadı' });
        }

        // Yetki kontrol et
        const user = await User.findByPk(req.userId);
        
        if (String(blog.authorId) !== String(req.userId) && !isAnyAdmin(user)) {
            return res.status(403).json({ message: 'Yetkiniz yok' });
        }

        // Slug güncellenebilir
        if (req.body.title && req.body.title !== blog.title) {
            req.body.slug = generateSlug(req.body.title);
        }

        // Sadece editor/admin yayın durumunu değiştirebilir
        if (req.body.published !== undefined && !canApproveBlog(user)) {
            delete req.body.published;
        }

        await blog.update(req.body);

        res.json(blog);
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Blog yayın onayı (Editor/Admin)
router.put('/:id/approval', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.userId);

        if (!canApproveBlog(user)) {
            return res.status(403).json({ message: 'Yayin onayi icin editor veya admin yetkisi gerekli' });
        }

        const blog = await Blog.findByPk(req.params.id);
        if (!blog) {
            return res.status(404).json({ message: 'Blog yazısı bulunamadı' });
        }

        const approved = req.body.approved !== undefined ? Boolean(req.body.approved) : true;
        await blog.update({ published: approved });

        // Onaylandi ise yazara bildirim maili
        if (approved) {
            const author = await User.findByPk(blog.authorId);
            if (author?.email) {
                sendBlogApprovedEmail(author.email, blog).catch(err =>
                    console.error('[Email] Blog approved mail hata:', err.message)
                );
            }
        }

        res.json({
            message: approved ? 'Blog yayina alindi' : 'Blog taslaga cekildi',
            blog
        });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

// Blog yazısını sil (Yazar veya Admin)
router.delete('/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findByPk(req.params.id);
        
        if (!blog) {
            return res.status(404).json({ message: 'Blog yazısı bulunamadı' });
        }

        // Yetki kontrol et
        const user = await User.findByPk(req.userId);
        
        if (String(blog.authorId) !== String(req.userId) && !isAnyAdmin(user)) {
            return res.status(403).json({ message: 'Yetkiniz yok' });
        }

        await blog.destroy();
        res.json({ message: 'Blog yazısı silindi' });
    } catch (error) {
        res.status(500).json({ message: 'Hata' });
    }
});

module.exports = router;
