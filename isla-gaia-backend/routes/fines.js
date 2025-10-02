const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();

// Fines routes for ISLA Gaia Library System

// Get user's fines
router.get('/my-fines', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, async (req, res) => {
    try {
        const [fines] = await req.db.execute(
            `SELECT f.id, f.loan_id, f.tipo, f.valor, f.descricao, f.pago, 
             f.data_emitido, f.data_vencimento, f.data_pago, f.metodo_pagamento,
             l.book_id, b.titulo, b.tipo as book_type,
             GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
             CASE 
                WHEN f.pago = TRUE THEN 'paid'
                WHEN f.data_vencimento < CURDATE() THEN 'overdue'
                WHEN DATEDIFF(f.data_vencimento, CURDATE()) <= 7 THEN 'due_soon'
                ELSE 'pending'
             END as payment_status,
             DATEDIFF(f.data_vencimento, CURDATE()) as days_until_due
             FROM fine f
             LEFT JOIN loan l ON f.loan_id = l.id
             LEFT JOIN books b ON l.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE f.user_id = ?
             GROUP BY f.id
             ORDER BY f.data_emitido DESC`,
            [req.user.id]
        );

        // Calculate totals
        const totalFines = fines.reduce((sum, fine) => sum + parseFloat(fine.valor), 0);
        const unpaidFines = fines.filter(fine => !fine.pago).reduce((sum, fine) => sum + parseFloat(fine.valor), 0);
        const overdueFines = fines.filter(fine => fine.payment_status === 'overdue' && !fine.pago).length;

        res.json({
            fines,
            summary: {
                totalFines: totalFines.toFixed(2),
                unpaidFines: unpaidFines.toFixed(2),
                overdueFines,
                totalCount: fines.length,
                unpaidCount: fines.filter(fine => !fine.pago).length
            }
        });
    } catch (error) {
        console.error('User fines fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all fines (librarian only)
router.get('/', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['paid', 'unpaid', 'overdue']),
    query('type').optional().isIn(['atraso', 'dano', 'perda', 'outros']),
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
            switch (req.query.status) {
                case 'paid':
                    whereConditions.push('f.pago = TRUE');
                    break;
                case 'unpaid':
                    whereConditions.push('f.pago = FALSE');
                    break;
                case 'overdue':
                    whereConditions.push('f.pago = FALSE AND f.data_vencimento < CURDATE()');
                    break;
            }
        }

        if (req.query.type) {
            whereConditions.push('f.tipo = ?');
            queryParams.push(req.query.type);
        }

        if (req.query.userId) {
            whereConditions.push('f.user_id = ?');
            queryParams.push(req.query.userId);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get total count
        const countQuery = `SELECT COUNT(*) as total FROM fine f ${whereClause}`;
        const [countResult] = await req.db.execute(countQuery, queryParams);
        const total = countResult[0].total;

        // Get fines
        const finesQuery = `
            SELECT f.id, f.user_id, f.loan_id, f.tipo, f.valor, f.descricao, f.pago,
                   f.data_emitido, f.data_vencimento, f.data_pago, f.metodo_pagamento,
                   u.nome as user_name, u.email as user_email, u.role as user_role,
                   l.book_id, b.titulo, b.tipo as book_type,
                   GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                   staff.nome as processed_by_name,
                   CASE 
                    WHEN f.pago = TRUE THEN 'paid'
                    WHEN f.data_vencimento < CURDATE() THEN 'overdue'
                    WHEN DATEDIFF(f.data_vencimento, CURDATE()) <= 7 THEN 'due_soon'
                    ELSE 'pending'
                   END as payment_status,
                   DATEDIFF(f.data_vencimento, CURDATE()) as days_until_due
            FROM fine f
            JOIN users u ON f.user_id = u.id
            LEFT JOIN users staff ON f.processed_by = staff.id
            LEFT JOIN loan l ON f.loan_id = l.id
            LEFT JOIN books b ON l.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            ${whereClause}
            GROUP BY f.id
            ORDER BY f.data_emitido DESC
            LIMIT ? OFFSET ?
        `;

        const [fines] = await req.db.execute(finesQuery, [...queryParams, limit, offset]);

        res.json({
            data: fines,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Fines fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create manual fine (librarian only)
router.post('/', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    body('userId').isInt(),
    body('loanId').optional().isInt(),
    body('type').isIn(['atraso', 'dano', 'perda', 'outros']),
    body('amount').isFloat({ min: 0.01 }),
    body('description').isLength({ min: 1, max: 1000 }).trim(),
    body('dueDate').optional().isISO8601()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { userId, loanId, type, amount, description, dueDate } = req.body;

        // Check if user exists
        const [users] = await req.db.execute(
            'SELECT id, nome, email FROM users WHERE id = ? AND estado = "activo"',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found or inactive' });
        }

        // If loanId provided, check if loan exists
        if (loanId) {
            const [loans] = await req.db.execute(
                'SELECT id FROM loan WHERE id = ? AND user_id = ?',
                [loanId, userId]
            );

            if (loans.length === 0) {
                return res.status(404).json({ error: 'Loan not found for this user' });
            }
        }

        // Calculate due date (30 days from now if not provided)
        const fineDueDate = dueDate ? new Date(dueDate) : new Date();
        if (!dueDate) {
            fineDueDate.setDate(fineDueDate.getDate() + 30);
        }

        // Create fine
        const [fineResult] = await req.db.execute(
            `INSERT INTO fine (user_id, loan_id, tipo, valor, descricao, data_vencimento, processed_by)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, loanId || null, type, amount, description, fineDueDate, req.user.id]
        );

        const fineId = fineResult.insertId;

        // Log action
        await req.logAction(req.user.id, 'CREATE_FINE', 'fine', fineId, null, 
            { userId, loanId, type, amount, description }, req);

        res.status(201).json({
            message: 'Fine created successfully',
            fineId: fineId,
            dueDate: fineDueDate
        });

    } catch (error) {
        console.error('Fine creation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Process fine payment (librarian only)
router.put('/:id/pay', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    param('id').isInt(),
    body('paymentMethod').isIn(['dinheiro', 'transferencia', 'cartao', 'outros']),
    body('notes').optional().isLength({ max: 500 }).trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const fineId = req.params.id;
        const { paymentMethod, notes } = req.body;

        // Get fine details
        const [fines] = await req.db.execute(
            `SELECT f.*, u.nome as user_name, u.email as user_email
             FROM fine f
             JOIN users u ON f.user_id = u.id
             WHERE f.id = ? AND f.pago = FALSE`,
            [fineId]
        );

        if (fines.length === 0) {
            return res.status(404).json({ error: 'Fine not found or already paid' });
        }

        const fine = fines[0];
        const paymentDate = new Date();

        // Update fine as paid
        await req.db.execute(
            `UPDATE fine SET pago = TRUE, data_pago = ?, metodo_pagamento = ?, 
             processed_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [paymentDate, paymentMethod, req.user.id, fineId]
        );

        // Log action
        await req.logAction(req.user.id, 'PAY_FINE', 'fine', fineId, fine, 
            { paymentDate, paymentMethod, notes }, req);

        res.json({
            message: 'Fine payment processed successfully',
            paymentDate: paymentDate,
            amount: fine.valor
        });

    } catch (error) {
        console.error('Fine payment error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Waive fine (admin only)
router.put('/:id/waive', (req, res, next) => { if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Admin privileges required" }); next(); }, [
    param('id').isInt(),
    body('reason').isLength({ min: 1, max: 500 }).trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const fineId = req.params.id;
        const { reason } = req.body;

        // Get fine details
        const [fines] = await req.db.execute(
            `SELECT f.*, u.nome as user_name, u.email as user_email
             FROM fine f
             JOIN users u ON f.user_id = u.id
             WHERE f.id = ? AND f.pago = FALSE`,
            [fineId]
        );

        if (fines.length === 0) {
            return res.status(404).json({ error: 'Fine not found or already paid' });
        }

        const fine = fines[0];
        const waiveDate = new Date();

        // Update fine as waived (mark as paid with special method)
        await req.db.execute(
            `UPDATE fine SET pago = TRUE, data_pago = ?, metodo_pagamento = 'outros', 
             descricao = CONCAT(descricao, ' - DISPENSADA: ', ?), processed_by = ?, 
             updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [waiveDate, reason, req.user.id, fineId]
        );

        // Log action
        await req.logAction(req.user.id, 'WAIVE_FINE', 'fine', fineId, fine, 
            { waiveDate, reason }, req);

        res.json({
            message: 'Fine waived successfully',
            waiveDate: waiveDate,
            amount: fine.valor
        });

    } catch (error) {
        console.error('Fine waive error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get fine details
router.get('/:id', (req, res, next) => { if (!req.user) return res.status(401).json({ error: "Authentication required" }); next(); }, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const [fines] = await req.db.execute(
            `SELECT f.*, u.nome as user_name, u.email as user_email,
             l.book_id, b.titulo, b.tipo as book_type,
             GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
             staff.nome as processed_by_name,
             CASE 
                WHEN f.pago = TRUE THEN 'paid'
                WHEN f.data_vencimento < CURDATE() THEN 'overdue'
                WHEN DATEDIFF(f.data_vencimento, CURDATE()) <= 7 THEN 'due_soon'
                ELSE 'pending'
             END as payment_status
             FROM fine f
             JOIN users u ON f.user_id = u.id
             LEFT JOIN users staff ON f.processed_by = staff.id
             LEFT JOIN loan l ON f.loan_id = l.id
             LEFT JOIN books b ON l.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE f.id = ? AND (f.user_id = ? OR ? IN ('ADMIN', 'LIBRARIAN'))
             GROUP BY f.id`,
            [req.params.id, req.user.id, req.user.role]
        );

        if (fines.length === 0) {
            return res.status(404).json({ error: 'Fine not found' });
        }

        res.json(fines[0]);
    } catch (error) {
        console.error('Fine fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get fines statistics (librarian only)
router.get('/stats/summary', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, async (req, res) => {
    try {
        // Get overall statistics
        const [stats] = await req.db.execute(`
            SELECT 
                COUNT(*) as total_fines,
                COUNT(CASE WHEN pago = FALSE THEN 1 END) as unpaid_fines,
                COUNT(CASE WHEN pago = FALSE AND data_vencimento < CURDATE() THEN 1 END) as overdue_fines,
                COALESCE(SUM(valor), 0) as total_amount,
                COALESCE(SUM(CASE WHEN pago = FALSE THEN valor ELSE 0 END), 0) as unpaid_amount,
                COALESCE(SUM(CASE WHEN pago = TRUE THEN valor ELSE 0 END), 0) as collected_amount
            FROM fine
        `);

        // Get fines by type
        const [typeStats] = await req.db.execute(`
            SELECT 
                tipo,
                COUNT(*) as count,
                COALESCE(SUM(valor), 0) as total_amount,
                COALESCE(SUM(CASE WHEN pago = FALSE THEN valor ELSE 0 END), 0) as unpaid_amount
            FROM fine
            GROUP BY tipo
            ORDER BY count DESC
        `);

        // Get monthly statistics for current year
        const [monthlyStats] = await req.db.execute(`
            SELECT 
                MONTH(data_emitido) as month,
                MONTHNAME(data_emitido) as month_name,
                COUNT(*) as count,
                COALESCE(SUM(valor), 0) as total_amount,
                COALESCE(SUM(CASE WHEN pago = TRUE THEN valor ELSE 0 END), 0) as collected_amount
            FROM fine
            WHERE YEAR(data_emitido) = YEAR(CURDATE())
            GROUP BY MONTH(data_emitido), MONTHNAME(data_emitido)
            ORDER BY MONTH(data_emitido)
        `);

        // Get top users with most fines
        const [topUsers] = await req.db.execute(`
            SELECT 
                u.id, u.nome, u.email, u.role,
                COUNT(f.id) as fine_count,
                COALESCE(SUM(f.valor), 0) as total_amount,
                COALESCE(SUM(CASE WHEN f.pago = FALSE THEN f.valor ELSE 0 END), 0) as unpaid_amount
            FROM users u
            JOIN fine f ON u.id = f.user_id
            GROUP BY u.id, u.nome, u.email, u.role
            HAVING fine_count > 0
            ORDER BY unpaid_amount DESC, fine_count DESC
            LIMIT 10
        `);

        res.json({
            overall: stats[0],
            byType: typeStats,
            monthly: monthlyStats,
            topUsers: topUsers
        });

    } catch (error) {
        console.error('Fines statistics error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update overdue loans with fines (system job - admin only)
router.post('/calculate-overdue', (req, res, next) => { if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Admin privileges required" }); next(); }, async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        await connection.beginTransaction();

        const finePerDay = parseFloat(process.env.FINE_PER_DAY) || 0.50;
        const maxFine = parseFloat(process.env.MAX_FINE_AMOUNT) || 50.00;

        // Get overdue loans that don't have fines yet
        const [overdueLoans] = await connection.execute(`
            SELECT l.id, l.user_id, l.book_id, l.data_fim_prevista, l.multa_aplicada,
                   b.titulo, u.nome as user_name,
                   DATEDIFF(CURDATE(), l.data_fim_prevista) as days_overdue
            FROM loan l
            JOIN books b ON l.book_id = b.id
            JOIN users u ON l.user_id = u.id
            WHERE l.estado = 'activo' 
            AND l.data_fim_prevista < CURDATE()
            AND l.multa_aplicada = 0
            AND NOT EXISTS (
                SELECT 1 FROM fine f 
                WHERE f.loan_id = l.id AND f.tipo = 'atraso'
            )
        `);

        let processedCount = 0;

        for (const loan of overdueLoans) {
            const fine = Math.min(loan.days_overdue * finePerDay, maxFine);
            const description = `Multa por atraso na devolução - ${loan.days_overdue} dias`;
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + 30); // 30 days to pay

            // Create fine
            await connection.execute(
                `INSERT INTO fine (user_id, loan_id, tipo, valor, descricao, data_vencimento)
                 VALUES (?, ?, 'atraso', ?, ?, ?)`,
                [loan.user_id, loan.id, fine, description, dueDate]
            );

            // Update loan with fine amount and status
            await connection.execute(
                'UPDATE loan SET multa_aplicada = ?, estado = "atrasado" WHERE id = ?',
                [fine, loan.id]
            );

            processedCount++;
        }

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'CALCULATE_OVERDUE_FINES', 'fine', null, null, 
            { processedCount, finePerDay, maxFine }, req);

        res.json({
            message: 'Overdue fines calculated successfully',
            processedCount: processedCount,
            finePerDay: finePerDay
        });

    } catch (error) {
        await connection.rollback();
        console.error('Overdue fines calculation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;