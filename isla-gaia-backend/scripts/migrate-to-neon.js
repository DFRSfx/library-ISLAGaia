/**
 * Database Migration Script: MySQL to Neon PostgreSQL
 *
 * Migrates all schema tables, constraints, foreign keys, indexes,
 * and data from MySQL (Aiven/Local) to Neon Serverless PostgreSQL.
 *
 * Usage:
 *   node scripts/migrate-to-neon.js
 * Or via npm:
 *   npm run migrate:neon
 */

const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const mysql = require('mysql2/promise');
const { Client } = require('pg');

const NEON_URL =
    process.env.NEON_DATABASE_URL ||
    (process.env.DATABASE_URL && (process.env.DATABASE_URL.startsWith('postgres://') || process.env.DATABASE_URL.startsWith('postgresql://')) ? process.env.DATABASE_URL : null) ||
    process.env.POSTGRES_URL ||
    'postgresql://neondb_owner:npg_bm3DINefysc6@ep-royal-flower-za1p5qwm-pooler.c-2.eu-west-2.aws.neon.tech/neondb?sslmode=require';

async function getMysqlConnection() {
    // 1. Try MYSQL_DATABASE_URL or DATABASE_URL if mysql://
    if (process.env.MYSQL_DATABASE_URL || (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('mysql://'))) {
        try {
            const url = process.env.MYSQL_DATABASE_URL || process.env.DATABASE_URL;
            console.log('Attempting MySQL connection via URL...');
            return await mysql.createConnection({
                uri: url,
                ssl: { rejectUnauthorized: false }
            });
        } catch (err) {
            console.warn(`⚠️ MySQL URL connection failed (${err.message})`);
        }
    }

    // 2. Try configured DB_HOST
    if (process.env.DB_HOST && process.env.DB_HOST !== 'localhost' && process.env.DB_HOST !== '127.0.0.1') {
        try {
            console.log(`Attempting MySQL connection to configured DB_HOST: ${process.env.DB_HOST}...`);
            return await mysql.createConnection({
                host: process.env.DB_HOST,
                port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
                user: process.env.DB_USER || 'root',
                password: process.env.DB_PASSWORD || '',
                database: process.env.DB_NAME || 'biblioteca_universitaria',
                ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
            });
        } catch (err) {
            console.warn(`⚠️ Configured DB_HOST connection failed (${err.message})`);
        }
    }

    // 3. Fallback to local MySQL instance
    console.log('Connecting to local MySQL (localhost:3306/biblioteca_universitaria)...');
    return await mysql.createConnection({
        host: 'localhost',
        port: 3306,
        user: 'root',
        password: '',
        database: 'biblioteca_universitaria'
    });
}

