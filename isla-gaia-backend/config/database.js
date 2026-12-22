/**
 * Database Configuration Module
 * 
 * Supports both Neon PostgreSQL (Serverless) and MySQL (Cloud/Local).
 * Prioritizes Vercel Neon Integration variables (NEON_*) to ensure seamless
 * connectivity in production without conflicts with legacy MySQL DATABASE_URL.
 *
 * Provides a unified async interface (execute, query, getConnection)
 * ensuring full backwards compatibility with existing application models.
 */

const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

function resolveConnection() {
    // 1. Direct Vercel Neon Integration variables (top priority)
    const neonUrl =
        process.env.NEON_DATABASE_URL ||
        process.env.NEON_POSTGRES_URL ||
        process.env.NEON_DATABASE_URL_UNPOOLED ||
        process.env.POSTGRES_URL;

    if (neonUrl && (neonUrl.startsWith('postgres://') || neonUrl.startsWith('postgresql://'))) {
        return { isPostgres: true, url: neonUrl };
    }

    // 2. Individual Neon parameters from Vercel integration
    if (process.env.NEON_PGHOST && process.env.NEON_PGUSER && process.env.NEON_PGPASSWORD) {
        const host = process.env.NEON_PGHOST;
        const user = encodeURIComponent(process.env.NEON_PGUSER);
        const pass = encodeURIComponent(process.env.NEON_PGPASSWORD);
        const db = process.env.NEON_PGDATABASE || 'neondb';
        return {
            isPostgres: true,
            url: `postgresql://${user}:${pass}@${host}/${db}?sslmode=require`
        };
    }

    // 3. Generic DATABASE_URL if pointing to Postgres
    if (process.env.DATABASE_URL && (process.env.DATABASE_URL.startsWith('postgres://') || process.env.DATABASE_URL.startsWith('postgresql://'))) {
        return { isPostgres: true, url: process.env.DATABASE_URL };
    }

    // 4. MySQL DATABASE_URL (legacy / Aiven / other)
    if (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('mysql://')) {
        return { isPostgres: false, url: process.env.DATABASE_URL };
    }

    // 5. Fallback to standard DB_HOST / localhost
    return { isPostgres: false, url: null };
}

const { isPostgres, url: dbUrl } = resolveConnection();

let pool;

