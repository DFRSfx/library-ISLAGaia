const express = require('express');
const { query, param, body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const Reservation = require('../models/Reservation');
const PasswordReset = require('../models/PasswordReset');
const emailService = require('../services/emailService');
const db = require('../config/database');
const { logAudit } = require('../utils/auditLog');
const router = express.Router();

/**
 * Middleware to verify if the authenticated user has admin role
 *
 * @middleware
 * @param {Object} req - Express request object
 * @param {Object} req.user - Authenticated user object
 * @param {string} req.user.role - User role (expected to be 'ADMIN')
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void|Object} Returns 403 error if user is not admin, otherwise calls next()
 * @description This middleware checks if the authenticated user has ADMIN role. If not, returns a 403 Forbidden error.
 */
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
    }
    next();
};

/**
 * Middleware to verify if the authenticated user has admin or librarian role
 *
 * @middleware
 * @param {Object} req - Express request object
 * @param {Object} req.user - Authenticated user object
 * @param {string} req.user.role - User role (expected to be 'ADMIN' or 'LIBRARIAN')
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void|Object} Returns 403 error if user is neither admin nor librarian, otherwise calls next()
 * @description This middleware checks if the authenticated user has ADMIN or LIBRARIAN role. If not, returns a 403 Forbidden error.
 */
const requireAdminOrLibrarian = (req, res, next) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'LIBRARIAN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas administradores e bibliotecários.' });
    }
    next();
};

/**
 * GET /api/admin/dashboard - Retrieve general dashboard statistics
 *
 * @route GET /api/admin/dashboard
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Dashboard statistics including user counts, resource counts, loan statistics, active reservations, and recent activity
 * @returns {Object} 500 - Internal server error
 * @description Retrieves comprehensive dashboard statistics including:
 * - User counts by role (student, professor, librarian, admin)
 * - Resource counts by type (book, article, thesis, ebook)
 * - Active and overdue loans
 * - Active reservations (pending status)
 * - Recent loan activity for the last 30 days
 *
 * @example
 * // Response format:
 * {
 *   "users": { "student": 150, "professor": 20, "librarian": 5, "admin": 2 },
 *   "resources": { "book": 1000, "article": 500, "thesis": 100, "ebook": 300 },
 *   "activeLoans": 75,
 *   "overdueLoans": 12,
 *   "activeReservations": 25,
 *   "recentActivity": [{ "date": "2025-11-25", "count": 5 }]
 * }
 */
