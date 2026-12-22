const express = require('express');
const { query, validationResult } = require('express-validator');
const db = require('../../config/database');
const {
    USER_STATUS,
    LOAN_STATUS,
    RESERVATION_STATUS
} = require('../../constants/status');

const router = express.Router();

// Helper function to calculate reservation warning level
function calculateReservationWarningLevel(pendingReservations, stock) {
    if (pendingReservations > stock * 2) return 'high';
    if (pendingReservations > stock) return 'medium';
    return 'low';
}

/**
 * GET /api/admin/dashboard - Retrieve general dashboard statistics
 *
 * @route GET /api/admin/dashboard
 * @access Admin, Librarian
 */
router.get('/dashboard', async (req, res) => {
    try {
        // Contar utilizadores por tipo
        const [userStatsRows] = await db.query(`
            SELECT role, COUNT(*) as count
            FROM users
            WHERE estado = '${USER_STATUS.ACTIVE}'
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
                SUM(CASE WHEN estado = '${LOAN_STATUS.ACTIVE}' THEN 1 ELSE 0 END) as active_loans,
                SUM(CASE WHEN estado = '${LOAN_STATUS.OVERDUE}' THEN 1 ELSE 0 END) as overdue_loans,
                SUM(CASE WHEN estado IN ('${LOAN_STATUS.ACTIVE}', '${LOAN_STATUS.OVERDUE}') THEN 1 ELSE 0 END) as total_active
            FROM loan
        `);

        const activeLoans = loanStatsRows.length > 0 ? parseInt(loanStatsRows[0].total_active) || 0 : 0;
        const overdueLoans = loanStatsRows.length > 0 ? parseInt(loanStatsRows[0].overdue_loans) || 0 : 0;

        // Reservas ativas
        const [reservationStatsRows] = await db.query(`
            SELECT COUNT(*) as count
            FROM reservation
            WHERE estado = '${RESERVATION_STATUS.PENDING}'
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
 */
router.get('/statistics/top-requested-books', [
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
                (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1
                 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))
                ) as stock,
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
                WHERE estado = '${RESERVATION_STATUS.PENDING}'
                GROUP BY book_id
            ) pr ON b.id = pr.book_id
            GROUP BY b.id, b.codigo, b.titulo, b.tipo, b.disponibilidade_status,
                     b.imagens, reservation_count, loan_count, pending_reservations
            HAVING (COALESCE(reservation_count, 0) + COALESCE(loan_count, 0)) > 0
            ORDER BY (COALESCE(reservation_count, 0) + COALESCE(loan_count, 0)) DESC, COALESCE(pending_reservations, 0) DESC
            LIMIT ?
        `, [limit]);

        // Get books with high demand and low stock (warnings)
        const [highDemandLowStockRows] = await db.query(`
            SELECT
                b.id,
                b.codigo,
                b.titulo,
                b.tipo,
                (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1
                 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))
                ) as stock,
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
                WHERE estado = '${RESERVATION_STATUS.PENDING}'
                GROUP BY book_id
            ) pr ON b.id = pr.book_id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as out_of_stock_count
                FROM reservation
                WHERE estado IN ('${RESERVATION_STATUS.PENDING}', 'disponivel')
                  AND DATE(data_reserva) > DATE_SUB(CURDATE(), INTERVAL 90 DAY)
                GROUP BY book_id
            ) oos ON b.id = oos.book_id
            GROUP BY b.id, b.codigo, b.titulo, b.tipo, b.disponibilidade_status,
                     b.imagens, pending_reservations, out_of_stock_count
            HAVING (COALESCE(pr.pending_reservations, 0) > (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado')))
                    OR ((SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))) = 0 AND COALESCE(out_of_stock_count, 0) > 3))
            ORDER BY COALESCE(pr.pending_reservations, 0) DESC, COALESCE(out_of_stock_count, 0) DESC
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

module.exports = router;
