const express = require('express');
const { query, param, body, validationResult } = require('express-validator');
const db = require('../../config/database');
const Loan = require('../../models/Loan');
const { logAudit } = require('../../utils/auditLog');
const { recomputeBookAvailability } = require('../../utils/copyHelpers');
const { LOAN_STATUS, RESERVATION_STATUS } = require('../../constants/status');

const router = express.Router();

/**
 * GET /api/admin/loans - List loans with pagination and filters
 *
 * @route GET /api/admin/loans
 * @access Admin, Librarian
 */
router.get('/loans', [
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
            if (status === 'active') dbEstado = LOAN_STATUS.ACTIVE;
            if (status === 'overdue') dbEstado = LOAN_STATUS.OVERDUE;
            if (status === 'returned') dbEstado = LOAN_STATUS.RETURNED;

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
            if (status === 'active') dbEstado = LOAN_STATUS.ACTIVE;
            if (status === 'overdue') dbEstado = LOAN_STATUS.OVERDUE;
            if (status === 'returned') dbEstado = LOAN_STATUS.RETURNED;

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
            status: loan.status === LOAN_STATUS.ACTIVE ? 'active' :
                    loan.status === LOAN_STATUS.OVERDUE ? 'overdue' :
                    loan.status === LOAN_STATUS.RETURNED ? 'returned' : loan.status,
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
 */
router.post('/loans', [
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

        // Verificar se o livro existe
        const [bookResult] = await db.query(
            'SELECT id, titulo, codigo FROM books WHERE id = ?',
            [resource_id]
        );

        if (bookResult.length === 0) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        const book = bookResult[0];

        // Buscar um exemplar disponível (ativo e sem empréstimo activo/atrasado)
        let [availableCopy] = await db.query(
            `SELECT id FROM copy
             WHERE book_id = ? AND ativo = TRUE
             AND id NOT IN (SELECT copy_id FROM loan WHERE estado IN ('activo','atrasado'))
             LIMIT 1`,
            [resource_id]
        );

        let copyId;

        // Se não existir exemplar disponível, criar um novo
        if (availableCopy.length === 0) {
            const [existingCopies] = await db.query(
                'SELECT COUNT(*) as count FROM copy WHERE book_id = ?',
                [resource_id]
            );

            const copyNumber = existingCopies[0].count + 1;
            const codigoExemplar = `${book.codigo}-${copyNumber}`;

            const [newCopy] = await db.query(
                `INSERT INTO copy (book_id, codigo_exemplar, estado, ativo)
                 VALUES (?, ?, 'bom', TRUE)`,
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
             VALUES (?, ?, NOW(), ?, '${LOAN_STATUS.ACTIVE}')`,
            [user_id, copyId, dueDateValue]
        );

        // Marcar exemplar como indisponível
        await db.query(
            'UPDATE copy SET ativo = FALSE WHERE id = ?',
            [copyId]
        );

        // Recompute book availability based on active copies
        await recomputeBookAvailability(db, resource_id);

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
 */
router.post('/loans/:id/return', [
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

module.exports = router;
