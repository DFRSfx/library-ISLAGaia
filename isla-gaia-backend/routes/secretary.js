const express = require('express');
const { query, param, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const db = require('../config/database');
const router = express.Router();

/**
 * Middleware to verify if user has staff access (admin or librarian role)
 * Secretary staff can have ADMIN or LIBRARIAN role with specific permissions
 * @param {Object} req - Express request object
 * @param {Object} req.user - Authenticated user object
 * @param {string} req.user.role - User role (ADMIN, LIBRARIAN, or STUDENT)
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void}
 */
const requireStaffAccess = (req, res, next) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'LIBRARIAN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas pessoal administrativo.' });
    }
    next();
};

/**
 * Lists all users with overdue loans
 * Returns detailed information about users who have loans past their due date
 * Supports pagination, sorting, and includes loan details for each user
 * @route GET /secretary/overdue-users
 * @middleware authenticateToken - Verifies JWT token
 * @middleware requireStaffAccess - Ensures user has ADMIN or LIBRARIAN role
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=50] - Number of items per page (max 100)
 * @param {string} [req.query.sort=days_overdue] - Sort field: 'name', 'days_overdue', or 'total_overdue'
 * @returns {200} Paginated list of users with overdue loans and summary statistics
 * @returns {400} Validation error
 * @returns {403} Access denied - staff access required
 * @returns {500} Internal server error
 */
router.get('/overdue-users', authenticateToken, requireStaffAccess, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('sort').optional().isIn(['name', 'days_overdue', 'total_overdue'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const offset = (page - 1) * limit;
        const sort = req.query.sort || 'days_overdue';

        // Query para buscar utilizadores com empréstimos atrasados
        let query = `
            SELECT
                u.id as user_id,
                u.nome as user_name,
                u.email as user_email,
                u.numero_interno,
                u.role,
                u.phonenumber,
                COUNT(DISTINCT l.id) as total_overdue_loans,
                MAX(DATEDIFF(CURDATE(), l.data_fim_prevista)) as max_days_overdue,
                MIN(DATEDIFF(CURDATE(), l.data_fim_prevista)) as min_days_overdue,
                GROUP_CONCAT(
                    DISTINCT CONCAT(
                        '{"loan_id":', l.id,
                        ',"book_title":"', REPLACE(b.titulo, '"', '\\\\"'),
                        '","isbn":"', COALESCE(b.isbn, ''),
                        '","due_date":"', DATE_FORMAT(l.data_fim_prevista, '%Y-%m-%d'),
                        '","days_overdue":', DATEDIFF(CURDATE(), l.data_fim_prevista),
                        ',"loan_date":"', DATE_FORMAT(l.data_inicio, '%Y-%m-%d'),
                        '"}'
                    )
                    SEPARATOR ','
                ) as overdue_loans_json
            FROM users u
            INNER JOIN loan l ON u.id = l.user_id
            INNER JOIN copy c ON l.copy_id = c.id
            INNER JOIN books b ON c.book_id = b.id
            WHERE l.estado IN ('activo', 'atrasado')
                AND l.data_fim_prevista < CURDATE()
            GROUP BY u.id, u.nome, u.email, u.numero_interno, u.role, u.phonenumber
        `;

        // Ordenação
        if (sort === 'name') {
            query += ' ORDER BY u.nome ASC';
        } else if (sort === 'days_overdue') {
            query += ' ORDER BY max_days_overdue DESC';
        } else if (sort === 'total_overdue') {
            query += ' ORDER BY total_overdue_loans DESC';
        }

        // Contar total antes de adicionar paginação
        const countQuery = `SELECT COUNT(*) as count FROM (${query}) as count_query`;
        const [countResult] = await db.query(countQuery);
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

        // Adicionar paginação
        query += ` LIMIT ? OFFSET ?`;
        const [result] = await db.query(query, [limit, offset]);

        // Processar resultados para parsear o JSON dos empréstimos
        const processedResults = result.map(user => {
            let overdueLoans = [];
            if (user.overdue_loans_json) {
                try {
                    overdueLoans = JSON.parse(`[${user.overdue_loans_json}]`);
                } catch (e) {
                    console.error('Erro ao parsear JSON de empréstimos:', e);
                    overdueLoans = [];
                }
            }

            return {
                user_id: user.user_id,
                user_name: user.user_name,
                user_email: user.user_email,
                numero_interno: user.numero_interno,
                role: user.role,
                phonenumber: user.phonenumber,
                total_overdue_loans: user.total_overdue_loans,
                max_days_overdue: user.max_days_overdue,
                min_days_overdue: user.min_days_overdue,
                overdue_loans: overdueLoans
            };
        });

        res.json({
            data: processedResults,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            },
            summary: {
                total_users_with_overdue: total,
                total_overdue_loans: processedResults.reduce((sum, user) => sum + user.total_overdue_loans, 0)
            }
        });
    } catch (error) {
        console.error('Erro ao buscar utilizadores com empréstimos atrasados:', error);
        res.status(500).json({ error: 'Erro interno do servidor', details: error.message });
    }
});

