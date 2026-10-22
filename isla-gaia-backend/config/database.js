/**
 * Database Configuration Module
 * 
 * Configures and exports a MySQL connection pool for the library management system
 * Uses mysql2/promise for async/await support and connection pooling
 * Configuration is loaded from environment variables with sensible defaults
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

let pool;

if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    const dbConfig = {
        host: url.hostname,
        port: url.port ? parseInt(url.port) : 3306,
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: url.pathname.replace(/^\//, '') || 'defaultdb',
        charset: 'utf8mb4',
        waitForConnections: true,
        connectionLimit: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT) : 10,
        queueLimit: 0
    };

    if (process.env.DB_SSL === 'true' || process.env.DB_SSL === '1' || url.searchParams.get('ssl-mode') === 'REQUIRED') {
        dbConfig.ssl = { rejectUnauthorized: false };
    }

    pool = mysql.createPool(dbConfig);
} else {
    const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'biblioteca_universitaria',
        charset: 'utf8mb4',
        waitForConnections: true,
        connectionLimit: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT) : 10,
        queueLimit: 0
    };

    if (process.env.DB_SSL === 'true' || process.env.DB_SSL === '1') {
        dbConfig.ssl = { rejectUnauthorized: false };
    }

    pool = mysql.createPool(dbConfig);
}

/**
 * Database connection test
 * Tests the database connection on application startup
 * Logs success or error messages to the console
 * Does not throw errors to prevent application crash on startup
 * Connection is immediately released after testing
 */
pool.getConnection()
    .then(connection => {
        console.log('\n✅ Conexão à base de dados estabelecida com sucesso\n');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Erro ao conectar à base de dados:', err.message);
    });

module.exports = pool;
