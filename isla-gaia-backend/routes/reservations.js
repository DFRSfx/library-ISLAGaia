const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();

// Reservations routes for ISLA Gaia Library System

// Get user's reservations
router.get('/my-reservations', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, async (req, res) => {
    try {
        const [reservations] = await req.db.execute(
            `SELECT r.id, r.book_id, r.data_reserva, r.data_expiracao, r.estado, 
             r.position_in_queue, r.notified_at,
             b.titulo, b.tipo, b.isbn, b.ano, b.disponibilidade_status,
             GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
             DATEDIFF(r.data_expiracao, CURDATE()) as days_until_expiry
             FROM reservation r
             JOIN books b ON r.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE r.user_id = ? AND r.estado IN ('pendente', 'disponivel')
             GROUP BY r.id
             ORDER BY r.data_reserva DESC`,
            [req.user.id]
        );

        res.json(reservations);
    } catch (error) {
        console.error('User reservations fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create new reservation
router.post('/', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, [
    body('bookId').isInt()
], async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await connection.beginTransaction();

        const { bookId } = req.body;
        const userId = req.user.id;

        // Check if book exists
        const [books] = await connection.execute(
            'SELECT id, titulo, disponibilidade_status, digital_only FROM books WHERE id = ?',
            [bookId]
        );

        if (books.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Book not found' });
        }

        const book = books[0];

        // Check if book is available (no reservation needed)
        if (book.disponibilidade_status === 'disponivel') {
            await connection.rollback();
            return res.status(400).json({ error: 'Book is available - no reservation needed' });
        }

        // Check if user already has a reservation for this book
        const [existingReservations] = await connection.execute(
            'SELECT id FROM reservation WHERE user_id = ? AND book_id = ? AND estado = "pendente"',
            [userId, bookId]
        );

        if (existingReservations.length > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'User already has a reservation for this book' });
        }

        // Check if user currently has this book on loan
        const [currentLoans] = await connection.execute(
            'SELECT id FROM loan WHERE user_id = ? AND book_id = ? AND estado IN ("activo", "atrasado", "renovado")',
            [userId, bookId]
        );

        if (currentLoans.length > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'User currently has this book on loan' });
        }

        // Check user's reservation limit (e.g., max 5 active reservations)
        const maxReservations = 5;
        const [userReservations] = await connection.execute(
            'SELECT COUNT(*) as count FROM reservation WHERE user_id = ? AND estado = "pendente"',
            [userId]
        );

        if (userReservations[0].count >= maxReservations) {
            await connection.rollback();
            return res.status(400).json({ error: 'Maximum reservation limit reached' });
        }

        // Check if user has unpaid fines
        const [unpaidFines] = await connection.execute(
            'SELECT COUNT(*) as count FROM fine WHERE user_id = ? AND pago = FALSE',
            [userId]
        );

        if (unpaidFines[0].count > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'Cannot make reservation - user has unpaid fines' });
        }

        // Calculate expiration date (7 days from now)
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + 7);

        // Get current queue position
        const [queuePosition] = await connection.execute(
            'SELECT COALESCE(MAX(position_in_queue), 0) + 1 as position FROM reservation WHERE book_id = ? AND estado = "pendente"',
            [bookId]
        );

        const position = queuePosition[0].position;

        // Create reservation
        const [reservationResult] = await connection.execute(
            `INSERT INTO reservation (user_id, book_id, data_expiracao, position_in_queue)
             VALUES (?, ?, ?, ?)`,
            [userId, bookId, expirationDate, position]
        );

        const reservationId = reservationResult.insertId;

        await connection.commit();

        // Log action
        await req.logAction(userId, 'CREATE_RESERVATION', 'reservation', reservationId, null, 
            { bookId, position, expirationDate }, req);

        res.status(201).json({
            message: 'Reservation created successfully',
            reservationId: reservationId,
            position: position,
            expirationDate: expirationDate
        });

    } catch (error) {
        await connection.rollback();
        console.error('Reservation creation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

// Cancel reservation
router.put('/:id/cancel', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, [
    param('id').isInt()
], async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await connection.beginTransaction();

        const reservationId = req.params.id;

        // Get reservation details
        const [reservations] = await connection.execute(
            `SELECT r.*, b.titulo FROM reservation r
             JOIN books b ON r.book_id = b.id
             WHERE r.id = ? AND r.user_id = ? AND r.estado = 'pendente'`,
            [reservationId, req.user.id]
        );

        if (reservations.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Reservation not found or cannot be cancelled' });
        }

        const reservation = reservations[0];

        // Cancel reservation
        await connection.execute(
            'UPDATE reservation SET estado = "cancelada", updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [reservationId]
        );

        // Update queue positions for remaining reservations
        await connection.execute(
            `UPDATE reservation SET position_in_queue = position_in_queue - 1
             WHERE book_id = ? AND estado = 'pendente' AND position_in_queue > ?`,
            [reservation.book_id, reservation.position_in_queue]
        );

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'CANCEL_RESERVATION', 'reservation', reservationId, 
            reservation, { cancelledAt: new Date() }, req);

        res.json({
            message: 'Reservation cancelled successfully'
        });

    } catch (error) {
        await connection.rollback();
        console.error('Reservation cancellation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

// Get reservation details
router.get('/:id', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const [reservations] = await req.db.execute(
            `SELECT r.*, b.titulo, b.tipo, b.isbn, b.ano, b.disponibilidade_status,
             u.nome as user_name, u.email as user_email,
             GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
             DATEDIFF(r.data_expiracao, CURDATE()) as days_until_expiry
             FROM reservation r
             JOIN books b ON r.book_id = b.id
             JOIN users u ON r.user_id = u.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE r.id = ? AND (r.user_id = ? OR ? IN ('ADMIN', 'LIBRARIAN'))
             GROUP BY r.id`,
            [req.params.id, req.user.id, req.user.role]
        );

        if (reservations.length === 0) {
            return res.status(404).json({ error: 'Reservation not found' });
        }

        res.json(reservations[0]);
    } catch (error) {
        console.error('Reservation fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all reservations (librarian only)
router.get('/', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['pendente', 'disponivel', 'cancelada', 'expirada', 'atendida']),
    query('bookId').optional().isInt(),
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

        let whereConditions = [];
        let queryParams = [];

        if (req.query.status) {
            whereConditions.push('r.estado = ?');
            queryParams.push(req.query.status);
        }

        if (req.query.bookId) {
            whereConditions.push('r.book_id = ?');
            queryParams.push(req.query.bookId);
        }

        if (req.query.userId) {
            whereConditions.push('r.user_id = ?');
            queryParams.push(req.query.userId);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get total count
        const countQuery = `SELECT COUNT(*) as total FROM reservation r ${whereClause}`;
        const [countResult] = await req.db.execute(countQuery, queryParams);
        const total = countResult[0].total;

        // Get reservations
        const reservationsQuery = `
            SELECT r.id, r.user_id, r.book_id, r.data_reserva, r.data_expiracao, 
                   r.estado, r.position_in_queue, r.notified_at,
                   u.nome as user_name, u.email as user_email, u.role as user_role,
                   b.titulo, b.tipo, b.isbn, b.disponibilidade_status,
                   GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                   DATEDIFF(r.data_expiracao, CURDATE()) as days_until_expiry
            FROM reservation r
            JOIN users u ON r.user_id = u.id
            JOIN books b ON r.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            ${whereClause}
            GROUP BY r.id
            ORDER BY r.data_reserva DESC
            LIMIT ? OFFSET ?
        `;

        const [reservations] = await req.db.execute(reservationsQuery, [...queryParams, limit, offset]);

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
        console.error('Reservations fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Fulfill reservation (convert to loan) - librarian only
router.put('/:id/fulfill', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    param('id').isInt(),
    body('copyId').optional().isInt()
], async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await connection.beginTransaction();

        const reservationId = req.params.id;
        const { copyId } = req.body;

        // Get reservation details
        const [reservations] = await connection.execute(
            `SELECT r.*, u.loan_period_days, u.max_loans, b.titulo, b.digital_only
             FROM reservation r
             JOIN users u ON r.user_id = u.id
             JOIN books b ON r.book_id = b.id
             WHERE r.id = ? AND r.estado = 'pendente'`,
            [reservationId]
        );

        if (reservations.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Reservation not found or not pending' });
        }

        const reservation = reservations[0];

        // Check if user can still receive loans
        const [currentLoans] = await connection.execute(
            'SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado IN ("activo", "atrasado", "renovado")',
            [reservation.user_id]
        );

        if (currentLoans[0].count >= reservation.max_loans) {
            await connection.rollback();
            return res.status(400).json({ error: 'User has reached maximum loan limit' });
        }

        // Check if user has unpaid fines
        const [unpaidFines] = await connection.execute(
            'SELECT COUNT(*) as count FROM fine WHERE user_id = ? AND pago = FALSE',
            [reservation.user_id]
        );

        if (unpaidFines[0].count > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'User has unpaid fines' });
        }

        // For physical books, validate copy
        if (!reservation.digital_only) {
            if (!copyId) {
                await connection.rollback();
                return res.status(400).json({ error: 'Copy ID required for physical books' });
            }

            const [copies] = await connection.execute(
                'SELECT id, estado, ativo FROM copy WHERE id = ? AND book_id = ? AND ativo = TRUE',
                [copyId, reservation.book_id]
            );

            if (copies.length === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'Copy not found or inactive' });
            }

            const copy = copies[0];

            if (copy.estado !== 'bom') {
                await connection.rollback();
                return res.status(400).json({ error: 'Copy is not in good condition' });
            }

            // Check if copy is already on loan
            const [existingLoans] = await connection.execute(
                'SELECT id FROM loan WHERE copy_id = ? AND estado IN ("activo", "atrasado", "renovado")',
                [copyId]
            );

            if (existingLoans.length > 0) {
                await connection.rollback();
                return res.status(400).json({ error: 'Copy is already on loan' });
            }
        }

        // Calculate due date
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + reservation.loan_period_days);

        // Create loan
        const [loanResult] = await connection.execute(
            `INSERT INTO loan (user_id, book_id, copy_id, data_fim_prevista, max_renewals)
             VALUES (?, ?, ?, ?, ?)`,
            [reservation.user_id, reservation.book_id, copyId || null, dueDate, 1]
        );

        const loanId = loanResult.insertId;

        // Update reservation status
        await connection.execute(
            'UPDATE reservation SET estado = "atendida", updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [reservationId]
        );

        // Update queue positions for remaining reservations
        await connection.execute(
            `UPDATE reservation SET position_in_queue = position_in_queue - 1
             WHERE book_id = ? AND estado = 'pendente' AND position_in_queue > ?`,
            [reservation.book_id, reservation.position_in_queue]
        );

        // Update book availability if needed
        if (!reservation.digital_only) {
            const [availableCopies] = await connection.execute(
                `SELECT COUNT(*) as count FROM copy c
                 LEFT JOIN loan l ON c.id = l.copy_id AND l.estado IN ('activo', 'atrasado', 'renovado')
                 WHERE c.book_id = ? AND c.ativo = TRUE AND c.estado = 'bom' AND l.id IS NULL`,
                [reservation.book_id]
            );

            if (availableCopies[0].count === 0) {
                await connection.execute(
                    'UPDATE books SET disponibilidade_status = "emprestado" WHERE id = ?',
                    [reservation.book_id]
                );
            }
        }

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'FULFILL_RESERVATION', 'reservation', reservationId, 
            reservation, { loanId, copyId, dueDate }, req);

        res.json({
            message: 'Reservation fulfilled successfully',
            loanId: loanId,
            dueDate: dueDate
        });

    } catch (error) {
        await connection.rollback();
        console.error('Reservation fulfillment error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

// Expire old reservations (system job - admin only)
router.post('/expire-old', (req, res, next) => { if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Admin privileges required" }); next(); }, async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        await connection.beginTransaction();

        // Get expired reservations
        const [expiredReservations] = await connection.execute(
            'SELECT id, book_id, position_in_queue FROM reservation WHERE estado = "pendente" AND data_expiracao < CURDATE()'
        );

        if (expiredReservations.length === 0) {
            await connection.rollback();
            return res.json({ message: 'No expired reservations found', count: 0 });
        }

        // Update expired reservations
        await connection.execute(
            'UPDATE reservation SET estado = "expirada", updated_at = CURRENT_TIMESTAMP WHERE estado = "pendente" AND data_expiracao < CURDATE()'
        );

        // Update queue positions for each book
        const bookIds = [...new Set(expiredReservations.map(r => r.book_id))];
        
        for (const bookId of bookIds) {
            await connection.execute(
                `UPDATE reservation r1 
                 JOIN (
                     SELECT id, ROW_NUMBER() OVER (ORDER BY data_reserva) as new_position
                     FROM reservation 
                     WHERE book_id = ? AND estado = 'pendente'
                 ) r2 ON r1.id = r2.id
                 SET r1.position_in_queue = r2.new_position`,
                [bookId]
            );
        }

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'EXPIRE_RESERVATIONS', 'reservation', null, null, 
            { count: expiredReservations.length, bookIds }, req);

        res.json({
            message: 'Expired reservations processed successfully',
            count: expiredReservations.length
        });

    } catch (error) {
        await connection.rollback();
        console.error('Reservation expiration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;