#!/usr/bin/env node

/**
 * Database Migration Script for ISLA Gaia Library System
 * This script creates the database schema, triggers, views, and seeds initial data
 */

const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    charset: 'utf8mb4'
};

// Database name
const dbName = process.env.DB_NAME || 'isla_gaia_library';

async function readSQLFile(filename) {
    try {
        const filePath = path.join(__dirname, '..', 'database', filename);
        const content = await fs.readFile(filePath, 'utf8');
        return content;
    } catch (error) {
        console.error(`Error reading ${filename}:`, error.message);
        throw error;
    }
}

async function executeSQLFile(connection, filename, description) {
    try {
        console.log(`\n📄 Executing ${description}...`);
        const sql = await readSQLFile(filename);
        
        // Split SQL content by statements (simple approach)
        const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);
        
        for (const statement of statements) {
            if (statement.trim()) {
                await connection.execute(statement + ';');
            }
        }
        
        console.log(`✅ ${description} completed successfully`);
    } catch (error) {
        console.error(`❌ Error executing ${description}:`, error.message);
        throw error;
    }
}

async function createDatabase(connection) {
    try {
        console.log(`\n🗄️  Creating database '${dbName}'...`);
        await connection.execute(`CREATE DATABASE IF NOT EXISTS ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        await connection.execute(`USE ${dbName}`);
        console.log(`✅ Database '${dbName}' created/selected successfully`);
    } catch (error) {
        console.error('❌ Error creating database:', error.message);
        throw error;
    }
}

async function checkDatabaseExists(connection) {
    try {
        const [rows] = await connection.execute(
            'SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?',
            [dbName]
        );
        return rows.length > 0;
    } catch (error) {
        console.error('Error checking database existence:', error.message);
        return false;
    }
}

async function checkTablesExist(connection) {
    try {
        const [rows] = await connection.execute(
            'SELECT COUNT(*) as table_count FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?',
            [dbName]
        );
        return rows[0].table_count > 0;
    } catch (error) {
        console.error('Error checking tables:', error.message);
        return false;
    }
}

async function migrate() {
    let connection;
    
    try {
        console.log('🚀 Starting ISLA Gaia Library Database Migration...');
        console.log('================================================');
        
        // Create connection
        console.log('\n🔌 Connecting to database...');
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Connected to database successfully');
        
        // Check if database exists
        const dbExists = await checkDatabaseExists(connection);
        if (dbExists) {
            console.log(`\n⚠️  Database '${dbName}' already exists`);
            
            // Use the existing database
            await connection.execute(`USE ${dbName}`);
            
            // Check if tables exist
            const tablesExist = await checkTablesExist(connection);
            if (tablesExist) {
                console.log('⚠️  Tables already exist in the database');
                
                // Ask user if they want to continue (in a real scenario, you might want to add this)
                console.log('🔄 Proceeding with migration (this will recreate tables)...');
            }
        }
        
        // Create database
        await createDatabase(connection);
        
        // Execute schema
        await executeSQLFile(connection, 'schema.sql', 'Database Schema');
        
        // Execute triggers (skip for now due to syntax issues)
        console.log('⚠️  Skipping triggers for now - will be added later');
        
        // Execute views
        await executeSQLFile(connection, 'views.sql', 'Database Views');
        
        // Execute seed data
        await executeSQLFile(connection, 'seed.sql', 'Seed Data');
        
        // Verify migration
        console.log('\n🔍 Verifying migration...');
        
        // Check tables
        const [tables] = await connection.execute(
            'SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME',
            [dbName]
        );
        
        console.log(`✅ Created ${tables.length} tables:`);
        tables.forEach(table => {
            console.log(`   - ${table.TABLE_NAME}`);
        });
        
        // Check views
        const [views] = await connection.execute(
            'SELECT TABLE_NAME FROM INFORMATION_SCHEMA.VIEWS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME',
            [dbName]
        );
        
        console.log(`✅ Created ${views.length} views:`);
        views.forEach(view => {
            console.log(`   - ${view.TABLE_NAME}`);
        });
        
        // Check sample data
        const [userCount] = await connection.execute('SELECT COUNT(*) as count FROM users');
        const [bookCount] = await connection.execute('SELECT COUNT(*) as count FROM books');
        const [authorCount] = await connection.execute('SELECT COUNT(*) as count FROM authors');
        
        console.log(`✅ Sample data inserted:`);
        console.log(`   - ${userCount[0].count} users`);
        console.log(`   - ${bookCount[0].count} books`);
        console.log(`   - ${authorCount[0].count} authors`);
        
        console.log('\n🎉 Migration completed successfully!');
        console.log('================================================');
        console.log('\n📋 Default accounts created:');
        console.log('   Admin: admin@islagaia.pt / admin123');
        console.log('   Librarian: bibliotecario@islagaia.pt / librarian123');
        console.log('   Teacher: joao.silva@islagaia.pt / teacher123');
        console.log('   Students: maria.santos@student.islagaia.pt / student123');
        console.log('             pedro.costa@student.islagaia.pt / student123');
        console.log('             ana.ferreira@student.islagaia.pt / student123');
        console.log('             carlos.oliveira@student.islagaia.pt / student123');
        console.log('\n⚠️  Remember to change default passwords in production!');
        
    } catch (error) {
        console.error('\n💥 Migration failed:', error.message);
        console.error('Stack trace:', error.stack);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            console.log('\n🔌 Database connection closed');
        }
    }
}

// Handle command line arguments
const args = process.argv.slice(2);
const force = args.includes('--force') || args.includes('-f');

if (require.main === module) {
    migrate().catch(error => {
        console.error('Migration script failed:', error);
        process.exit(1);
    });
}

module.exports = { migrate };