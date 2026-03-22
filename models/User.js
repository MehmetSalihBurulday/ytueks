const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');
const { ALLOWED_ROLES } = require('../config/roles');

const User = sequelize.define('User', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    firstName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    lastName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: false
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    faculty: {
        type: DataTypes.STRING
    },
    interests: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    memberOfCommunities: {
        type: DataTypes.JSON,
        defaultValue: [],
        comment: 'Kullanıcının üye olduğu topluluklar: ["Kayak", "Kürek", ...]'
    },
    experienceLevel: {
        type: DataTypes.ENUM('Hiç deneyimim yok', 'Başlangıç seviyesi', 'Orta seviye', 'İleri seviye'),
        defaultValue: 'Başlangıç seviyesi'
    },
    role: {
        type: DataTypes.ENUM(...ALLOWED_ROLES),
        defaultValue: 'member'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    profileImage: {
        type: DataTypes.STRING
    }
}, {
    timestamps: true,
    hooks: {
        beforeCreate: async (user) => {
            user.password = await bcrypt.hash(user.password, 10);
        },
        beforeUpdate: async (user) => {
            if (user.changed('password')) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        }
    }
});

// Şifreyi kontrol etme metodu
User.prototype.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = User;
