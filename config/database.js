const { Sequelize } = require('sequelize');
require('dotenv').config();

// Ortama göre database konfigürasyonu
const db_dialect = process.env.DB_DIALECT || 'sqlite';

let sequelize;

if (db_dialect === 'postgres') {
    // PostgreSQL bağlantısı
    sequelize = new Sequelize({
        dialect: 'postgres',
        host: process.env.DB_HOST || 'localhost',
        username: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        database: process.env.DB_NAME || 'ytu_ekstrem',
        port: process.env.DB_PORT || 5432,
        logging: false
    });
} else {
    // SQLite veritabanı (yerel geliştirim için)
    const path = require('path');
    sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: path.join(__dirname, '../database.sqlite'),
        logging: false
    });
}

module.exports = sequelize;
