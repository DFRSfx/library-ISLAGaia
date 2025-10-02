// server.js - Servidor Express.js Backend Corrigido
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const compression = require('compression');
const { body, validationResult, param, query } = require('express-validator');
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
app.use(helmet());
app.use(compression());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Auth rate limiting (stricter)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 auth requests per windowMs
    skipSuccessfulRequests: true
});

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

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

// Audit logging function
const logAction = async (userId, action, tableName, recordId = null, oldValues = null, newValues = null, req = null) => {
    try {
        await pool.execute(
            'INSERT INTO audit_log (user_id, action, table_name, record_id, old_values, new_values, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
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
            { expiresIn: '24h' }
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
            `INSERT INTO users (email, password_hash, nome, role, numero_estudante, departamento_id) 
             VALUES (?, ?, ?, 'STUDENT', ?, ?)`,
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

// RESOURCES ROUTES

// Get all resources with search and filtering
app.get('/api/resources', [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().isLength({ max: 255 }),
    query('area').optional().isInt(),
    query('type').optional().isIn(['book', 'article', 'thesis', 'multimedia', 'document']),
    query('language').optional().isIn(['portuguese', 'english', 'spanish', 'french', 'other']),
    query('availability').optional().isIn(['available', 'borrowed', 'digital_only', 'reserved']),
    query('year').optional().isInt({ min: 1900, max: new Date().getFullYear() })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        let whereConditions = [];
        let queryParams = [];

        // Build WHERE clause based on filters
        if (req.query.search) {
            whereConditions.push('(r.title LIKE ? OR r.abstract LIKE ? OR JSON_SEARCH(r.authors, "one", ?) IS NOT NULL)');
            const searchTerm = `%${req.query.search}%`;
            queryParams.push(searchTerm, searchTerm, `%${req.query.search}%`);
        }

        if (req.query.area) {
            whereConditions.push('r.area_id = ?');
            queryParams.push(req.query.area);
        }

        if (req.query.type) {
            whereConditions.push('r.resource_type = ?');
            queryParams.push(req.query.type);
        }

        if (req.query.language) {
            whereConditions.push('r.language = ?');
            queryParams.push(req.query.language);
        }

        if (req.query.availability) {
            whereConditions.push('r.availability_status = ?');
            queryParams.push(req.query.availability);
        }

        if (req.query.year) {
            whereConditions.push('r.publication_year = ?');
            queryParams.push(req.query.year);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get total count
        const countQuery = `
            SELECT COUNT(*) as total 
            FROM resources r 
            INNER JOIN resource_areas ra ON r.area_id = ra.id 
            ${whereClause}
        `;
        const [countResult] = await pool.execute(countQuery, queryParams);
        const total = countResult[0].total;

        // Get resources
        const resourcesQuery = `
            SELECT r.id, r.title, r.authors, r.resource_type, r.publication_year, 
                   r.language, r.isbn, r.publisher, r.abstract, r.keywords,
                   r.availability_status, r.total_copies, r.available_copies,
                   r.formats_available, r.accessibility_rating, r.cover_image_url,
                   ra.name as area_name, ra.name_en as area_name_en
            FROM resources r
            INNER JOIN resource_areas ra ON r.area_id = ra.id
            ${whereClause}
            ORDER BY r.created_at DESC
            LIMIT ? OFFSET ?
        `;

        const [resources] = await pool.execute(resourcesQuery, [...queryParams, limit, offset]);

        res.json({
            data: resources,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Resources fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get single resource by ID
app.get('/api/resources/:id', [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const [resources] = await pool.execute(
            `SELECT r.*, ra.name as area_name, ra.name_en as area_name_en,
             u.first_name as created_by_name
             FROM resources r
             INNER JOIN resource_areas ra ON r.area_id = ra.id
             INNER JOIN users u ON r.created_by = u.id
             WHERE r.id = ?`,
            [req.params.id]
        );

        if (resources.length === 0) {
            return res.status(404).json({ error: 'Resource not found' });
        }

        res.json(resources[0]);
    } catch (error) {
        console.error('Resource fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get external databases
app.get('/api/databases', [
    query('category').optional().isIn(['multidisciplinary', 'business', 'technology', 'tourism', 'communication', 'open', 'institutional'])
], async (req, res) => {
    try {
        let whereClause = 'WHERE is_active = TRUE';
        let queryParams = [];

        if (req.query.category) {
            whereClause += ' AND category = ?';
            queryParams.push(req.query.category);
        }

        const [databases] = await pool.execute(
            `SELECT id, name, description, category, url, access_type, subjects, 
             content_types, is_featured, usage_stats, last_updated
             FROM external_databases 
             ${whereClause}
             ORDER BY is_featured DESC, name ASC`,
            queryParams
        );

        res.json(databases);
    } catch (error) {
        console.error('Databases fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// USER LOANS AND RESERVATIONS

// Get user's active loans
app.get('/api/user/loans', authenticateToken, async (req, res) => {
    try {
        const [loans] = await pool.execute(
            `SELECT l.id, l.loan_date, l.due_date, l.renewal_count, l.max_renewals, l.status,
             r.id as resource_id, r.title, r.authors, r.resource_type
             FROM loans l
             INNER JOIN resources r ON l.resource_id = r.id
             WHERE l.user_id = ? AND l.status IN ('active', 'overdue')
             ORDER BY l.due_date ASC`,
            [req.user.id]
        );

        res.json(loans);
    } catch (error) {
        console.error('Loans fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user's reservations
app.get('/api/user/reservations', authenticateToken, async (req, res) => {
    try {
        const [reservations] = await pool.execute(
            `SELECT re.id, re.reservation_date, re.expiry_date, re.status, re.position_in_queue,
             r.id as resource_id, r.title, r.authors, r.resource_type
             FROM reservations re
             INNER JOIN resources r ON re.resource_id = r.id
             WHERE re.user_id = ? AND re.status = 'active'
             ORDER BY re.reservation_date ASC`,
            [req.user.id]
        );

        res.json(reservations);
    } catch (error) {
        console.error('Reservations fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ADMIN ROUTES

// Get dashboard statistics (admin only)
app.get('/api/admin/dashboard', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const stats = {};

        // Total users by type
        const [userStats] = await pool.execute(
            'SELECT account_type, COUNT(*) as count FROM users GROUP BY account_type'
        );
        stats.users = userStats.reduce((acc, row) => {
            acc[row.account_type] = row.count;
            return acc;
        }, {});

        // Total resources by type
        const [resourceStats] = await pool.execute(
            'SELECT resource_type, COUNT(*) as count FROM resources GROUP BY resource_type'
        );
        stats.resources = resourceStats.reduce((acc, row) => {
            acc[row.resource_type] = row.count;
            return acc;
        }, {});

        // Active loans
        const [loanStats] = await pool.execute(
            'SELECT COUNT(*) as active_loans FROM loans WHERE status IN ("active", "overdue")'
        );
        stats.activeLoans = loanStats[0].active_loans;

        // Overdue loans
        const [overdueStats] = await pool.execute(
            'SELECT COUNT(*) as overdue_loans FROM loans WHERE status = "active" AND due_date < CURDATE()'
        );
        stats.overdueLoans = overdueStats[0].overdue_loans;

        // Active reservations
        const [reservationStats] = await pool.execute(
            'SELECT COUNT(*) as active_reservations FROM reservations WHERE status = "active"'
        );
        stats.activeReservations = reservationStats[0].active_reservations;

        // Recent activity (last 30 days)
        const [activityStats] = await pool.execute(
            `SELECT DATE(created_at) as date, COUNT(*) as count 
             FROM loans 
             WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
             GROUP BY DATE(created_at)
             ORDER BY date DESC`
        );
        stats.recentActivity = activityStats;

        res.json(stats);
    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all users (admin only)
app.get('/api/admin/users', authenticateToken, requireAdmin, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().isLength({ max: 255 }),
    query('accountType').optional().isIn(['student', 'teacher', 'researcher', 'staff', 'admin'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        let whereConditions = [];
        let queryParams = [];

        if (req.query.search) {
            whereConditions.push('(first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)');
            const searchTerm = `%${req.query.search}%`;
            queryParams.push(searchTerm, searchTerm, searchTerm);
        }

        if (req.query.accountType) {
            whereConditions.push('account_type = ?');
            queryParams.push(req.query.accountType);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get total count
        const [countResult] = await pool.execute(`SELECT COUNT(*) as total FROM users ${whereClause}`, queryParams);
        const total = countResult[0].total;

        // Get users
        const [users] = await pool.execute(
            `SELECT id, email, first_name, last_name, account_type, student_number, employee_number,
             phone, department, course, is_active, email_verified, created_at, last_login
             FROM users ${whereClause}
             ORDER BY created_at DESC
             LIMIT ? OFFSET ?`,
            [...queryParams, limit, offset]
        );

        res.json({
            data: users,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Admin users fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update user (admin only)
app.put('/api/admin/users/:id', authenticateToken, requireAdmin, [
    param('id').isInt(),
    body('isActive').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const { isActive } = req.body;

        // Get current user data
        const [currentUser] = await pool.execute(
            'SELECT * FROM users WHERE id = ?',
            [userId]
        );

        if (currentUser.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        await pool.execute(
            'UPDATE users SET is_active = ? WHERE id = ?',
            [isActive, userId]
        );

        // Log action
        await logAction(req.user.id, 'UPDATE_USER', 'users', userId,
            currentUser[0], { isActive }, req);

        res.json({ message: 'User updated successfully' });
    } catch (error) {
        console.error('Admin user update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all loans (staff/admin only)
app.get('/api/admin/loans', authenticateToken, requireStaff, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['active', 'returned', 'overdue', 'lost'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        let whereConditions = [];
        let queryParams = [];

        if (req.query.status) {
            whereConditions.push('l.status = ?');
            queryParams.push(req.query.status);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get total count
        const [countResult] = await pool.execute(
            `SELECT COUNT(*) as total FROM loans l ${whereClause}`,
            queryParams
        );
        const total = countResult[0].total;

        // Get loans
        const [loans] = await pool.execute(
            `SELECT l.id, l.loan_date, l.due_date, l.return_date, l.renewal_count, 
             l.max_renewals, l.status, l.notes,
             u.first_name, u.last_name, u.email, u.account_type,
             r.title, r.authors, r.resource_type,
             staff.first_name as created_by_name
             FROM loans l
             INNER JOIN users u ON l.user_id = u.id
             INNER JOIN resources r ON l.resource_id = r.id
             INNER JOIN users staff ON l.created_by = staff.id
             ${whereClause}
             ORDER BY l.loan_date DESC
             LIMIT ? OFFSET ?`,
            [...queryParams, limit, offset]
        );

        res.json({
            data: loans,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Admin loans fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Return loan (staff/admin only)
app.post('/api/admin/loans/:id/return', authenticateToken, requireStaff, [
    param('id').isInt(),
    body('notes').optional().isLength({ max: 500 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const loanId = req.params.id;
        const { notes } = req.body;

        // Get loan details
        const [loans] = await pool.execute(
            'SELECT l.*, r.id as resource_id FROM loans l INNER JOIN resources r ON l.resource_id = r.id WHERE l.id = ? AND l.status = "active"',
            [loanId]
        );

        if (loans.length === 0) {
            return res.status(404).json({ error: 'Active loan not found' });
        }

        const loan = loans[0];

        // Update loan status
        await pool.execute(
            'UPDATE loans SET status = "returned", return_date = CURRENT_TIMESTAMP, notes = ? WHERE id = ?',
            [notes, loanId]
        );

        // Update resource availability
        await pool.execute(
            'UPDATE resources SET available_copies = available_copies + 1, availability_status = "available" WHERE id = ?',
            [loan.resource_id]
        );

        // Log action
        await logAction(req.user.id, 'RETURN_LOAN', 'loans', loanId,
            loan, { status: 'returned', notes }, req);

        res.json({ message: 'Loan returned successfully' });
    } catch (error) {
        console.error('Admin loan return error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});