if (isPostgres) {
    const { Pool } = require('pg');

    const pgPool = new Pool({
        connectionString: dbUrl,
        ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' },
        max: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT, 10) : 10
    });

    function translateSql(sql) {
        if (!sql || typeof sql !== 'string') return sql;
        let s = sql.trim();

        // Convert MySQL GROUP_CONCAT([DISTINCT] expr [ORDER BY ...] [SEPARATOR 'sep']) -> PostgreSQL STRING_AGG(...)
        s = s.replace(/GROUP_CONCAT\s*\(\s*(DISTINCT\s+)?([^()]+?)(?:\s+ORDER\s+BY\s+[^()]+?)?(?:\s+SEPARATOR\s+'([^']*)')?\s*\)/gi,
            (match, distinct, expr, sep) => {
                const d = distinct ? 'DISTINCT ' : '';
                const separator = sep !== undefined ? sep : ',';
                return `STRING_AGG(${d}(${expr.trim()})::text, '${separator}')`;
            }
        );

        // Convert MySQL DATE_ADD(date, INTERVAL n UNIT) -> (date + INTERVAL 'n UNIT')
        s = s.replace(/DATE_ADD\s*\(\s*([^,]+?)\s*,\s*INTERVAL\s+([0-9]+)\s+([a-zA-Z]+)\s*\)/gi, (m, dt, n, unit) => {
            return `(${dt} + INTERVAL '${n} ${unit}')`;
        });

        // Convert MySQL DATE_SUB(date, INTERVAL n UNIT) -> (date - INTERVAL 'n UNIT')
        s = s.replace(/DATE_SUB\s*\(\s*([^,]+?)\s*,\s*INTERVAL\s+([0-9]+)\s+([a-zA-Z]+)\s*\)/gi, (m, dt, n, unit) => {
            return `(${dt} - INTERVAL '${n} ${unit}')`;
        });

        // Convert CURDATE() -> CURRENT_DATE
        s = s.replace(/\bCURDATE\s*\(\s*\)/gi, 'CURRENT_DATE');

        // Convert boolean literals = TRUE / = FALSE / IS TRUE / IS FALSE to 1 / 0
        // for compatibility with SMALLINT flags migrated from MySQL TINYINT(1)
        s = s.replace(/=\s*TRUE\b/gi, '= 1');
        s = s.replace(/=\s*FALSE\b/gi, '= 0');
        s = s.replace(/\bIS\s+TRUE\b/gi, '= 1');
        s = s.replace(/\bIS\s+FALSE\b/gi, '= 0');

        // If INSERT without RETURNING, append RETURNING * so insertId can be extracted
        if (/^\s*INSERT\s+INTO\b/i.test(s) && !/\bRETURNING\b/i.test(s)) {
            s += ' RETURNING *';
        }

        // Convert ? placeholders to $1, $2, ...
        let paramIndex = 1;
        s = s.replace(/\?/g, () => `$${paramIndex++}`);

        return s;
    }

    function normalizeParams(params) {
        if (!Array.isArray(params)) return params;
        return params.map(p => (typeof p === 'boolean' ? (p ? 1 : 0) : p));
    }

    function formatResult(res, isInsert) {
        if (isInsert || (res.command === 'INSERT' || res.command === 'UPDATE' || res.command === 'DELETE')) {
            const header = {
                insertId: res.rows && res.rows[0] && res.rows[0].id !== undefined ? res.rows[0].id : 0,
                affectedRows: res.rowCount || 0,
                rowCount: res.rowCount || 0
            };
            return [header, res.fields];
        }
        return [res.rows, res.fields];
    }

    pool = {
        isPostgres: true,
        rawPool: pgPool,
        async execute(sql, params = []) {
            const translated = translateSql(sql);
            const normalized = normalizeParams(params);
            const isInsert = /^\s*INSERT\s+INTO\b/i.test(sql);
            const res = await pgPool.query(translated, normalized);
            return formatResult(res, isInsert);
        },
        async query(sql, params = []) {
            return this.execute(sql, params);
        },
        async getConnection() {
            const client = await pgPool.connect();
            return {
                async execute(sql, params = []) {
                    const translated = translateSql(sql);
                    const normalized = normalizeParams(params);
                    const isInsert = /^\s*INSERT\s+INTO\b/i.test(sql);
                    const res = await client.query(translated, normalized);
                    return formatResult(res, isInsert);
                },
                async query(sql, params = []) {
                    return this.execute(sql, params);
                },
                async beginTransaction() {
                    await client.query('BEGIN');
                },
                async commit() {
                    await client.query('COMMIT');
                },
                async rollback() {
                    await client.query('ROLLBACK');
                },
                release() {
                    client.release();
                }
            };
        }
    };
} else {
    const mysql = require('mysql2/promise');

    if (dbUrl) {
        const parsedUrl = new URL(dbUrl);
        const dbConfig = {
            host: parsedUrl.hostname,
            port: parsedUrl.port ? parseInt(parsedUrl.port, 10) : 3306,
            user: decodeURIComponent(parsedUrl.username),
            password: decodeURIComponent(parsedUrl.password),
            database: parsedUrl.pathname.replace(/^\//, '') || 'defaultdb',
            charset: 'utf8mb4',
            waitForConnections: true,
            connectionLimit: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT, 10) : 10,
            queueLimit: 0
        };

        if (process.env.DB_SSL === 'true' || process.env.DB_SSL === '1' || parsedUrl.searchParams.get('ssl-mode') === 'REQUIRED') {
            dbConfig.ssl = { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' };
        }

        pool = mysql.createPool(dbConfig);
    } else {
        const dbConfig = {
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'biblioteca_universitaria',
            charset: 'utf8mb4',
            waitForConnections: true,
            connectionLimit: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT, 10) : 10,
            queueLimit: 0
        };

        if (process.env.DB_SSL === 'true' || process.env.DB_SSL === '1') {
            dbConfig.ssl = { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' };
        }

        pool = mysql.createPool(dbConfig);
    }
}

/**
 * Startup Connection Verification
 */
pool.getConnection()
    .then(connection => {
        console.log(`\n✅ Conexão à base de dados (${isPostgres ? 'Neon PostgreSQL' : 'MySQL'}) estabelecida com sucesso\n`);
        connection.release();
    })
    .catch(err => {
        console.error('❌ Erro ao conectar à base de dados:', err.message);
    });

module.exports = pool;