router.get('/dashboard', authenticateToken, requireAdminOrLibrarian, async (req, res) => {
    try {
        // Contar utilizadores por tipo
        const [userStatsRows] = await db.query(`
            SELECT role, COUNT(*) as count
            FROM users
            WHERE estado = 'activo'
            GROUP BY role
        `);

        const users = {
            student: 0,
            professor: 0,
            librarian: 0,
            admin: 0
        };

        userStatsRows.forEach(row => {
            if (row && row.role) {
                const role = row.role.toLowerCase();
                if (users.hasOwnProperty(role)) {
                    users[role] = parseInt(row.count);
                }
            }
        });

        // Contar recursos por tipo
        const [resourceStatsRows] = await db.query(`
            SELECT tipo, COUNT(*) as count
            FROM books
            GROUP BY tipo
        `);

        const resources = {
            book: 0,
            article: 0,
            thesis: 0,
            ebook: 0
        };

        resourceStatsRows.forEach(row => {
            if (row && row.tipo) {
                const type = row.tipo.toLowerCase();
                if (resources.hasOwnProperty(type)) {
                    resources[type] = parseInt(row.count);
                }
            }
        });

        // Empréstimos ativos e em atraso
        const [loanStatsRows] = await db.query(`
            SELECT
                SUM(CASE WHEN estado = 'activo' THEN 1 ELSE 0 END) as active_loans,
                SUM(CASE WHEN estado = 'atrasado' THEN 1 ELSE 0 END) as overdue_loans,
                SUM(CASE WHEN estado IN ('activo', 'atrasado') THEN 1 ELSE 0 END) as total_active
            FROM loan
        `);

        const activeLoans = loanStatsRows.length > 0 ? parseInt(loanStatsRows[0].total_active) || 0 : 0;
        const overdueLoans = loanStatsRows.length > 0 ? parseInt(loanStatsRows[0].overdue_loans) || 0 : 0;

        // Reservas ativas
        const [reservationStatsRows] = await db.query(`
            SELECT COUNT(*) as count
            FROM reservation
            WHERE estado = 'pendente'
        `);

        const activeReservations = reservationStatsRows.length > 0 ? parseInt(reservationStatsRows[0].count) || 0 : 0;

        // Atividade recente (últimos 30 dias)
        const [activityStatsRows] = await db.query(`
            SELECT
                DATE(data_inicio) as date,
                COUNT(*) as count
            FROM loan
            WHERE data_inicio >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY DATE(data_inicio)
            ORDER BY date DESC
            LIMIT 30
        `);

        const recentActivity = activityStatsRows.map(row => ({
            date: row.date,
            count: parseInt(row.count)
        }));

        res.json({
            users,
            resources,
            activeLoans,
            overdueLoans,
            activeReservations,
            recentActivity
        });
    } catch (error) {
        console.error('Erro ao buscar estatísticas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/admin/statistics/top-requested-books - Retrieve statistics for most requested books
 *
 * @route GET /api/admin/statistics/top-requested-books
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {number} [req.query.limit=10] - Maximum number of results to return (1-50)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Top requested books and high demand/low stock warnings
 * @returns {Object} 400 - Validation errors
 * @returns {Object} 500 - Internal server error
 * @description Retrieves two lists of books:
 * 1. Top requested books: Books with the most reservations and loans, sorted by total requests
 * 2. High demand/low stock: Books with pending reservations exceeding stock or zero stock with recent activity
 *
 * Each book includes:
 * - Basic info (id, codigo, titulo, tipo, stock, disponibilidade_status)
 * - Authors array
 * - Images array
 * - Request counts (reservation_count, loan_count, total_requests)
 * - Pending reservations
 * - Warning level (for high demand/low stock books)
 *
 * @example
 * // Response format:
 * {
 *   "topRequested": [
 *     { "id": 1, "titulo": "Book Title", "authors": ["Author Name"], "total_requests": 45 }
 *   ],
 *   "highDemandLowStock": [
 *     { "id": 2, "titulo": "Popular Book", "stock": 2, "pending_reservations": 10, "warning_level": "high" }
 *   ]
 * }
 */
router.get('/statistics/top-requested-books', authenticateToken, requireAdminOrLibrarian, [
    query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const limit = parseInt(req.query.limit) || 10;

        // Get most requested books (by reservations + loans)
        const [topRequestedRows] = await db.query(`
            SELECT
                b.id,
                b.codigo,
                b.titulo,
                b.tipo,
                b.stock,
                b.disponibilidade_status,
                b.imagens,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors,
                COALESCE(reservation_count, 0) as reservation_count,
                COALESCE(loan_count, 0) as loan_count,
                COALESCE(reservation_count, 0) + COALESCE(loan_count, 0) as total_requests,
                COALESCE(pending_reservations, 0) as pending_reservations
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as reservation_count
                FROM reservation
                GROUP BY book_id
            ) r ON b.id = r.book_id
            LEFT JOIN (
                SELECT b2.id as book_id, COUNT(*) as loan_count
                FROM books b2
                JOIN copy c ON b2.id = c.book_id
                JOIN loan l ON c.id = l.copy_id
                GROUP BY b2.id
            ) l ON b.id = l.book_id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as pending_reservations
                FROM reservation
                WHERE estado = 'pendente'
                GROUP BY book_id
            ) pr ON b.id = pr.book_id
            GROUP BY b.id, b.codigo, b.titulo, b.tipo, b.stock, b.disponibilidade_status,
                     b.imagens, reservation_count, loan_count, pending_reservations
            HAVING total_requests > 0
            ORDER BY total_requests DESC, pending_reservations DESC
            LIMIT ?
        `, [limit]);

        // Get books with high demand and low stock (warnings)
        const [highDemandLowStockRows] = await db.query(`
            SELECT
                b.id,
                b.codigo,
                b.titulo,
                b.tipo,
                b.stock,
                b.disponibilidade_status,
                b.imagens,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors,
                COALESCE(pr.pending_reservations, 0) as pending_reservations,
                COALESCE(out_of_stock_count, 0) as out_of_stock_count
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as pending_reservations
                FROM reservation
                WHERE estado = 'pendente'
                GROUP BY book_id
            ) pr ON b.id = pr.book_id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as out_of_stock_count
                FROM reservation
                WHERE estado IN ('pendente', 'disponivel')
                  AND DATE(data_reserva) > DATE_SUB(CURDATE(), INTERVAL 90 DAY)
                GROUP BY book_id
            ) oos ON b.id = oos.book_id
            GROUP BY b.id, b.codigo, b.titulo, b.tipo, b.stock, b.disponibilidade_status,
                     b.imagens, pending_reservations, out_of_stock_count
            HAVING (pending_reservations > stock OR (stock = 0 AND out_of_stock_count > 3))
            ORDER BY pending_reservations DESC, out_of_stock_count DESC
            LIMIT 20
        `);

        // Process results to parse images
        const topRequested = topRequestedRows.map(book => ({
            ...book,
            authors: book.authors ? book.authors.split(', ') : [],
            imagens: book.imagens ? (typeof book.imagens === 'string' ? JSON.parse(book.imagens) : book.imagens) : [],
            reservation_count: parseInt(book.reservation_count),
            loan_count: parseInt(book.loan_count),
            total_requests: parseInt(book.total_requests),
            pending_reservations: parseInt(book.pending_reservations)
        }));

        const highDemandLowStock = highDemandLowStockRows.map(book => ({
            ...book,
            authors: book.authors ? book.authors.split(', ') : [],
            imagens: book.imagens ? (typeof book.imagens === 'string' ? JSON.parse(book.imagens) : book.imagens) : [],
            pending_reservations: parseInt(book.pending_reservations),
            out_of_stock_count: parseInt(book.out_of_stock_count),
            warning_level: book.pending_reservations > book.stock * 2 ? 'high' :
                          book.pending_reservations > book.stock ? 'medium' : 'low'
        }));

        res.json({
            topRequested,
            highDemandLowStock
        });
    } catch (error) {
        console.error('Erro ao buscar estatísticas de livros:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/admin/users - List users with pagination and filters
 *
 * @route GET /api/admin/users
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=20] - Number of results per page (1-100)
 * @param {string} [req.query.search] - Search term for user ID, name, email, or student number
 * @param {string} [req.query.accountType] - Filter by account type (role)
 * @param {string} [req.query.status] - Filter by user status (activo, suspenso)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Paginated list of users
 * @returns {Object} 400 - Validation errors
 * @returns {Object} 500 - Internal server error
 * @description Retrieves a paginated list of users with optional filtering by search term, account type, and status.
 * Search can match user ID (exact), name, email, or student number (partial match).
 * Returns user information including email, name, role, student number, phone number, status, profile image, and timestamps.
 *
 * @example
 * // Response format:
 * {
 *   "data": [
 *     {
 *       "id": 1, "email": "user@example.com", "nome": "John Doe",
 *       "role": "STUDENT", "numero_estudante": "20240001", "estado": "activo"
 *     }
 *   ],
 *   "pagination": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 }
 * }
 */
router.get('/users', authenticateToken, requireAdminOrLibrarian, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('accountType').optional().trim(),
    query('status').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';
        const accountType = req.query.accountType || '';
        const status = req.query.status || '';

        let query = `
            SELECT
                id, email, nome, role, 
                numero_interno as numero_estudante,
                phonenumber, estado, profile_img,
                created_at, updated_at
            FROM users
            WHERE 1=1
        `;

        const params = [];

        if (search) {
            query += ` AND (id = ? OR nome LIKE ? OR email LIKE ? OR numero_interno LIKE ?)`;
            // Try to parse search as int for ID search, otherwise use 0
            const searchId = !isNaN(search) ? parseInt(search) : 0;
            params.push(searchId, `%${search}%`, `%${search}%`, `%${search}%`);
        }

        if (accountType) {
            query += ` AND role = ?`;
            params.push(accountType.toUpperCase());
        }

        if (status) {
            query += ` AND estado = ?`;
            params.push(status);
        }

        // Contar total - use same WHERE conditions
        let countQuery = `SELECT COUNT(*) as count FROM users WHERE 1=1`;
        let countParams = [];

        if (search) {
            countQuery += ` AND (id = ? OR nome LIKE ? OR email LIKE ? OR numero_interno LIKE ?)`;
            const searchId = !isNaN(search) ? parseInt(search) : 0;
            countParams = [searchId, `%${search}%`, `%${search}%`, `%${search}%`];
        }

        if (accountType) {
            countQuery += ` AND role = ?`;
            countParams.push(accountType.toUpperCase());
        }

        if (status) {
            countQuery += ` AND estado = ?`;
            countParams.push(status);
        }

        // Execute count query first (mais eficiente)
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0]?.count || 0;

        // Se não houver resultados, retornar imediatamente
        if (total === 0) {
            return res.json({
                data: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    totalPages: 0
                }
            });
        }

        // Adicionar ordenação e paginação
        query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [result] = await db.query(query, params);

        res.json({
            data: result,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao listar utilizadores:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/admin/users - Create a new user
 *
 * @route POST /api/admin/users
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {string} req.body.email - User email (must be valid and unique)
 * @param {string} req.body.password - User password (minimum 6 characters)
 * @param {string} req.body.first_name - User first name
 * @param {string} req.body.account_type - Account type (student, teacher, professor, researcher, staff, admin)
 * @param {string} [req.body.student_number] - Student number (must be unique if provided)
 * @param {string} [req.body.employee_number] - Employee number
 * @param {string} [req.body.phonenumber] - Phone number
 * @param {string} [req.body.course] - Course name
 * @param {boolean} [req.body.is_active=true] - Whether the user account is active
 * @param {Object} res - Express response object
 * @returns {Object} 201 - User created successfully with user ID
 * @returns {Object} 400 - Validation errors or duplicate email/student number
 * @returns {Object} 500 - Internal server error
 * @description Creates a new user account with the provided information.
 * Validates that email and student number are unique.
 * Hashes the password before storing.
 * Creates an audit log entry for the user creation.
 * Sets user status to 'activo' if is_active is true, otherwise 'suspenso'.
 *
 * @example
 * // Request body:
 * {
 *   "email": "newuser@example.com",
 *   "password": "securepass123",
 *   "first_name": "Jane Doe",
 *   "account_type": "student",
 *   "student_number": "20240001",
 *   "phonenumber": "+351912345678",
 *   "is_active": true
 * }
 * // Response:
 * { "message": "Utilizador criado com sucesso", "userId": 123 }
 */
router.post('/users', authenticateToken, requireAdminOrLibrarian, [
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').isLength({ min: 6 }),
    body('first_name').trim().notEmpty(),
    body('account_type').isIn(['student', 'teacher', 'professor', 'researcher', 'staff', 'admin']),
    body('student_number').optional().trim(),
    body('employee_number').optional().trim(),
    body('phonenumber').optional().trim(),
    body('course').optional().trim(),
    body('is_active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            email,
            password,
            first_name,
            account_type,
            student_number,
            employee_number,
            phonenumber,
            course,
            is_active = true
        } = req.body;

        // Verificar se o email já existe
        const [existingUsers] = await db.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'Email já está em uso' });
        }

        // Verificar se numero_interno já existe (se fornecido)
        if (student_number) {
            const [existingStudent] = await db.query(
                'SELECT id FROM users WHERE numero_interno = ?',
                [student_number]
            );

            if (existingStudent.length > 0) {
                return res.status(400).json({ error: 'Número de estudante já está em uso' });
            }
        }

        // Hash da senha
        const bcrypt = require('bcrypt');
        const hashedPassword = await bcrypt.hash(password, 10);

        // Criar utilizador
        const estado = is_active ? 'activo' : 'suspenso';
        const role = account_type.toUpperCase();

        const [result] = await db.query(
            `INSERT INTO users
            (email, password_hash, nome, role, numero_interno, phonenumber, estado, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                email,
                hashedPassword,
                first_name,
                role,
                student_number || null,
                phonenumber || null,
                estado
            ]
        );

        // Log de auditoria
        await logAudit(req.user.id, 'CREATE_USER', 'USER', result.insertId, {
            email: email,
            name: first_name,
            role: role,
            student_number: student_number,
            estado: estado
        });

        res.status(201).json({
            message: 'Utilizador criado com sucesso',
            userId: result.insertId
        });

    } catch (error) {
        console.error('Erro ao criar utilizador:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/admin/users/:identifier - Update user information
 *
 * @route PUT /api/admin/users/:identifier
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {string|number} req.params.identifier - User ID or student number (numero_interno)
 * @param {string} [req.body.email] - New email address
 * @param {string} [req.body.nome] - New name
 * @param {string} [req.body.role] - New role (STUDENT, LIBRARIAN, ADMIN)
 * @param {string} [req.body.numero_interno] - New student number
 * @param {string} [req.body.phonenumber] - New phone number
 * @param {string} [req.body.estado] - New status (activo, suspenso)
 * @param {boolean} [req.body.isActive] - Active status (alternative to estado)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - User updated successfully
 * @returns {Object} 400 - Validation errors
 * @returns {Object} 404 - User not found
 * @returns {Object} 500 - Internal server error
 * @description Updates user information by user ID or student number.
 * Accepts numeric ID or alphanumeric student number (numero_interno) as identifier.
 * Only updates fields that are provided in the request body.
 * Creates an audit log entry with details of all changes made.
 * The audit action is 'SUSPEND_USER' if estado is changed, otherwise 'UPDATE_USER'.
 *
 * @example
 * // Request to /api/admin/users/20240001 or /api/admin/users/123
 * {
 *   "email": "updated@example.com",
 *   "nome": "Updated Name",
 *   "phonenumber": "+351912345678",
 *   "estado": "activo"
 * }
 * // Response:
 * { "message": "Utilizador atualizado com sucesso" }
 */
router.put('/users/:identifier', authenticateToken, requireAdminOrLibrarian, [
    body('email').optional().isEmail(),
    body('nome').optional().trim(),
    body('role').optional().isIn(['STUDENT', 'LIBRARIAN', 'ADMIN']),
    body('numero_interno').optional().trim(),
    body('phonenumber').optional(),
    body('estado').optional().isIn(['activo', 'suspenso']),
    body('isActive').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const identifier = req.params.identifier;
        const { email, nome, role, numero_interno, phonenumber, estado, isActive } = req.body;

        // Primeiro, encontrar o usuário pelo numero_interno ou id
        let query = 'SELECT id, email, nome, numero_interno FROM users WHERE ';
        let params = [];

        if (isNaN(identifier)) {
            // É uma string com letras, procurar por numero_interno exato
            query += 'numero_interno = ?';
            params = [identifier];
        } else {
            // É numérico, tentar por numero_interno ou id
            query += '(numero_interno = ? OR id = ?)';
            params = [identifier, parseInt(identifier)];
        }

        // Verificar se o usuário existe
        const [existingUser] = await db.query(query, params);

        if (existingUser.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }

        const userId = existingUser[0].id;
        const previousUser = existingUser[0];

        // Construir query de atualização dinamicamente e preparar log de mudanças
        const updates = [];
        const updateParams = [];
        const changes = {};

        if (email !== undefined && email !== previousUser.email) {
            updates.push('email = ?');
            updateParams.push(email);
            changes.email = { from: previousUser.email, to: email };
        }
        if (nome !== undefined && nome !== previousUser.nome) {
            updates.push('nome = ?');
            updateParams.push(nome);
            changes.nome = { from: previousUser.nome, to: nome };
        }
        if (role !== undefined) {
            updates.push('role = ?');
            updateParams.push(role);
            changes.role = { to: role };
        }
        if (numero_interno !== undefined && numero_interno !== previousUser.numero_interno) {
            updates.push('numero_interno = ?');
            updateParams.push(numero_interno);
            changes.numero_interno = { from: previousUser.numero_interno, to: numero_interno };
        }
        if (phonenumber !== undefined) {
            updates.push('phonenumber = ?');
            updateParams.push(phonenumber);
            changes.phonenumber = { to: phonenumber };
        }
        if (estado !== undefined) {
            updates.push('estado = ?');
            updateParams.push(estado);
            changes.estado = { to: estado };
        }
        if (isActive !== undefined) {
            const newEstado = isActive ? 'activo' : 'suspenso';
            updates.push('estado = ?');
            updateParams.push(newEstado);
            changes.estado = { to: newEstado };
        }

        if (updates.length > 0) {
            updates.push('updated_at = NOW()');
            updateParams.push(userId);
            const updateQuery = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;

            await db.query(updateQuery, updateParams);

            // Log de auditoria - determine action based on what changed
            let action = 'UPDATE_USER';
            if (changes.estado) {
                // Check if estado changed to 'suspenso'
                if (changes.estado.to === 'suspenso') {
                    action = 'SUSPEND_USER';
                } else if (changes.estado.to === 'activo' && changes.estado.from === 'suspenso') {
                    action = 'ACTIVATE_USER';
                }
            }

            await logAudit(req.user.id, action, 'USER', userId, {
                user_email: previousUser.email,
                user_name: previousUser.nome,
                changes: changes
            });
        }

        res.json({ message: 'Utilizador atualizado com sucesso' });
    } catch (error) {
        console.error('❌ Erro ao atualizar utilizador:', error);
        res.status(500).json({ 
            error: 'Erro interno do servidor',
            details: error.message 
        });
    }
});

/**
 * POST /api/admin/users/:identifier/reset-password - Send password reset email to user
 *
 * @route POST /api/admin/users/:identifier/reset-password
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {string|number} req.params.identifier - User ID or student number (numero_interno)
 * @param {string} [req.body.language='pt'] - Language for the email (pt, en, etc.)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Password reset email sent successfully
 * @returns {Object} 404 - User not found
 * @returns {Object} 500 - Internal server error or email sending failed
 * @description Sends a password reset email to a user identified by user ID or student number.
 * Accepts numeric ID or alphanumeric student number (numero_interno) as identifier.
 * Generates a password reset token valid for 15 minutes.
 * Sends the reset email in the specified language.
 * Creates an audit log entry indicating admin-initiated password reset request.
 *
 * @example
 * // Request to /api/admin/users/20240001/reset-password or /api/admin/users/123/reset-password
 * { "language": "pt" }
 * // Response:
 * { "success": true, "message": "Email de recuperação enviado com sucesso" }
 */
router.post('/users/:identifier/reset-password', authenticateToken, requireAdminOrLibrarian, async (req, res) => {
    try {
        const identifier = req.params.identifier;
        const { language = 'pt' } = req.body;

        // Encontrar o usuário pelo numero_interno ou id
        let query = 'SELECT id, email, nome FROM users WHERE ';
        let params = [];

        if (isNaN(identifier)) {
            // É uma string com letras, procurar por numero_interno exato
            query += 'numero_interno = ?';
            params = [identifier];
        } else {
            // É numérico, tentar por numero_interno ou id
            query += '(numero_interno = ? OR id = ?)';
            params = [identifier, parseInt(identifier)];
        }

        // Buscar o usuário
        const [users] = await db.query(query, params);

        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }

        const user = users[0];

        // Gerar token de reset
        const { token, expiresAt } = await PasswordReset.createToken(user.id, 15);

        // Enviar email
        try {
            await emailService.sendPasswordResetEmail(user.email, token, user.nome, language);

            // Log de auditoria
            await logAudit(req.user.id, 'RESET_PASSWORD_REQUEST', 'USER', user.id, {
                user_email: user.email,
                user_name: user.nome,
                requested_by_admin: true
            });

            res.json({
                success: true,
                message: 'Email de recuperação enviado com sucesso'
            });
        } catch (emailError) {
            console.error('Erro ao enviar email:', emailError);
            res.status(500).json({
                error: 'Erro ao enviar email de recuperação',
                details: emailError.message
            });
        }

    } catch (error) {
        console.error('Erro ao processar reset de senha:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/admin/loans - List loans with pagination and filters
 *
 * @route GET /api/admin/loans
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=20] - Number of results per page (1-100)
 * @param {string} [req.query.status] - Filter by loan status (active, overdue, returned)
 * @param {number} [req.query.userId] - Filter by user ID
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Paginated list of loans
 * @returns {Object} 400 - Validation errors
 * @returns {Object} 500 - Internal server error
 * @description Retrieves a paginated list of loans with optional filtering by status and user ID.
 * Maps database status values (activo, atrasado, devolvido) to frontend values (active, overdue, returned).
 * Returns loan information including dates, user details, book information, and renewal information.
 * Results are sorted by loan date in descending order (most recent first).
 *
 * @example
 * // Response format:
 * {
 *   "data": [
 *     {
 *       "id": 1, "loan_date": "2025-11-10", "due_date": "2025-11-25",
 *       "status": "active", "first_name": "John", "email": "user@example.com",
 *       "title": "Book Title", "authors": ["Author Name"], "resource_type": "book"
 *     }
 *   ],
 *   "pagination": { "page": 1, "limit": 20, "total": 75, "totalPages": 4 }
 * }
 */
router.get('/loans', authenticateToken, requireAdminOrLibrarian, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().trim(),
    query('userId').optional().isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const status = req.query.status || '';
        const userId = req.query.userId || '';

        let query = `
            SELECT
                l.id,
                l.data_inicio as loan_date,
                l.data_fim_prevista as due_date,
                l.data_devolucao as return_date,
                0 as renewal_count,
                3 as max_renewals,
                l.estado as status,
                NULL as notes,
                u.nome as first_name,
                '' as last_name,
                u.email,
                u.role as account_type,
                b.titulo as title,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors,
                b.tipo as resource_type,
                u.nome as created_by_name
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN copy c ON l.copy_id = c.id
            JOIN books b ON c.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            WHERE 1=1
        `;

        const params = [];

        if (status) {
            // Map frontend status to database estado
            let dbEstado = status;
            if (status === 'active') dbEstado = 'activo';
            if (status === 'overdue') dbEstado = 'atrasado';
            if (status === 'returned') dbEstado = 'devolvido';

            query += ` AND l.estado = ?`;
            params.push(dbEstado);
        }

        if (userId) {
            query += ` AND l.user_id = ?`;
            params.push(userId);
        }

        query += ` GROUP BY l.id, l.data_inicio, l.data_fim_prevista, l.data_devolucao, l.estado,
                   u.nome, u.email, u.role, b.titulo, b.tipo`;

        // Contar total - use simple count without subquery
        let countQuery = `SELECT COUNT(DISTINCT l.id) as count FROM loan l WHERE 1=1`;
        let countParams = [];

        if (status) {
            let dbEstado = status;
            if (status === 'active') dbEstado = 'activo';
            if (status === 'overdue') dbEstado = 'atrasado';
            if (status === 'returned') dbEstado = 'devolvido';

            countQuery += ` AND l.estado = ?`;
            countParams.push(dbEstado);
        }

        if (userId) {
            countQuery += ` AND l.user_id = ?`;
            countParams.push(userId);
        }

        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0]?.count || 0;

        // Early return se não houver resultados
        if (total === 0) {
            return res.json({
                data: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    totalPages: 0
                }
            });
        }

        // Adicionar ordenação e paginação
        query += ` ORDER BY l.data_inicio DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [result] = await db.query(query, params);

        // Processar dados para o frontend
        const loans = result.map(loan => ({
            ...loan,
            status: loan.status === 'activo' ? 'active' :
                    loan.status === 'atrasado' ? 'overdue' :
                    loan.status === 'devolvido' ? 'returned' : loan.status,
            authors: loan.authors ? loan.authors.split(', ') : []
        }));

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
        console.error('Erro ao listar empréstimos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/admin/loans - Create a new loan
 *
 * @route POST /api/admin/loans
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {number} req.body.user_id - ID of the user receiving the loan
 * @param {number} req.body.resource_id - ID of the book/resource to loan
 * @param {string} [req.body.due_date] - Due date in ISO 8601 format (defaults to 15 days from now)
 * @param {string} [req.body.notes] - Optional notes about the loan
 * @param {Object} res - Express response object
 * @returns {Object} 201 - Loan created successfully with loan ID and due date
 * @returns {Object} 400 - Validation errors or no available copies
 * @returns {Object} 404 - User or book not found
 * @returns {Object} 500 - Internal server error
 * @description Creates a new loan for a user.
 * Validates that the user is active and the book has available stock.
 * Finds or creates an available copy of the book.
 * Creates the loan record with status 'activo'.
 * Marks the copy as inactive (unavailable) and decrements book stock.
 * Updates book availability status to 'emprestado' if stock reaches zero.
 * Creates an audit log entry with loan details.
 * Default loan period is 15 days if due_date is not provided.
 *
 * @example
 * // Request body:
 * {
 *   "user_id": 123,
 *   "resource_id": 456,
 *   "due_date": "2025-12-10",
 *   "notes": "Special handling required"
 * }
 * // Response:
 * {
 *   "message": "Empréstimo criado com sucesso",
 *   "loanId": 789,
 *   "dueDate": "2025-12-10"
 * }
 */
router.post('/loans', authenticateToken, requireAdminOrLibrarian, [
    body('user_id').isInt({ min: 1 }),
    body('resource_id').isInt({ min: 1 }),
    body('due_date').optional().isISO8601(),
    body('notes').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { user_id, resource_id, due_date, notes } = req.body;

        // Verificar se o usuário existe
        const [userResult] = await db.query(
            'SELECT id, nome FROM users WHERE id = ? AND estado = "activo"',
            [user_id]
        );

        if (userResult.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado ou inativo' });
        }

        // Verificar se o livro existe e tem stock
        const [bookResult] = await db.query(
            'SELECT id, titulo, stock FROM books WHERE id = ?',
            [resource_id]
        );

        if (bookResult.length === 0) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        const book = bookResult[0];

        // Verificar stock disponível
        if (book.stock <= 0) {
            return res.status(400).json({ error: 'Não há exemplares disponíveis em stock' });
        }

        // Buscar um exemplar disponível
        let [availableCopy] = await db.query(
            'SELECT id FROM copy WHERE book_id = ? AND ativo = TRUE LIMIT 1',
            [resource_id]
        );

        let copyId;

        // Se não existir exemplar disponível, criar um novo
        if (availableCopy.length === 0) {
            // Verificar se existe algum exemplar para este livro
            const [existingCopies] = await db.query(
                'SELECT COUNT(*) as count FROM copy WHERE book_id = ?',
                [resource_id]
            );

            // Criar um novo exemplar
            const copyNumber = existingCopies[0].count + 1;
            const codigoExemplar = `${resource_id}-${copyNumber}`;

            const [newCopy] = await db.query(
                `INSERT INTO copy (book_id, codigo_exemplar, localizacao_fisica, estado, ativo)
                 VALUES (?, ?, 'Biblioteca Principal', 'bom', TRUE)`,
                [resource_id, codigoExemplar]
            );
            copyId = newCopy.insertId;
        } else {
            copyId = availableCopy[0].id;
        }

        // Calcular data de devolução (15 dias padrão se não fornecida)
        let dueDateValue = due_date;
        if (!dueDateValue) {
            const defaultDueDate = new Date();
            defaultDueDate.setDate(defaultDueDate.getDate() + 15);
            dueDateValue = defaultDueDate.toISOString().split('T')[0];
        }

        // Criar empréstimo
        const [loanResult] = await db.query(
            `INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado)
             VALUES (?, ?, NOW(), ?, 'activo')`,
            [user_id, copyId, dueDateValue]
        );

        // Marcar exemplar como indisponível
        await db.query(
            'UPDATE copy SET ativo = FALSE WHERE id = ?',
            [copyId]
        );

        // Decrementar stock e atualizar status do livro
        await db.query(
            'UPDATE books SET stock = stock - 1, disponibilidade_status = IF(stock - 1 = 0, "emprestado", "disponivel") WHERE id = ?',
            [resource_id]
        );

        // Eliminar reserva para este utilizador se existir
        await db.query(
            'DELETE FROM reservation WHERE user_id = ? AND book_id = ? AND estado = "pendente"',
            [user_id, resource_id]
        );

        // Log de auditoria
        await logAudit(req.user.id, 'CREATE_LOAN', 'LOAN', loanResult.insertId, {
            user_id: user_id,
            user_name: userResult[0].nome,
            book_id: resource_id,
            book_title: book.titulo,
            copy_id: copyId,
            due_date: dueDateValue,
            notes: notes
        });

        res.status(201).json({
            message: 'Empréstimo criado com sucesso',
            loanId: loanResult.insertId,
            dueDate: dueDateValue
        });

    } catch (error) {
        console.error('Erro ao criar empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor', details: error.message });
    }
});

/**
 * POST /api/admin/loans/:id/return - Process loan return
 *
 * @route POST /api/admin/loans/:id/return
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Loan ID to return
 * @param {string} [req.body.notes] - Optional notes about the return
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Loan returned successfully
 * @returns {Object} 400 - Validation errors or loan already returned
 * @returns {Object} 404 - Loan not found
 * @returns {Object} 500 - Internal server error
 * @description Processes the return of a loaned book.
 * Validates that the loan exists and hasn't already been returned.
 * Updates the loan status to 'devolvido' and sets the return date.
 * Marks the copy as active (available) again.
 * Increments book stock and updates availability status to 'disponivel'.
 * Creates an audit log entry with return details.
 *
 * @example
 * // Request to /api/admin/loans/789/return
 * { "notes": "Book returned in good condition" }
 * // Response:
 * { "message": "Empréstimo devolvido com sucesso" }
 */
router.post('/loans/:id/return', authenticateToken, requireAdminOrLibrarian, [
    param('id').isInt(),
    body('notes').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const loanId = req.params.id;

        // Use centralized loan return logic
        const returnResult = await Loan.returnLoan(loanId);

        if (!returnResult.success) {
            return res.status(404).json({ error: returnResult.error });
        }

        // Log audit
        await logAudit(req.user.id, 'RETURN_LOAN', 'LOAN', loanId, {
            return_date: new Date().toISOString(),
            reservationUpdated: returnResult.reservationUpdated
        });

        res.json({
            message: 'Empréstimo devolvido com sucesso',
            reservationUpdated: returnResult.reservationUpdated
        });
    } catch (error) {
        console.error('Erro ao devolver empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/admin/audit-logs - Retrieve audit logs with filtering and pagination
 *
 * @route GET /api/admin/audit-logs
 * @access Admin, Librarian
 * @param {Object} req - Express request object
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=50] - Number of results per page
 * @param {string} [req.query.action] - Filter by action type (partial match with LIKE)
 * @param {number} [req.query.userId] - Filter by user ID who performed the action
 * @param {string} [req.query.targetType] - Filter by target type (USER, LOAN, BOOK, etc.)
 * @param {string} [req.query.startDate] - Filter logs from this date onwards (ISO 8601 format)
 * @param {string} [req.query.endDate] - Filter logs up to this date (ISO 8601 format)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Paginated list of audit logs
 * @returns {Object} 500 - Internal server error
 * @description Retrieves audit logs with optional filtering by action, user, target type, and date range.
 * Returns log entries with user information (name and email) joined from the users table.
 * Parses JSON metadata for each log entry.
 * Results are sorted by creation date in descending order (most recent first).
 * Supports pagination with configurable page size.
 *
 * @example
 * // Response format:
 * {
 *   "data": [
 *     {
 *       "id": 1, "user_id": 5, "user_name": "Admin User", "user_email": "admin@example.com",
 *       "action": "CREATE_LOAN", "target_type": "LOAN", "target_id": 123,
 *       "meta": { "book_title": "Some Book", "user_name": "John Doe" },
 *       "created_at": "2025-11-25T10:30:00.000Z"
 *     }
 *   ],
 *   "pagination": { "page": 1, "limit": 50, "total": 250, "totalPages": 5 }
 * }
 */
router.get('/audit-logs', authenticateToken, requireAdminOrLibrarian, async (req, res) => {
    try {
        const { page = 1, limit = 50, action, userId, targetType, startDate, endDate } = req.query;
        const offset = (page - 1) * limit;

        // Construir query base
        let whereConditions = [];
        let queryParams = [];

        if (action) {
            whereConditions.push('action LIKE ?');
            queryParams.push(`%${action}%`);
        }

        if (userId) {
            whereConditions.push('user_id = ?');
            queryParams.push(userId);
        }

        if (targetType) {
            whereConditions.push('target_type = ?');
            queryParams.push(targetType);
        }

        if (startDate) {
            whereConditions.push('created_at >= ?');
            queryParams.push(startDate);
        }

        if (endDate) {
            whereConditions.push('created_at <= ?');
            queryParams.push(endDate);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Buscar logs com informações do utilizador
        const [logs] = await db.query(`
            SELECT
                al.id,
                al.user_id,
                u.nome as user_name,
                u.email as user_email,
                al.action,
                al.target_type,
                al.target_id,
                al.meta,
                al.created_at
            FROM audit_log al
            LEFT JOIN users u ON al.user_id = u.id
            ${whereClause}
            ORDER BY al.created_at DESC
            LIMIT ? OFFSET ?
        `, [...queryParams, parseInt(limit), parseInt(offset)]);

        // Contar total de logs para paginação
        const [countResult] = await db.query(`
            SELECT COUNT(*) as total
            FROM audit_log al
            ${whereClause}
        `, queryParams);

        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        // Processar meta (JSON) para cada log
        const processedLogs = logs.map(log => {
            let parsedMeta = null;
            if (log.meta) {
                try {
                    parsedMeta = JSON.parse(log.meta);
                } catch (e) {
                    parsedMeta = log.meta;
                }
            }

            return {
                ...log,
                meta: parsedMeta
            };
        });

        res.json({
            data: processedLogs,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages
            }
        });
    } catch (error) {
        console.error('Erro ao buscar audit logs:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Lists books that have pending reservations with reservation count
 * @route GET /admin/books-with-reservations
 * @query {number} page - Page number (default 1)
 * @query {number} limit - Items per page (default 50, max 100)
 * @returns {200} Array of books with pending reservation counts
 */
router.get('/books-with-reservations', authenticateToken, requireAdminOrLibrarian, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const offset = (page - 1) * limit;

        const [books] = await db.query(`
            SELECT
                b.id,
                b.titulo,
                b.codigo,
                b.stock,
                COUNT(r.id) as pending_reservations
            FROM books b
            LEFT JOIN reservation r ON b.id = r.book_id AND r.estado = 'pendente'
            GROUP BY b.id, b.titulo, b.codigo, b.stock
            HAVING COUNT(r.id) > 0
            LIMIT ? OFFSET ?
        `, [limit, offset]);

        const [countResult] = await db.query(`
            SELECT COUNT(DISTINCT b.id) as count
            FROM books b
            INNER JOIN reservation r ON b.id = r.book_id AND r.estado = 'pendente'
        `);

        res.json({
            data: books,
            pagination: {
                page,
                limit,
                total: countResult[0].count,
                totalPages: Math.ceil(countResult[0].count / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao listar livros com reservas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Lists all reservations with pagination and filters
 * @route GET /admin/reservations
 * @query {number} page - Page number (default 1)
 * @query {number} limit - Items per page (default 50, max 100)
 * @query {string} status - Filter by status (pendente, disponivel, cancelada, expirada)
 * @query {number} bookId - Filter by book ID
 * @returns {200} Array of reservations with pagination info
 */
router.get('/reservations', authenticateToken, requireAdminOrLibrarian, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().trim(),
    query('bookId').optional().isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const offset = (page - 1) * limit;
        const status = req.query.status || 'pendente';
        const bookId = req.query.bookId ? parseInt(req.query.bookId) : null;

        const filters = { estado: status, bookId, limit, offset };
        const reservations = await Reservation.getAllReservations(filters);

        // Count total
        let countQuery = `SELECT COUNT(*) as count FROM reservation WHERE 1=1`;
        const countParams = [];
        if (status) {
            countQuery += ` AND estado = ?`;
            countParams.push(status);
        }
        if (bookId) {
            countQuery += ` AND book_id = ?`;
            countParams.push(bookId);
        }

        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0]?.count || 0;

        // Early return se não houver resultados
        if (total === 0) {
            return res.json({
                data: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    totalPages: 0
                }
            });
        }

        res.json({
            data: reservations,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao listar reservas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Gets the reservation queue for a specific book
 * @route GET /admin/reservations/queue/:bookId
 * @param {number} bookId - Book ID
 * @returns {200} Queue array with user details and positions
 */
router.get('/reservations/queue/:bookId', authenticateToken, requireAdminOrLibrarian, [
    param('bookId').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const bookId = parseInt(req.params.bookId);
        const queue = await Reservation.getQueueByBook(bookId);

        // Get book info
        const [bookInfo] = await db.query(
            `SELECT titulo, stock, disponibilidade_status FROM books WHERE id = ?`,
            [bookId]
        );

        res.json({
            book: bookInfo[0] || null,
            queue: queue,
            totalInQueue: queue.length
        });
    } catch (error) {
        console.error('Erro ao buscar fila:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Reorders the reservation queue for a specific book
 * Allows librarians to manually change the order of pending reservations
 * @route PUT /admin/reservations/reorder
 * @param {number} req.body.bookId - Book ID
 * @param {Array} req.body.newOrder - Array of {reservationId, newPosition}
 * @returns {200} Success message
 */
router.put('/reservations/reorder', authenticateToken, requireAdminOrLibrarian, [
    body('bookId').isInt(),
    body('newOrder').isArray()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { bookId, newOrder } = req.body;

        await Reservation.reorderQueue(bookId, newOrder);

        // Log audit trail
        await logAudit(req.user.id, 'REORDER_RESERVATION_QUEUE', 'RESERVATION', bookId, {
            book_id: bookId,
            new_order: newOrder
        });

        res.json({ message: 'Fila reordenada com sucesso' });
    } catch (error) {
        console.error('Erro ao reordenar:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
