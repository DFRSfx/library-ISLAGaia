/**
 * Database Configuration Module
 * 
 * Configures and exports a MySQL connection pool for the library management system
 * Uses mysql2/promise for async/await support and connection pooling
 * Configuration is loaded from environment variables with sensible defaults
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

/**
 * Database connection pool configuration
 * Connection parameters are read from environment variables with fallback defaults
 * Pool configuration optimizes database connections for concurrent requests
 */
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

// Enable SSL if required by cloud MySQL providers (PlanetScale, TiDB, Aiven, RDS, etc.)
if (process.env.DB_SSL === 'true' || process.env.DB_SSL === '1') {
    dbConfig.ssl = { rejectUnauthorized: false };
}

/**
 * MySQL connection pool instance
 * Manages a pool of database connections for efficient resource usage
 * All database operations should use this pool for connection management
 */
const pool = mysql.createPool(dbConfig);

/**
 * Database connection test
 * Tests the database connection on application startup
 * Logs success or error messages to the console
 * Does not throw errors to prevent application crash on startup
 * Connection is immediately released after testing
 */
pool.getConnection()
    .then(connection => {
        console.log('\nConexão à base de dados estabelecida\n');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Erro ao conectar à base de dados:', err.message);
    });

module.exports = pool;
