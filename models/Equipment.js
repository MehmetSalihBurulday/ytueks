const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Equipment = sequelize.define('Equipment', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    category: {
        type: DataTypes.ENUM('Kayak', 'Kürek', 'Buz Sporları', 'Parkour', 'Wing Chun', 'Yıldız Teker', 'Genel'),
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT
    },
    condition: {
        type: DataTypes.ENUM('Mükemmel', 'İyi', 'Orta', 'Onarım Gerekli'),
        defaultValue: 'İyi'
    },
    quantity: {
        type: DataTypes.INTEGER,
        defaultValue: 1
    },
    availableQuantity: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    ownerId: {
        type: DataTypes.UUID
    },
    belongsToClub: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    assignedToCommunity: {
        type: DataTypes.ENUM('Kayak', 'Kürek', 'Buz Sporları', 'Parkour', 'Wing Chun', 'Yıldız Teker', 'Genel'),
        allowNull: true,
        comment: 'Bu ekipman hangi topluluğa tahsis edilmiş (null ise genel kullanım)'
    },
    location: {
        type: DataTypes.STRING
    },
    image: {
        type: DataTypes.STRING
    },
    notes: {
        type: DataTypes.TEXT
    }
}, {
    timestamps: true
});

module.exports = Equipment;