async function runMigration() {
    console.log('====================================================');
    console.log('  MIGRATION: MySQL -> Neon Serverless PostgreSQL');
    console.log('====================================================\n');

    let mysqlConn;
    let pgClient;

    try {
        mysqlConn = await getMysqlConnection();
        console.log('✅ Connected to source MySQL database.');

        pgClient = new Client({
            connectionString: NEON_URL,
            ssl: { rejectUnauthorized: false }
        });
        await pgClient.connect();
        console.log('✅ Connected to destination Neon PostgreSQL database.\n');

        console.log('Creating database schema in Neon PostgreSQL...');

        const ddlStatements = [
            `CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                nome VARCHAR(255),
                email VARCHAR(255) UNIQUE,
                password_hash VARCHAR(255),
                role VARCHAR(50),
                numero_interno VARCHAR(50),
                estado VARCHAR(50) DEFAULT 'activo',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                phonenumber BIGINT,
                profile_img TEXT,
                language VARCHAR(5) DEFAULT 'pt'
            )`,
            `CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`,
            `CREATE INDEX IF NOT EXISTS idx_users_numero_interno ON users(numero_interno)`,
            `CREATE INDEX IF NOT EXISTS idx_users_role_estado ON users(role, estado)`,
            `CREATE INDEX IF NOT EXISTS idx_users_nome ON users(nome)`,
            `CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at)`,

            `CREATE TABLE IF NOT EXISTS authors (
                id SERIAL PRIMARY KEY,
                nome VARCHAR(255),
                bio TEXT
            )`,
            `CREATE INDEX IF NOT EXISTS idx_authors_nome ON authors(nome)`,

            `CREATE TABLE IF NOT EXISTS category (
                id SERIAL PRIMARY KEY,
                nome VARCHAR(255),
                descricao TEXT,
                parent_id INT REFERENCES category(id)
            )`,
            `CREATE INDEX IF NOT EXISTS idx_category_parent_id ON category(parent_id)`,

            `CREATE TABLE IF NOT EXISTS category_translations (
                id SERIAL PRIMARY KEY,
                category_id INT NOT NULL REFERENCES category(id) ON DELETE CASCADE,
                language_code VARCHAR(10) NOT NULL,
                translated_name VARCHAR(100) NOT NULL,
                translated_description TEXT,
                CONSTRAINT uq_category_lang UNIQUE (category_id, language_code)
            )`,
            `CREATE INDEX IF NOT EXISTS idx_cat_trans_lang ON category_translations(language_code)`,

            `CREATE TABLE IF NOT EXISTS books (
                id SERIAL PRIMARY KEY,
                codigo VARCHAR(10),
                tipo VARCHAR(50),
                titulo VARCHAR(512),
                subtitulo VARCHAR(255),
                resumo TEXT,
                isbn VARCHAR(50),
                ano SMALLINT,
                edicao VARCHAR(50),
                idioma VARCHAR(50),
                paginas INT,
                editora VARCHAR(255),
                ficheiro_url VARCHAR(1024),
                disponibilidade_status VARCHAR(50),
                is_novidade SMALLINT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                imagens TEXT
            )`,
            `CREATE INDEX IF NOT EXISTS idx_books_codigo ON books(codigo)`,
            `CREATE INDEX IF NOT EXISTS idx_books_is_novidade ON books(is_novidade)`,

            `CREATE TABLE IF NOT EXISTS book_author (
                book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
                author_id INT NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
                PRIMARY KEY (book_id, author_id)
            )`,
            `CREATE INDEX IF NOT EXISTS idx_book_author_author ON book_author(author_id)`,

            `CREATE TABLE IF NOT EXISTS book_category (
                book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
                category_id INT NOT NULL REFERENCES category(id) ON DELETE CASCADE,
                PRIMARY KEY (book_id, category_id)
            )`,
            `CREATE INDEX IF NOT EXISTS idx_book_cat_category ON book_category(category_id)`,

            `CREATE TABLE IF NOT EXISTS copy (
                id SERIAL PRIMARY KEY,
                book_id INT REFERENCES books(id) ON DELETE CASCADE,
                codigo_exemplar VARCHAR(50) UNIQUE,
                estado VARCHAR(50) NOT NULL DEFAULT 'bom',
                ativo SMALLINT DEFAULT 1,
                notas_condicao TEXT
            )`,
            `CREATE INDEX IF NOT EXISTS idx_copy_book_id ON copy(book_id)`,
            `CREATE INDEX IF NOT EXISTS idx_copy_book_ativo ON copy(book_id, ativo)`,

            `CREATE TABLE IF NOT EXISTS global_settings (
                setting_key VARCHAR(100) PRIMARY KEY,
                setting_value TEXT NOT NULL,
                setting_type VARCHAR(50) NOT NULL DEFAULT 'text',
                category VARCHAR(50) NOT NULL DEFAULT 'general',
                description VARCHAR(255) NOT NULL,
                is_public SMALLINT NOT NULL DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_by INT REFERENCES users(id) ON DELETE SET NULL
            )`,
            `CREATE INDEX IF NOT EXISTS idx_settings_category ON global_settings(category)`,
            `CREATE INDEX IF NOT EXISTS idx_settings_is_public ON global_settings(is_public)`,

            `CREATE TABLE IF NOT EXISTS loan (
                id SERIAL PRIMARY KEY,
                user_id INT REFERENCES users(id),
                copy_id INT REFERENCES copy(id),
                data_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                data_fim_prevista TIMESTAMP,
                data_devolucao TIMESTAMP,
                estado VARCHAR(50),
                multa_aplicada NUMERIC(10,2) DEFAULT 0.00,
                numero_renovacoes INT DEFAULT 0,
                data_ultima_renovacao TIMESTAMP
            )`,
            `CREATE INDEX IF NOT EXISTS idx_loan_user ON loan(user_id)`,
            `CREATE INDEX IF NOT EXISTS idx_loan_copy ON loan(copy_id)`,
            `CREATE INDEX IF NOT EXISTS idx_loan_estado ON loan(estado)`,
            `CREATE INDEX IF NOT EXISTS idx_loan_user_estado ON loan(user_id, estado)`,

            `CREATE TABLE IF NOT EXISTS course_requirements (
                id SERIAL PRIMARY KEY,
                professor_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
                course_name VARCHAR(255) NOT NULL,
                course_code VARCHAR(50),
                semester VARCHAR(50),
                academic_year VARCHAR(20),
                required_copies INT DEFAULT 1,
                is_mandatory SMALLINT DEFAULT 1,
                notes TEXT,
                status VARCHAR(50) DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,

            `CREATE TABLE IF NOT EXISTS favorites (
                id SERIAL PRIMARY KEY,
                user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT uq_favorites_user_book UNIQUE (user_id, book_id)
            )`,

            `CREATE TABLE IF NOT EXISTS fine (
                id SERIAL PRIMARY KEY,
                user_id INT REFERENCES users(id),
                loan_id INT REFERENCES loan(id),
                valor NUMERIC(10,2),
                pago SMALLINT DEFAULT 0,
                data_emitido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                data_pago TIMESTAMP
            )`,

            `CREATE TABLE IF NOT EXISTS reservation (
                id SERIAL PRIMARY KEY,
                user_id INT REFERENCES users(id),
                book_id INT REFERENCES books(id),
                data_reserva TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                estado VARCHAR(50),
                notified_at TIMESTAMP,
                CONSTRAINT uq_res_user_book_estado UNIQUE (user_id, book_id, estado)
            )`,

            `CREATE TABLE IF NOT EXISTS renewal_request (
                id SERIAL PRIMARY KEY,
                loan_id INT NOT NULL REFERENCES loan(id) ON DELETE CASCADE,
                user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
                status VARCHAR(50) NOT NULL DEFAULT 'pendente',
                requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                reviewed_by INT REFERENCES users(id) ON DELETE SET NULL,
                reviewed_at TIMESTAMP,
                reason TEXT
            )`,

            `CREATE TABLE IF NOT EXISTS email_notification_log (
                id SERIAL PRIMARY KEY,
                loan_id INT REFERENCES loan(id) ON DELETE CASCADE,
                reservation_id INT REFERENCES reservation(id) ON DELETE CASCADE,
                user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                notification_type VARCHAR(50) NOT NULL,
                email VARCHAR(255) NOT NULL,
                sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                status VARCHAR(50) DEFAULT 'sent'
            )`,

            `CREATE TABLE IF NOT EXISTS token_blacklist (
                id SERIAL PRIMARY KEY,
                jti VARCHAR(500) NOT NULL UNIQUE,
                user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                token_type VARCHAR(50) DEFAULT 'access',
                expires_at TIMESTAMP NOT NULL,
                blacklisted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                reason VARCHAR(255)
            )`,

            `CREATE TABLE IF NOT EXISTS audit_log (
                id SERIAL PRIMARY KEY,
                user_id INT,
                action VARCHAR(255),
                target_type VARCHAR(50),
                target_id INT,
                meta TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,
-- Compatibility operators and functions for MySQL parity
            CREATE OR REPLACE FUNCTION public.smallint_eq_bool(smallint, boolean) RETURNS boolean AS $
                SELECT ($1 != 0) = $2;
            $ LANGUAGE SQL IMMUTABLE;

            CREATE OR REPLACE FUNCTION public.bool_eq_smallint(boolean, smallint) RETURNS boolean AS $
                SELECT $1 = ($2 != 0);
            $ LANGUAGE SQL IMMUTABLE;

            DO $ BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_operator WHERE oprname = '=' AND oprleft = 'smallint'::regtype AND oprright = 'boolean'::regtype) THEN
                    CREATE OPERATOR public.= (
                        LEFTARG = smallint,
                        RIGHTARG = boolean,
                        PROCEDURE = public.smallint_eq_bool,
                        COMMUTATOR = =
                    );
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_operator WHERE oprname = '=' AND oprleft = 'boolean'::regtype AND oprright = 'smallint'::regtype) THEN
                    CREATE OPERATOR public.= (
                        LEFTARG = boolean,
                        RIGHTARG = smallint,
                        PROCEDURE = public.bool_eq_smallint,
                        COMMUTATOR = =
                    );
                END IF;
            END $;

            CREATE OR REPLACE FUNCTION CURDATE() RETURNS date AS $
                SELECT CURRENT_DATE;
            $ LANGUAGE SQL STABLE;

            CREATE OR REPLACE FUNCTION DATE_ADD(timestamptz, interval) RETURNS timestamptz AS $
                SELECT $1 + $2;
            $ LANGUAGE SQL IMMUTABLE;

            CREATE OR REPLACE FUNCTION DATE_ADD(timestamp, interval) RETURNS timestamp AS $
                SELECT $1 + $2;
            $ LANGUAGE SQL IMMUTABLE;

            CREATE OR REPLACE FUNCTION DATE_ADD(date, interval) RETURNS timestamp AS $
                SELECT ($1 + $2)::timestamp;
            $ LANGUAGE SQL IMMUTABLE;

            CREATE OR REPLACE FUNCTION DATE_SUB(timestamptz, interval) RETURNS timestamptz AS $
                SELECT $1 - $2;
            $ LANGUAGE SQL IMMUTABLE;

            CREATE OR REPLACE FUNCTION DATE_SUB(timestamp, interval) RETURNS timestamp AS $
                SELECT $1 - $2;
            $ LANGUAGE SQL IMMUTABLE;

            CREATE OR REPLACE FUNCTION DATE_SUB(date, interval) RETURNS timestamp AS $
                SELECT ($1 - $2)::timestamp;
            $ LANGUAGE SQL IMMUTABLE;
        ];

        for (const sql of ddlStatements) {
            await pgClient.query(sql);
        }
        console.log('✅ Schema tables & constraints created.\n');

        const tables = [
            'users',
            'authors',
            'category',
            'category_translations',
            'books',
            'book_author',
            'book_category',
            'copy',
            'global_settings',
            'loan',
            'course_requirements',
            'favorites',
            'fine',
            'reservation',
            'renewal_request',
            'email_notification_log',
            'token_blacklist',
            'audit_log'
        ];

        console.log('Transferring data...');

        for (const tableName of tables) {
            const [rows] = await mysqlConn.query(`SELECT * FROM \`${tableName}\``);
            if (rows.length === 0) {
                console.log(`   - ${tableName.padEnd(25)}: 0 rows (table empty)`);
                continue;
            }

            const columns = Object.keys(rows[0]);
            const colList = columns.map(c => `"${c}"`).join(', ');

            await pgClient.query(`TRUNCATE TABLE "${tableName}" CASCADE`);

            const batchSize = 100;
            for (let i = 0; i < rows.length; i += batchSize) {
                const batch = rows.slice(i, i + batchSize);
                const values = [];
                const valuePlaceholders = [];

                batch.forEach(row => {
                    const rowPlaceholders = [];
                    columns.forEach(col => {
                        let val = row[col];
                        if (val instanceof Date) {
                            val = val.toISOString();
                        } else if (typeof val === 'object' && val !== null) {
                            val = JSON.stringify(val);
                        }
                        values.push(val);
                        rowPlaceholders.push(`$${values.length}`);
                    });
                    valuePlaceholders.push(`(${rowPlaceholders.join(', ')})`);
                });

                const insertSql = `INSERT INTO "${tableName}" (${colList}) VALUES ${valuePlaceholders.join(', ')}`;
                await pgClient.query(insertSql, values);
            }

            if (columns.includes('id')) {
                await pgClient.query(`
                    SELECT setval(
                        pg_get_serial_sequence('"${tableName}"', 'id'),
                        COALESCE((SELECT MAX(id) FROM "${tableName}"), 1),
                        (SELECT COUNT(*) FROM "${tableName}") > 0
                    )
                `);
            }

            console.log(`   ✅ ${tableName.padEnd(25)}: ${rows.length} rows migrated`);
        }

        console.log('\n----------------------------------------------------');
        console.log('  DATA VERIFICATION');
        console.log('----------------------------------------------------');
        let success = true;

        for (const tableName of tables) {
            const [mRows] = await mysqlConn.query(`SELECT COUNT(*) as c FROM \`${tableName}\``);
            const mCount = mRows[0].c;
            const pRes = await pgClient.query(`SELECT COUNT(*) as c FROM "${tableName}"`);
            const pCount = parseInt(pRes.rows[0].c, 10);

            const match = mCount === pCount;
            if (!match) success = false;
            console.log(`   ${match ? '✅' : '❌'} ${tableName.padEnd(25)}: MySQL = ${String(mCount).padStart(3)} | Neon PG = ${String(pCount).padStart(3)}`);
        }

        console.log('----------------------------------------------------');
        if (success) {
            console.log('✨ All tables and rows match 100%! Migration succeeded!\n');
        } else {
            console.error('⚠️ Warning: Some row counts differed. Please inspect logs.\n');
        }
    } catch (err) {
        console.error('❌ Migration failed:', err);
        throw err;
    } finally {
        if (mysqlConn) await mysqlConn.end();
        if (pgClient) await pgClient.end();
    }
}

if (require.main === module) {
    runMigration().catch(err => {
        console.error(err);
        process.exit(1);
    });
}

module.exports = runMigration;
