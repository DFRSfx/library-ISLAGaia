const mysql = require('mysql2/promise');
require('dotenv').config();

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

const pool = mysql.createPool(dbConfig);

// Testar conexão
pool.getConnection()
    .then(connection => {
        console.log('✅ Conexão à base de dados estabelecida');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Erro ao conectar à base de dados:', err.message);
    });

module.exports = pool;
