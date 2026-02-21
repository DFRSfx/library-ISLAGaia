const express = require('express');
const { query, param, body, validationResult } = require('express-validator');
const db = require('../../config/database');
const Reservation = require('../../models/Reservation');
const { logAudit } = require('../../utils/auditLog');
const { RESERVATION_STATUS } = require('../../constants/status');

const router = express.Router();

/**
 * GET /api/admin/books-with-reservations - Lists books that have pending reservations
 *
 * @route GET /api/admin/books-with-reservations
 * @access Admin, Librarian
 */
router.get('/books-with-reservations', [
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
                (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1
                 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))
                ) as stock,
                COUNT(r.id) as pending_reservations
            FROM books b
            LEFT JOIN reservation r ON b.id = r.book_id AND r.estado = '${RESERVATION_STATUS.PENDING}'
            GROUP BY b.id, b.titulo, b.codigo
            HAVING COUNT(r.id) > 0
            LIMIT ? OFFSET ?
        `, [limit, offset]);

        const [countResult] = await db.query(`
            SELECT COUNT(DISTINCT b.id) as count
            FROM books b
            INNER JOIN reservation r ON b.id = r.book_id AND r.estado = '${RESERVATION_STATUS.PENDING}'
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
 * GET /api/admin/reservations - Lists all reservations with pagination and filters
 *
 * @route GET /api/admin/reservations
 * @access Admin, Librarian
 */
router.get('/reservations', [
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
        const status = req.query.status || RESERVATION_STATUS.PENDING;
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
 * GET /api/admin/reservations/queue/:bookId - Gets the reservation queue for a specific book
 *
 * @route GET /api/admin/reservations/queue/:bookId
 * @access Admin, Librarian
 */
router.get('/reservations/queue/:bookId', [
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
            `SELECT titulo, disponibilidade_status,
                (SELECT COUNT(*) FROM copy c
                 WHERE c.book_id = b.id AND c.ativo = 1
                 AND c.id NOT IN (SELECT l.copy_id FROM loan l WHERE l.estado IN ('activo','atrasado'))
                ) AS stock
             FROM books b WHERE b.id = ?`,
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
 * PUT /api/admin/reservations/reorder - Reorders the reservation queue for a specific book
 *
 * @route PUT /api/admin/reservations/reorder
 * @access Admin, Librarian
 */
router.put('/reservations/reorder', [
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
