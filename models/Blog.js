const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Blog = sequelize.define('Blog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    slug: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    excerpt: {
        type: DataTypes.STRING
    },
    category: {
        type: DataTypes.ENUM('Kayak', 'Kürek', 'Buz Sporları', 'Parkour', 'Wing Chun', 'Yıldız Teker', 'Haberler', 'İpuçları', 'Diğer'),
        allowNull: false
    },
    tags: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    authorId: {
        type: DataTypes.UUID,
        allowNull: false
    },
    thumbnail: {
        type: DataTypes.STRING
    },
    views: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    published: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    timestamps: true,
    hooks: {
        beforeCreate: (blog) => {
            blog.slug = blog.title
                .toLowerCase()
                .replace(/[^\w\s-]/g, '')
                .replace(/\s+/g, '-')
                .replace(/-+/g, '-');
        },
        beforeUpdate: (blog) => {
            if (blog.changed('title')) {
                blog.slug = blog.title
                    .toLowerCase()
                    .replace(/[^\w\s-]/g, '')
                    .replace(/\s+/g, '-')
                    .replace(/-+/g, '-');
            }
        }
    }
});

module.exports = Blog;
