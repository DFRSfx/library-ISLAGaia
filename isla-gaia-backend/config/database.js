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
 * 
 * @type {Object}
 * @property {string} host - Database host address (default: 'localhost')
 * @property {number} port - Database port (default: 3306)
 * @property {string} user - Database username (default: 'root')
 * @property {string} password - Database password (default: empty string)
 * @property {string} database - Database name (default: 'biblioteca_universitaria')
 * @property {string} charset - Character set for database connections (utf8mb4 for full Unicode support)
 * @property {boolean} waitForConnections - Queue requests when all connections are busy (default: true)
 * @property {number} connectionLimit - Maximum number of connections in pool (default: 10)
 * @property {number} queueLimit - Maximum queued requests (0 = unlimited)
 * 
 * @see {@link https://github.com/sidorares/node-mysql2#using-connection-pools|MySQL2 Connection Pools}
 */
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'biblioteca_universitaria',
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

/**
 * MySQL connection pool instance
 * Manages a pool of database connections for efficient resource usage
 * All database operations should use this pool for connection management
 * 
 * @type {mysql.Pool}
 * @example
 * // Execute a query
 * const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
 * 
 * // Get a connection for multiple operations
 * const connection = await pool.getConnection();
 * try {
 *   await connection.beginTransaction();
 *   await connection.execute('INSERT INTO ...');
 *   await connection.execute('UPDATE ...');
 *   await connection.commit();
 * } finally {
 *   connection.release();
 * }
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
        console.log('✅ Conexão à base de dados estabelecida');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Erro ao conectar à base de dados:', err.message);
    });

/**
 * Exported MySQL connection pool
 * Import this module to access the database connection pool in your application
 * 
 * @module config/database
 * @type {mysql.Pool}
 * @example
 * const pool = require('./config/database');
 * 
 * // Simple query
 * const [users] = await pool.execute('SELECT * FROM users');
 * 
 * // Parameterized query
 * const [user] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
 */
module.exports = pool;
