const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();

// Loans routes for ISLA Gaia Library System

// Get user's loans
router.get('/my-loans', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, async (req, res) => {
    try {
        const [loans] = await req.db.execute(
            `SELECT l.id, l.book_id, l.copy_id, l.data_inicio, l.data_fim_prevista, 
             l.data_devolucao, l.estado, l.renewal_count, l.max_renewals, l.multa_aplicada,
             b.titulo, b.tipo, b.isbn, b.ano,
             c.codigo_exemplar, c.localizacao_fisica,
             GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
             DATEDIFF(l.data_fim_prevista, CURDATE()) as days_until_due,
             CASE 
                WHEN l.data_fim_prevista < CURDATE() AND l.estado = 'activo' THEN 'overdue'
                WHEN DATEDIFF(l.data_fim_prevista, CURDATE()) <= 2 AND l.estado = 'activo' THEN 'due_soon'
                ELSE l.estado
             END as loan_status
             FROM loan l
             JOIN books b ON l.book_id = b.id
             LEFT JOIN copy c ON l.copy_id = c.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE l.user_id = ? AND l.estado IN ('activo', 'atrasado', 'renovado')
             GROUP BY l.id
             ORDER BY l.data_fim_prevista ASC`,
            [req.user.id]
        );

        res.json(loans);
    } catch (error) {
        console.error('User loans fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get loan history
router.get('/history', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        // Get total count
        const [countResult] = await req.db.execute(
            'SELECT COUNT(*) as total FROM loan WHERE user_id = ?',
            [req.user.id]
        );
        const total = countResult[0].total;

        const [loans] = await req.db.execute(
            `SELECT l.id, l.book_id, l.copy_id, l.data_inicio, l.data_fim_prevista, 
             l.data_devolucao, l.estado, l.renewal_count, l.multa_aplicada,
             b.titulo, b.tipo, b.isbn, b.ano,
             c.codigo_exemplar,
             GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors
             FROM loan l
             JOIN books b ON l.book_id = b.id
             LEFT JOIN copy c ON l.copy_id = c.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE l.user_id = ?
             GROUP BY l.id
             ORDER BY l.data_inicio DESC
             LIMIT ? OFFSET ?`,
            [req.user.id, limit, offset]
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
        console.error('Loan history fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create new loan (librarian only)
router.post('/', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    body('userId').isInt(),
    body('bookId').isInt(),
    body('copyId').optional().isInt(),
    body('loanPeriodDays').optional().isInt({ min: 1, max: 365 })
], async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await connection.beginTransaction();

        const { userId, bookId, copyId, loanPeriodDays } = req.body;

        // Check if user exists and is active
        const [users] = await connection.execute(
            'SELECT id, role, max_loans, loan_period_days, estado FROM users WHERE id = ? AND estado = "activo"',
            [userId]
        );

        if (users.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'User not found or inactive' });
        }

        const user = users[0];

        // Check user's current loan count
        const [currentLoans] = await connection.execute(
            'SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado IN ("activo", "atrasado")',
            [userId]
        );

        if (currentLoans[0].count >= user.max_loans) {
            await connection.rollback();
            return res.status(400).json({ error: 'User has reached maximum loan limit' });
        }

        // Check if user has unpaid fines
        const [unpaidFines] = await connection.execute(
            'SELECT COUNT(*) as count FROM fine WHERE user_id = ? AND pago = FALSE',
            [userId]
        );

        if (unpaidFines[0].count > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'User has unpaid fines' });
        }

        // Check if book exists
        const [books] = await connection.execute(
            'SELECT id, titulo, digital_only, disponibilidade_status FROM books WHERE id = ?',
            [bookId]
        );

        if (books.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Book not found' });
        }

        const book = books[0];

        // For physical books, check copy availability
        if (!book.digital_only) {
            if (!copyId) {
                await connection.rollback();
                return res.status(400).json({ error: 'Copy ID required for physical books' });
            }

            const [copies] = await connection.execute(
                'SELECT id, estado, ativo FROM copy WHERE id = ? AND book_id = ? AND ativo = TRUE',
                [copyId, bookId]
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
                'SELECT id FROM loan WHERE copy_id = ? AND estado IN ("activo", "atrasado")',
                [copyId]
            );

            if (existingLoans.length > 0) {
                await connection.rollback();
                return res.status(400).json({ error: 'Copy is already on loan' });
            }
        }

        // Calculate due date
        const loanPeriod = loanPeriodDays || user.loan_period_days;
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + loanPeriod);

        // Create loan
        const [loanResult] = await connection.execute(
            `INSERT INTO loan (user_id, book_id, copy_id, data_fim_prevista, max_renewals)
             VALUES (?, ?, ?, ?, ?)`,
            [userId, bookId, copyId || null, dueDate, 1]
        );

        const loanId = loanResult.insertId;

        // Update book availability if needed
        if (!book.digital_only) {
            const [availableCopies] = await connection.execute(
                `SELECT COUNT(*) as count FROM copy c
                 LEFT JOIN loan l ON c.id = l.copy_id AND l.estado IN ('activo', 'atrasado')
                 WHERE c.book_id = ? AND c.ativo = TRUE AND c.estado = 'bom' AND l.id IS NULL`,
                [bookId]
            );

            if (availableCopies[0].count === 0) {
                await connection.execute(
                    'UPDATE books SET disponibilidade_status = "emprestado" WHERE id = ?',
                    [bookId]
                );
            }
        }

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'CREATE_LOAN', 'loan', loanId, null, 
            { userId, bookId, copyId, dueDate }, req);

        res.status(201).json({
            message: 'Loan created successfully',
            loanId: loanId,
            dueDate: dueDate
        });

    } catch (error) {
        await connection.rollback();
        console.error('Loan creation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

// Renew loan
router.put('/:id/renew', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, [
    param('id').isInt()
], async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await connection.beginTransaction();

        const loanId = req.params.id;

        // Get loan details
        const [loans] = await connection.execute(
            `SELECT l.*, u.loan_period_days, b.titulo
             FROM loan l
             JOIN users u ON l.user_id = u.id
             JOIN books b ON l.book_id = b.id
             WHERE l.id = ? AND l.user_id = ? AND l.estado = 'activo'`,
            [loanId, req.user.id]
        );

        if (loans.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Loan not found or not renewable' });
        }

        const loan = loans[0];

        // Check if renewal is allowed
        if (loan.renewal_count >= loan.max_renewals) {
            await connection.rollback();
            return res.status(400).json({ error: 'Maximum renewals reached' });
        }

        // Check if there are reservations for this book
        const [reservations] = await connection.execute(
            'SELECT COUNT(*) as count FROM reservation WHERE book_id = ? AND estado = "pendente"',
            [loan.book_id]
        );

        if (reservations[0].count > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'Cannot renew - book has pending reservations' });
        }

        // Check if user has unpaid fines
        const [unpaidFines] = await connection.execute(
            'SELECT COUNT(*) as count FROM fine WHERE user_id = ? AND pago = FALSE',
            [req.user.id]
        );

        if (unpaidFines[0].count > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'Cannot renew - user has unpaid fines' });
        }

        // Calculate new due date
        const newDueDate = new Date(loan.data_fim_prevista);
        newDueDate.setDate(newDueDate.getDate() + loan.loan_period_days);

        // Update loan
        await connection.execute(
            `UPDATE loan SET data_fim_prevista = ?, renewal_count = renewal_count + 1, 
             estado = 'renovado', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [newDueDate, loanId]
        );

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'RENEW_LOAN', 'loan', loanId, loan, 
            { newDueDate, renewalCount: loan.renewal_count + 1 }, req);

        res.json({
            message: 'Loan renewed successfully',
            newDueDate: newDueDate,
            renewalCount: loan.renewal_count + 1
        });

    } catch (error) {
        await connection.rollback();
        console.error('Loan renewal error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

// Return loan (librarian only)
router.put('/:id/return', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    param('id').isInt(),
    body('condition').optional().isIn(['bom', 'danificado', 'perdido']),
    body('notes').optional().isLength({ max: 1000 }).trim()
], async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await connection.beginTransaction();

        const loanId = req.params.id;
        const { condition = 'bom', notes } = req.body;

        // Get loan details
        const [loans] = await connection.execute(
            `SELECT l.*, b.titulo, u.nome as user_name
             FROM loan l
             JOIN books b ON l.book_id = b.id
             JOIN users u ON l.user_id = u.id
             WHERE l.id = ? AND l.estado IN ('activo', 'atrasado', 'renovado')`,
            [loanId]
        );

        if (loans.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Loan not found or already returned' });
        }

        const loan = loans[0];
        const returnDate = new Date();

        // Calculate fine if overdue
        let fine = 0;
        if (returnDate > new Date(loan.data_fim_prevista)) {
            const daysOverdue = Math.ceil((returnDate - new Date(loan.data_fim_prevista)) / (1000 * 60 * 60 * 24));
            const finePerDay = parseFloat(process.env.FINE_PER_DAY) || 0.50;
            fine = daysOverdue * finePerDay;
            
            // Cap fine at maximum amount
            const maxFine = parseFloat(process.env.MAX_FINE_AMOUNT) || 50.00;
            fine = Math.min(fine, maxFine);
        }

        // Update loan
        await connection.execute(
            `UPDATE loan SET data_devolucao = ?, estado = 'devolvido', multa_aplicada = ?, 
             notas = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [returnDate, fine, notes, loanId]
        );

        // Update copy condition if physical book
        if (loan.copy_id && condition !== 'bom') {
            await connection.execute(
                'UPDATE copy SET estado = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [condition, loan.copy_id]
            );
        }

        // Create fine record if applicable
        if (fine > 0) {
            const fineDescription = `Multa por atraso na devolução - ${Math.ceil((returnDate - new Date(loan.data_fim_prevista)) / (1000 * 60 * 60 * 24))} dias`;
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + 30); // 30 days to pay fine

            await connection.execute(
                `INSERT INTO fine (user_id, loan_id, tipo, valor, descricao, data_vencimento)
                 VALUES (?, ?, 'atraso', ?, ?, ?)`,
                [loan.user_id, loanId, fine, fineDescription, dueDate]
            );
        }

        // Update book availability
        const [availableCopies] = await connection.execute(
            `SELECT COUNT(*) as count FROM copy c
             LEFT JOIN loan l ON c.id = l.copy_id AND l.estado IN ('activo', 'atrasado', 'renovado')
             WHERE c.book_id = ? AND c.ativo = TRUE AND c.estado = 'bom' AND l.id IS NULL`,
            [loan.book_id]
        );

        if (availableCopies[0].count > 0) {
            await connection.execute(
                'UPDATE books SET disponibilidade_status = "disponivel" WHERE id = ?',
                [loan.book_id]
            );
        }

        // Check for pending reservations and notify first in queue
        const [reservations] = await connection.execute(
            `SELECT r.*, u.email, u.nome FROM reservation r
             JOIN users u ON r.user_id = u.id
             WHERE r.book_id = ? AND r.estado = 'pendente'
             ORDER BY r.position_in_queue ASC
             LIMIT 1`,
            [loan.book_id]
        );

        if (reservations.length > 0) {
            const reservation = reservations[0];
            
            // Update reservation status
            await connection.execute(
                'UPDATE reservation SET estado = "disponivel", notified_at = CURRENT_TIMESTAMP WHERE id = ?',
                [reservation.id]
            );

            // TODO: Send notification email to user
            console.log(`Notify user ${reservation.email} that book "${loan.titulo}" is available`);
        }

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'RETURN_LOAN', 'loan', loanId, loan, 
            { returnDate, fine, condition, notes }, req);

        res.json({
            message: 'Loan returned successfully',
            returnDate: returnDate,
            fine: fine,
            condition: condition
        });

    } catch (error) {
        await connection.rollback();
        console.error('Loan return error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

// Get all loans (librarian only)
router.get('/', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['activo', 'devolvido', 'atrasado', 'perdido', 'renovado']),
    query('userId').optional().isInt(),
    query('overdue').optional().isBoolean()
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
            whereConditions.push('l.estado = ?');
            queryParams.push(req.query.status);
        }

        if (req.query.userId) {
            whereConditions.push('l.user_id = ?');
            queryParams.push(req.query.userId);
        }

        if (req.query.overdue === 'true') {
            whereConditions.push('l.data_fim_prevista < CURDATE() AND l.estado IN ("activo", "renovado")');
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get total count
        const countQuery = `SELECT COUNT(*) as total FROM loan l ${whereClause}`;
        const [countResult] = await req.db.execute(countQuery, queryParams);
        const total = countResult[0].total;

        // Get loans
        const loansQuery = `
            SELECT l.id, l.user_id, l.book_id, l.copy_id, l.data_inicio, l.data_fim_prevista,
                   l.data_devolucao, l.estado, l.renewal_count, l.max_renewals, l.multa_aplicada,
                   u.nome as user_name, u.email as user_email, u.role as user_role,
                   b.titulo, b.tipo, b.isbn,
                   c.codigo_exemplar, c.localizacao_fisica,
                   GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                   DATEDIFF(CURDATE(), l.data_fim_prevista) as days_overdue
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            LEFT JOIN copy c ON l.copy_id = c.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            ${whereClause}
            GROUP BY l.id
            ORDER BY l.data_inicio DESC
            LIMIT ? OFFSET ?
        `;

        const [loans] = await req.db.execute(loansQuery, [...queryParams, limit, offset]);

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
        console.error('Loans fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;