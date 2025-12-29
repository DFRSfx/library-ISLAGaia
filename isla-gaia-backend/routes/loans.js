const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Loan = require('../models/Loan');
const Reservation = require('../models/Reservation');
const RenewalRequest = require('../models/RenewalRequest');
const Fine = require('../models/Fine');
const User = require('../models/User');
const pool = require('../config/database');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const { getFinePerDay, getMaxBooksPerUser, getMaxRenewals } = require('../utils/settingsHelper');
const { logAudit } = require('../utils/auditLog');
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
        const loan = await Loan.findById(loanId);

        if (!loan) {
            return res.status(404).json({ error: 'Empréstimo não encontrado' });
        }

        // Calcular multa se houver atraso
        const finePerDay = getFinePerDay();
        const fineData = await Fine.calculateFine(loanId, finePerDay);

        if (fineData) {
            await Fine.create({
                user_id: fineData.user_id,
                loan_id: loanId,
                valor: fineData.valor
            });
        }

        // Marcar como devolvido
        await Loan.returnLoan(loanId);

        // Verificar se há reservas pendentes
        const reservation = await Reservation.findPendingByBookId(loan.book_id);
        if (reservation) {
            await Reservation.markAsAvailable(reservation.id);

            // Enviar notificação de email ao utilizador
            try {
                const emailService = require('../services/emailService');
                const User = require('../models/User');
                const pool = require('../config/database');

                const user = await User.findById(reservation.user_id);

                // Verificar se já enviou notificação nas últimas 24h (evitar duplicados)
                const [existingNotification] = await pool.execute(
                    `SELECT id FROM email_notification_log
                     WHERE reservation_id = ? AND notification_type = 'reservation_available'
                     AND sent_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
                    [reservation.id]
                );

                if (existingNotification.length === 0) {
                    // Enviar email
                    await emailService.sendReservationAvailableEmail(
                        user.email,
                        user.nome,
                        loan.titulo,
                        user.language || 'pt'
                    );

                    // Registar no log de notificações
                    await pool.execute(
                        `INSERT INTO email_notification_log
                         (reservation_id, user_id, notification_type, email, status)
                         VALUES (?, ?, 'reservation_available', ?, 'sent')`,
                        [reservation.id, user.id, user.email]
                    );

                    console.log(`✅ Email de reserva disponível enviado: ${user.email}`);
                }
            } catch (emailError) {
                console.error('❌ Erro ao enviar email de reserva:', emailError);
                // Não falhar a devolução se email falhar
            }
        }

        res.json({
            message: 'Devolução registada com sucesso',
            multa: fineData ? fineData.valor : 0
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
router.get('/my-loans', authenticateToken, async (req, res) => {
    try {
        const loans = await Loan.findByUserId(req.user.id);
        res.json(loans);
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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const userId = req.user.id;

        // Buscar TODOS os empréstimos do utilizador (incluindo devolvidos)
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
             ORDER BY l.data_inicio DESC`,
            [userId]
        );

        // Calcular total e aplicar paginação
        const total = rows.length;
        const paginatedLoans = rows.slice(offset, offset + limit);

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
 * Renew a loan or create a renewal request
 * If pending reservations exist for the book, creates a reservation for the user
 * If no pending reservations, creates a pending renewal request for admin approval
 * @route PUT /loans/:id/renew
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.params.id - The ID of the loan to renew
 * @returns {200|201} Success response with new due date or renewal request created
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
        if (loan.estado !== 'activo') {
            return res.status(400).json({
                error: loan.estado === 'atrasado'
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

        // Check for pending reservations
        const [reservations] = await pool.execute(
            `SELECT COUNT(*) as count FROM reservation
             WHERE book_id = ? AND estado = 'pendente'`,
            [bookId]
        );

        const hasPendingReservations = reservations[0].count > 0;

        if (hasPendingReservations) {
            // CASE 1: Pending reservations exist
            // Create a reservation for the user at the last position
            try {
                const reservationId = await Reservation.create({
                    user_id: loan.user_id,
                    book_id: bookId
                });

                // Log audit
                await logAudit(loan.user_id, 'CREATE_RESERVATION_ON_RENEW', 'RESERVATION', reservationId, {
                    loan_id: loanId,
                    book_id: bookId,
                    book_title: loan.titulo,
                    reason: 'Created during renewal attempt due to pending reservations'
                });

                res.status(201).json({
                    message: 'Não foi possível renovar. Existem reservas pendentes para este livro. Uma reserva foi criada para si na última posição.',
                    type: 'reservation_created',
                    reservationId: reservationId
                });
            } catch (error) {
                // Check if it's a duplicate reservation error
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({
                        error: 'Já tem uma reserva pendente para este livro'
                    });
                }
                throw error;
            }
        } else {
            // CASE 2: No pending reservations
            // Create a renewal request instead of renewing immediately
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
        }

    } catch (error) {
        console.error('Erro ao processar renovação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
