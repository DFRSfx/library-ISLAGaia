const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Loan = require('../../models/Loan');
const Fine = require('../../models/Fine');
const User = require('../../models/User');
const RenewalRequest = require('../../models/RenewalRequest');
const { authenticateToken, requireLibrarian } = require('../../middleware/auth');
const { getFinePerDay, getMaxBooksPerUser, getMaxRenewals } = require('../../utils/settingsHelper');
const { logAudit } = require('../../utils/auditLog');
const pool = require('../../config/database');
const { LOAN_STATUS } = require('../../constants/status');
const router = express.Router();

/**
 * Creates a new loan for a user
 * Only librarians can create loans
 * @route POST /loans
 * @middleware authenticateToken - Verifies JWT token
 * @middleware requireLibrarian - Ensures user has librarian role
 * @param {number} req.body.user_id - The ID of the user borrowing the book
 * @param {number} req.body.copy_id - The ID of the book copy being borrowed
 * @param {number} req.body.dias - Number of days for the loan (1-60)
 * @returns {201} Success response with loan ID
 * @returns {400} Validation error or loan limit reached
 * @returns {500} Internal server error
 */
router.post('/', authenticateToken, requireLibrarian, [
    body('user_id').isInt(),
    body('copy_id').isInt(),
    body('dias').isInt({ min: 1, max: 60 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { user_id, copy_id, dias } = req.body;

        // Verificar limites de empréstimo
        const user = await User.findById(user_id);
        if (!user) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }
        const activeLoans = await Loan.countActiveByUserId(user_id);

        // Obter limite dinâmico de livros por utilizador
        const maxBooksPerUser = getMaxBooksPerUser();

        // Librarians and admins get double the limit
        const roleMultiplier = (user.role === 'LIBRARIAN' || user.role === 'ADMIN') ? 2 : 1;
        const userLimit = maxBooksPerUser * roleMultiplier;

        if (activeLoans >= userLimit) {
            return res.status(400).json({ error: `Limite de empréstimos atingido (máximo ${userLimit})` });
        }

        // Calcular data de devolução
        const dataFimPrevista = new Date();
        dataFimPrevista.setDate(dataFimPrevista.getDate() + dias);

        const loanId = await Loan.create({
            user_id,
            copy_id,
            data_fim_prevista: dataFimPrevista
        });

        res.status(201).json({
            message: 'Empréstimo criado com sucesso',
            id: loanId
        });
    } catch (error) {
        console.error('Erro ao criar empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Registers the return of a borrowed book
 * Calculates and creates fines if the book is returned late
 * Notifies users with pending reservations when book becomes available
 * Only librarians can register returns
 * @route PUT /loans/:id/return
 * @middleware authenticateToken - Verifies JWT token
 * @middleware requireLibrarian - Ensures user has librarian role
 * @param {number} req.params.id - The ID of the loan being returned
 * @returns {200} Success response with fine amount (if applicable)
 * @returns {400} Validation error
 * @returns {404} Loan not found
 * @returns {500} Internal server error
 */
router.put('/:id/return', authenticateToken, requireLibrarian, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const loanId = req.params.id;

        // Calculate fine amount BEFORE returning (while due date / status are still active)
        const finePerDay = getFinePerDay();
        const fineData = await Fine.calculateFine(loanId, finePerDay);

        // Process loan return first so orphan fines aren't created if return fails
        const returnResult = await Loan.returnLoan(loanId);

        if (!returnResult.success) {
            return res.status(404).json({ error: returnResult.error });
        }

        if (fineData) {
            await Fine.create({
                user_id: fineData.user_id,
                loan_id: loanId,
                valor: fineData.valor
            });
        }

        res.json({
            message: 'Devolução registada com sucesso',
            multa: fineData ? fineData.valor : 0,
            reservationUpdated: returnResult.reservationUpdated
        });
    } catch (error) {
        console.error('Erro ao registar devolução:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Lists all active loans for the authenticated user
 * @route GET /loans/my-loans
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @returns {200} Array of user's active loans
 * @returns {500} Internal server error
 */
/**
 * Retrieves current active loans for the authenticated user
 * Returns only loans with status 'active'
 * Includes book details and pagination support
 * @route GET /loans/my-loans
 */
router.get('/my-loans', authenticateToken, async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
        const offset = (page - 1) * limit;

        // Get total count of active and overdue loans
        const [countResult] = await pool.execute(
            `SELECT COUNT(*) as count FROM loan
             WHERE user_id = ? AND estado IN ('${LOAN_STATUS.ACTIVE}', '${LOAN_STATUS.OVERDUE}')`,
            [req.user.id]
        );
        const total = countResult[0]?.count || 0;

        // Early return if no active/overdue loans
        if (total === 0) {
            return res.json({
                data: [],
                pagination: { page, limit, total: 0, totalPages: 0 }
            });
        }

        // Fetch paginated active and overdue loans with book details
        const [rows] = await pool.execute(
            `SELECT l.*, c.codigo_exemplar, b.titulo, b.tipo, b.id as book_id,
                    GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') as autores
             FROM loan l
             INNER JOIN copy c ON l.copy_id = c.id
             INNER JOIN books b ON c.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE l.user_id = ? AND l.estado IN ('${LOAN_STATUS.ACTIVE}', '${LOAN_STATUS.OVERDUE}')
             GROUP BY l.id, c.codigo_exemplar, b.titulo, b.tipo, b.id
             ORDER BY l.data_inicio DESC
             LIMIT ? OFFSET ?`,
            [req.user.id, limit, offset]
        );

        res.json({
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao buscar empréstimos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Retrieves the complete loan history for the authenticated user
 * Returns all loans (active and returned) with pagination support
 * Includes book details, copy information, and author names
 * @route GET /loans/history
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=10] - Number of items per page
 * @returns {200} Paginated loan history with book details and pagination metadata
 * @returns {500} Internal server error
 */
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
        const offset = (page - 1) * limit;
        const userId = req.user.id;

        // Buscar TODOS os empréstimos do utilizador (incluindo devolvidos)
        // Get total count first (efficient)
        const [countResult] = await pool.execute(
            `SELECT COUNT(*) as count FROM loan WHERE user_id = ?`,
            [userId]
        );
        const total = countResult[0]?.count || 0;

        // Early return if no loans
        if (total === 0) {
            return res.json({
                data: [],
                pagination: { page, limit, total: 0, totalPages: 0 }
            });
        }

        // Fetch paginated data with LIMIT/OFFSET at database level
        const [rows] = await pool.execute(
            `SELECT l.*, c.codigo_exemplar, b.titulo, b.tipo, b.id as book_id,
                    GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') as autores
             FROM loan l
             INNER JOIN copy c ON l.copy_id = c.id
             INNER JOIN books b ON c.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE l.user_id = ?
             GROUP BY l.id, c.codigo_exemplar, b.titulo, b.tipo, b.id
             ORDER BY l.data_inicio DESC
             LIMIT ? OFFSET ?`,
            [userId, limit, offset]
        );

        const paginatedLoans = rows;

        res.json({
            loans: paginatedLoans,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(total / limit),
                totalItems: total,
                itemsPerPage: limit
            }
        });
    } catch (error) {
        console.error('Erro ao buscar histórico:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Create a renewal request for a loan
 * All renewals require admin/librarian approval through the renewal request workflow
 * @route PUT /loans/:id/renew
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.params.id - The ID of the loan to renew
 * @returns {201} Renewal request created successfully
 * @returns {400} Validation error or business rule violation
 * @returns {403} Permission denied - not loan owner and not librarian/admin
 * @returns {404} Loan not found
 * @returns {500} Internal server error
 */
router.put('/:id/renew', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const loanId = req.params.id;
        const loan = await Loan.findById(loanId);

        if (!loan) {
            return res.status(404).json({ error: 'Empréstimo não encontrado' });
        }

        // Verificar permissões (utilizador proprietário OU bibliotecário/admin)
        const isOwner = loan.user_id === req.user.id;
        const isLibrarian = req.user.role === 'LIBRARIAN' || req.user.role === 'ADMIN';

        if (!isOwner && !isLibrarian) {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        // Check if loan is still active
        if (loan.estado !== LOAN_STATUS.ACTIVE) {
            return res.status(400).json({
                error: loan.estado === LOAN_STATUS.OVERDUE
                    ? 'Não é possível renovar empréstimos em atraso'
                    : 'Empréstimo já foi devolvido'
            });
        }

        // Check for max renewals limit
        const maxRenewals = getMaxRenewals();
        if (loan.numero_renovacoes >= maxRenewals) {
            return res.status(400).json({
                error: `Limite de renovações atingido (máximo ${maxRenewals})`
            });
        }

        // Get the book_id from the copy
        const [copyResult] = await pool.execute(
            `SELECT book_id FROM copy WHERE id = ?`,
            [loan.copy_id]
        );

        if (copyResult.length === 0) {
            return res.status(404).json({ error: 'Cópia do livro não encontrada' });
        }

        const bookId = copyResult[0].book_id;

        // Create a renewal request (all renewals require approval)
        try {
            // Check if there's already a pending renewal request
            const existingRequest = await RenewalRequest.hasPendingRequest(loanId);
            if (existingRequest) {
                return res.status(400).json({
                    error: 'Já existe um pedido de renovação pendente para este empréstimo'
                });
            }

            const requestId = await RenewalRequest.create({
                loan_id: loanId,
                user_id: loan.user_id,
                book_id: bookId
            });

            // Log audit
            await logAudit(loan.user_id, 'CREATE_RENEWAL_REQUEST', 'RENEWAL_REQUEST', requestId, {
                loan_id: loanId,
                book_id: bookId,
                book_title: loan.titulo,
                current_renewals: loan.numero_renovacoes
            });

            res.status(201).json({
                message: 'Pedido de renovação criado e aguardando aprovação do bibliotecário',
                type: 'renewal_request_created',
                renewalRequestId: requestId
            });
        } catch (error) {
            console.error('Erro ao criar pedido de renovação:', error);
            throw error;
        }

    } catch (error) {
        console.error('Erro ao processar renovação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Retrieves loan/circulation history for a specific book
 * Shows all loans for all copies of a book
 * @route GET /loans/book/:bookId
 * @middleware authenticateToken - Verifies JWT token
 * @param {number} req.params.bookId - The ID of the book
 * @query {number} limit - Number of records to return (default: 10)
 * @returns {200} Array of loan history with user and copy details
 * @returns {404} Book not found
 * @returns {500} Internal server error
 */
router.get('/book/:bookId', authenticateToken, requireLibrarian, [
    param('bookId').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { bookId } = req.params;
        const limit = Math.min(parseInt(req.query.limit) || 10, 50); // Max 50 records

        console.log(`Fetching circulation history for book ID: ${bookId}`);

        // Early validation: Check if book exists (prevents expensive query for invalid IDs)
        const [bookCheck] = await pool.execute(
            `SELECT id FROM books WHERE id = ?`,
            [bookId]
        );

        if (bookCheck.length === 0) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        // Query to get loan history for all copies of a book
        const [history] = await pool.execute(`
            SELECT
                l.id,
                l.user_id,
                l.copy_id,
                l.data_inicio,
                l.data_devolucao,
                l.data_fim_prevista,
                l.estado,
                u.numero_interno,
                u.email,
                u.nome,
                c.codigo_exemplar
            FROM loan l
            INNER JOIN users u ON l.user_id = u.id
            INNER JOIN copy c ON l.copy_id = c.id
            WHERE c.book_id = ?
            ORDER BY l.data_inicio DESC
            LIMIT ?
        `, [bookId, limit]);

        console.log(`Found ${history.length} loan records for book ${bookId}`);

        if (history.length === 0) {
            return res.json([]);
        }

        // Format the response
        const formattedHistory = history.map(item => ({
            id: item.id,
            user: `${item.nome} (${item.numero_interno})`,
            email: item.email,
            action: item.estado === LOAN_STATUS.RETURNED ? 'Devolvido' : 'Emprestado',
            date: item.data_devolucao ? new Date(item.data_devolucao).toLocaleDateString('pt-PT') :
                  new Date(item.data_inicio).toLocaleDateString('pt-PT'),
            status: item.estado === LOAN_STATUS.RETURNED ? 'returned' : 'loaned',
            loanDate: new Date(item.data_inicio).toLocaleDateString('pt-PT'),
            expectedReturnDate: item.data_fim_prevista ? new Date(item.data_fim_prevista).toLocaleDateString('pt-PT') : null,
            actualReturnDate: item.data_devolucao ? new Date(item.data_devolucao).toLocaleDateString('pt-PT') : null
        }));

        res.json(formattedHistory);
    } catch (error) {
        console.error('Erro ao obter histórico de circulação do livro:', error);
        console.error('Stack trace:', error.stack);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
