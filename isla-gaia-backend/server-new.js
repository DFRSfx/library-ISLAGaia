// server.js - ISLA Gaia Library Backend Server
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const compression = require('compression');
const { body, validationResult, param, query } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'isla_gaia_library',
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Create database connection pool
const pool = mysql.createPool(dbConfig);

// Middleware
app.use(helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));
app.use(compression());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:12000',
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Auth rate limiting (stricter)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 5,
    skipSuccessfulRequests: true
});

// Middleware to add database connection to request
app.use((req, res, next) => {
    req.db = pool;
    next();
});

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'isla-gaia-library-jwt-secret-key-2024');

        // Verify user still exists and is active
        const [users] = await pool.execute(
            'SELECT id, email, role, estado FROM users WHERE id = ? AND estado = "activo"',
            [decoded.userId]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'User not found or inactive' });
        }

        req.user = users[0];
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Invalid or expired token' });
    }
};

// Middleware to check admin privileges
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Admin privileges required' });
    }
    next();
};

// Middleware to check librarian privileges (admin or librarian)
const requireLibrarian = (req, res, next) => {
    if (!['ADMIN', 'LIBRARIAN'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Librarian privileges required' });
    }
    next();
};

// Middleware to check staff privileges (admin, librarian, or teacher)
const requireStaff = (req, res, next) => {
    if (!['ADMIN', 'LIBRARIAN', 'TEACHER'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Staff privileges required' });
    }
    next();
};

// Add middleware functions to request object for routes
app.use((req, res, next) => {
    req.authenticateToken = authenticateToken;
    req.requireAdmin = requireAdmin;
    req.requireLibrarian = requireLibrarian;
    req.requireStaff = requireStaff;
    next();
});

// Audit logging function
const logAction = async (userId, action, tableName, recordId = null, oldValues = null, newValues = null, req = null) => {
    try {
        await pool.execute(
            'INSERT INTO audit_log (user_id, action, target_type, target_id, old_values, new_values, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
                userId,
                action,
                tableName,
                recordId,
                oldValues ? JSON.stringify(oldValues) : null,
                newValues ? JSON.stringify(newValues) : null,
                req ? req.ip : null,
                req ? req.get('User-Agent') : null
            ]
        );
    } catch (error) {
        console.error('Audit logging failed:', error);
    }
};

// Add logAction to request object
app.use((req, res, next) => {
    req.logAction = logAction;
    next();
});

// AUTHENTICATION ROUTES

// Login endpoint
app.post('/api/auth/login', authLimiter, [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 1 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        // Find user by email
        const [users] = await pool.execute(
            `SELECT id, email, password_hash, nome, role, estado, email_verified 
             FROM users WHERE email = ?`,
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = users[0];

        if (user.estado !== 'activo') {
            return res.status(401).json({ error: 'Account is deactivated' });
        }

        if (!user.email_verified) {
            return res.status(401).json({ error: 'Email not verified' });
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Update last login
        await pool.execute(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
            [user.id]
        );

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET || 'isla-gaia-library-jwt-secret-key-2024',
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        // Log action
        await logAction(user.id, 'LOGIN', 'users', user.id, null, null, req);

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.nome,
                role: user.role,
                accountType: user.role.toLowerCase() // For frontend compatibility
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Register endpoint (for students)
app.post('/api/auth/register', authLimiter, [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('name').isLength({ min: 1 }).trim(),
    body('studentNumber').optional().isLength({ min: 1 }).trim(),
    body('departmentId').optional().isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password, name, studentNumber, departmentId } = req.body;

        // Check if user already exists
        const [existingUsers] = await pool.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Hash password
        const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Insert new user
        const [result] = await pool.execute(
            `INSERT INTO users (email, password_hash, nome, role, numero_estudante, departamento_id, email_verified) 
             VALUES (?, ?, ?, 'STUDENT', ?, ?, TRUE)`,
            [email, passwordHash, name, studentNumber, departmentId]
        );

        // Log action
        await logAction(result.insertId, 'REGISTER', 'users', result.insertId, null,
            { email, name, studentNumber }, req);

        res.status(201).json({
            message: 'User registered successfully',
            userId: result.insertId
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get current user profile
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const [users] = await pool.execute(
            `SELECT u.id, u.email, u.nome, u.role, u.numero_estudante, 
             u.numero_funcionario, u.telefone, u.departamento_id, u.created_at, u.last_login,
             d.nome as departamento_nome, d.sigla as departamento_sigla
             FROM users u
             LEFT JOIN department d ON u.departamento_id = d.id
             WHERE u.id = ?`,
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = users[0];
        res.json({
            id: user.id,
            email: user.email,
            name: user.nome,
            role: user.role,
            studentNumber: user.numero_estudante,
            employeeNumber: user.numero_funcionario,
            phone: user.telefone,
            department: {
                id: user.departamento_id,
                name: user.departamento_nome,
                abbreviation: user.departamento_sigla
            },
            createdAt: user.created_at,
            lastLogin: user.last_login
        });
    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Import route modules
const booksRoutes = require('./routes/books');
const loansRoutes = require('./routes/loans');
const reservationsRoutes = require('./routes/reservations');
const finesRoutes = require('./routes/fines');
const reportsRoutes = require('./routes/reports');

// Use route modules
app.use('/api/books', booksRoutes);
app.use('/api/loans', loansRoutes);
app.use('/api/reservations', reservationsRoutes);
app.use('/api/fines', finesRoutes);
app.use('/api/reports', reportsRoutes);

// ADDITIONAL UTILITY ROUTES

// Get departments
app.get('/api/departments', async (req, res) => {
    try {
        const [departments] = await pool.execute(
            'SELECT id, nome, sigla FROM department ORDER BY nome'
        );
        res.json(departments);
    } catch (error) {
        console.error('Departments fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get categories
app.get('/api/categories', async (req, res) => {
    try {
        const [categories] = await pool.execute(
            `SELECT c.id, c.nome, c.descricao, c.parent_id,
             p.nome as parent_name
             FROM category c
             LEFT JOIN category p ON c.parent_id = p.id
             ORDER BY c.parent_id, c.nome`
        );
        res.json(categories);
    } catch (error) {
        console.error('Categories fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get authors
app.get('/api/authors', [
    query('search').optional().isLength({ max: 255 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const limit = parseInt(req.query.limit) || 50;
        let whereClause = '';
        let queryParams = [];

        if (req.query.search) {
            whereClause = 'WHERE nome LIKE ?';
            queryParams.push(`%${req.query.search}%`);
        }

        const [authors] = await pool.execute(
            `SELECT id, nome, bio FROM authors ${whereClause} ORDER BY nome LIMIT ?`,
            [...queryParams, limit]
        );

        res.json(authors);
    } catch (error) {
        console.error('Authors fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
    try {
        // Test database connection
        await pool.execute('SELECT 1');
        
        res.json({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            database: 'connected',
            version: '1.0.0'
        });
    } catch (error) {
        console.error('Health check failed:', error);
        res.status(503).json({
            status: 'unhealthy',
            timestamp: new Date().toISOString(),
            database: 'disconnected',
            error: error.message
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        message: `Route ${req.method} ${req.path} not found`
    });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully');
    await pool.end();
    process.exit(0);
});

process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully');
    await pool.end();
    process.exit(0);
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 ISLA Gaia Library Server running on port ${PORT}`);
    console.log(`📚 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
    console.log(`💾 Database: ${process.env.DB_NAME || 'isla_gaia_library'}`);
});

module.exports = app;