/**
 * Retrieves detailed information about overdue loans for a specific user
 * Returns user information, all overdue loans with book details, and pending fines
 * @route GET /secretary/overdue-users/:userId
 * @middleware authenticateToken - Verifies JWT token
 * @middleware requireStaffAccess - Ensures user has ADMIN or LIBRARIAN role
 * @param {number} req.params.userId - The ID of the user to retrieve overdue loan details for
 * @returns {200} User details with overdue loans, pending fines, and summary
 * @returns {400} Validation error
 * @returns {403} Access denied - staff access required
 * @returns {404} User not found
 * @returns {500} Internal server error
 */
router.get('/overdue-users/:userId', authenticateToken, requireStaffAccess, [
    param('userId').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.userId;

        // Buscar informações do utilizador
        const [userResult] = await db.query(
            'SELECT id, nome, email, numero_interno, role, phonenumber, estado FROM users WHERE id = ?',
            [userId]
        );

        if (userResult.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }

        const user = userResult[0];

        // Buscar empréstimos atrasados do utilizador
        const [overdueLoans] = await db.query(`
            SELECT
                l.id as loan_id,
                l.data_inicio as loan_date,
                l.data_fim_prevista as due_date,
                DATEDIFF(CURDATE(), l.data_fim_prevista) as days_overdue,
                l.estado as status,
                b.id as book_id,
                b.titulo as book_title,
                b.isbn,
                b.tipo as resource_type,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors,
                c.codigo_exemplar as copy_code
            FROM loan l
            JOIN copy c ON l.copy_id = c.id
            JOIN books b ON c.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            WHERE l.user_id = ?
                AND l.estado IN ('activo', 'atrasado')
                AND l.data_fim_prevista < CURDATE()
            GROUP BY l.id, l.data_inicio, l.data_fim_prevista, l.estado,
                     b.id, b.titulo, b.isbn, b.tipo, c.codigo_exemplar
            ORDER BY l.data_fim_prevista ASC
        `, [userId]);

        // Buscar multas pendentes (se houver)
        const [fines] = await db.query(`
            SELECT
                f.id,
                f.valor as amount,
                f.motivo as reason,
                f.estado as status,
                f.data_multa as fine_date
            FROM fine f
            WHERE f.user_id = ? AND f.estado = 'pendente'
        `, [userId]);

        res.json({
            user: {
                id: user.id,
                nome: user.nome,
                email: user.email,
                numero_interno: user.numero_interno,
                role: user.role,
                phonenumber: user.phonenumber,
                estado: user.estado
            },
            overdue_loans: overdueLoans,
            pending_fines: fines,
            summary: {
                total_overdue: overdueLoans.length,
                total_pending_fines: fines.reduce((sum, fine) => sum + parseFloat(fine.amount), 0),
                max_days_overdue: overdueLoans.length > 0 ? Math.max(...overdueLoans.map(loan => loan.days_overdue)) : 0
            }
        });
    } catch (error) {
        console.error('Erro ao buscar detalhes de empréstimos atrasados:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Exports a list of all users with overdue loans
 * Provides a simplified format suitable for printing or Excel export
 * Returns all users without pagination, sorted by days overdue (descending)
 * @route GET /secretary/overdue-users/export/list
 * @middleware authenticateToken - Verifies JWT token
 * @middleware requireStaffAccess - Ensures user has ADMIN or LIBRARIAN role
 * @returns {200} Complete list of users with overdue loans and export metadata
 * @returns {403} Access denied - staff access required
 * @returns {500} Internal server error
 */
router.get('/overdue-users/export/list', authenticateToken, requireStaffAccess, async (req, res) => {
    try {
        const [result] = await db.query(`
            SELECT
                u.id,
                u.nome,
                u.email,
                u.numero_interno,
                u.role,
                u.phonenumber,
                COUNT(DISTINCT l.id) as total_overdue_loans,
                MAX(DATEDIFF(CURDATE(), l.data_fim_prevista)) as max_days_overdue,
                GROUP_CONCAT(
                    DISTINCT CONCAT(b.titulo, ' (', DATE_FORMAT(l.data_fim_prevista, '%d/%m/%Y'), ')')
                    SEPARATOR '; '
                ) as books_overdue
            FROM users u
            INNER JOIN loan l ON u.id = l.user_id
            INNER JOIN copy c ON l.copy_id = c.id
            INNER JOIN books b ON c.book_id = b.id
            WHERE l.estado IN ('activo', 'atrasado')
                AND l.data_fim_prevista < CURDATE()
            GROUP BY u.id, u.nome, u.email, u.numero_interno, u.role, u.phonenumber
            ORDER BY max_days_overdue DESC
        `);

        res.json({
            export_date: new Date().toISOString(),
            total_users: result.length,
            users: result
        });
    } catch (error) {
        console.error('Erro ao exportar lista de atrasados:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
