const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const RenewalRequest = require('../../models/RenewalRequest');
const Loan = require('../../models/Loan');
const pool = require('../../config/database');
const { authenticateToken, requireLibrarian } = require('../../middleware/auth');
const { logAudit } = require('../../utils/auditLog');
const { LOAN_STATUS, RENEWAL_REQUEST_STATUS, RESERVATION_STATUS } = require('../../constants/status');
const router = express.Router();

// Alias for backward compatibility
const requireAdminOrLibrarian = requireLibrarian;

/**
 * POST /renewal-requests - Create a new renewal request
 * Called when user tries to renew a loan but no reservations exist
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.body.loan_id - The ID of the loan to renew
 * @returns {201} Success response with renewal request ID
 * @returns {400} Validation error or business logic error
 * @returns {500} Internal server error
 */
router.post('/', authenticateToken, [
    body('loan_id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { loan_id } = req.body;
        const user_id = req.user.id;

        // Get the loan details
        const loan = await Loan.findById(loan_id);
        if (!loan) {
            return res.status(404).json({ error: 'Empréstimo não encontrado' });
        }

        // Verify the loan belongs to the current user
        if (loan.user_id !== user_id) {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        // Check if loan is still active
        if (loan.estado !== LOAN_STATUS.ACTIVE) {
            return res.status(400).json({ error: 'O empréstimo não está ativo' });
        }

        // Check if there's already a pending renewal request for this loan
        const existingRequest = await RenewalRequest.hasPendingRequest(loan_id);
        if (existingRequest) {
            return res.status(400).json({
                error: 'Já existe um pedido de renovação pendente para este empréstimo'
            });
        }

        // Create the renewal request
        const requestId = await RenewalRequest.create({
            loan_id,
            user_id,
            book_id: loan.book_id
        });

        // Log audit
        await logAudit(user_id, 'CREATE_RENEWAL_REQUEST', 'RENEWAL_REQUEST', requestId, {
            loan_id,
            book_id: loan.book_id,
            book_title: loan.titulo
        });

        res.status(201).json({
            message: 'Pedido de renovação criado com sucesso',
            id: requestId
        });
    } catch (error) {
        console.error('Erro ao criar pedido de renovação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /renewal-requests/admin/pending - Get all pending renewal requests
 * Admin/Librarian only endpoint to view pending requests
 * @middleware authenticateToken, requireAdminOrLibrarian
 * @param {number} req.query.limit - Pagination limit (default: 50)
 * @param {number} req.query.offset - Pagination offset (default: 0)
 * @returns {200} Array of pending renewal requests with details
 * @returns {403} Access denied
 * @returns {500} Internal server error
 */
router.get('/admin/pending', authenticateToken, requireAdminOrLibrarian, [
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;

        const requests = await RenewalRequest.findPending({ limit, offset });
        const count = await RenewalRequest.countPending();

        res.json({
            data: requests,
            total: count,
            limit,
            offset
        });
    } catch (error) {
        console.error('Erro ao buscar pedidos de renovação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /renewal-requests/:id - Get renewal request details
 * Admin/Librarian only endpoint
 * @middleware authenticateToken, requireAdminOrLibrarian
 * @param {number} req.params.id - The ID of the renewal request
 * @returns {200} Renewal request details
 * @returns {403} Access denied
 * @returns {404} Renewal request not found
 * @returns {500} Internal server error
 */
router.get('/:id', authenticateToken, requireAdminOrLibrarian, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const request = await RenewalRequest.findById(req.params.id);
        if (!request) {
            return res.status(404).json({ error: 'Pedido de renovação não encontrado' });
        }

        res.json(request);
    } catch (error) {
        console.error('Erro ao buscar pedido de renovação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /renewal-requests/:id/approve - Approve a renewal request
 * Admin/Librarian approves the renewal and updates the loan
 * @middleware authenticateToken, requireAdminOrLibrarian
 * @param {number} req.params.id - The ID of the renewal request
 * @returns {200} Success message and updated loan details
 * @returns {403} Access denied
 * @returns {404} Renewal request not found
 * @returns {409} Loan cannot be renewed (max renewals reached, etc.)
 * @returns {500} Internal server error
 */
router.put('/:id/approve', authenticateToken, requireAdminOrLibrarian, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const requestId = req.params.id;
        const request = await RenewalRequest.findById(requestId);

        if (!request) {
            return res.status(404).json({ error: 'Pedido de renovação não encontrado' });
        }

        if (request.status !== RENEWAL_REQUEST_STATUS.PENDING) {
            return res.status(400).json({
                error: 'Este pedido de renovação já foi processado'
            });
        }

        // Approve the renewal request
        await RenewalRequest.approve(requestId, req.user.id);

        // Get the loan and renew it
        const loan = await Loan.findById(request.loan_id);
        if (!loan) {
            return res.status(404).json({ error: 'Empréstimo não encontrado' });
        }

        // Attempt to renew the loan
        try {
            const renewalResult = await Loan.renewLoan(request.loan_id);

            if (!renewalResult.success) {
                // Check if failure is due to pending reservations
                if (renewalResult.error && renewalResult.error.includes('reservas pendentes')) {
                    // Add user to reservation queue (FIFO) if not already reserved
                    try {
                        const Reservation = require('../../models/Reservation');

                        // Check if user already has a reservation for this book
                        const existingReservation = await pool.execute(
                            `SELECT id FROM reservation WHERE user_id = ? AND book_id = ? AND estado IN ('${RESERVATION_STATUS.PENDING}', 'disponivel')`,
                            [request.user_id, request.book_id]
                        );

                        let reservationId;
                        if (existingReservation[0].length > 0) {
                            // User already has a reservation, use existing
                            reservationId = existingReservation[0][0].id;
                        } else {
                            // Create new reservation
                            reservationId = await Reservation.create({
                                user_id: request.user_id,
                                book_id: request.book_id
                            });
                        }

                        // Reject the renewal request
                        await pool.execute(
                            `UPDATE renewal_request SET status = 'recusado', reason = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?`,
                            ['Livro tem reservas pendentes. Utilizador adicionado/mantido na fila de espera.', req.user.id, requestId]
                        );

                        // Log audit
                        await logAudit(req.user.id, 'RENEWAL_REQUEST_QUEUED', 'RENEWAL_REQUEST', requestId, {
                            loan_id: request.loan_id,
                            user_id: request.user_id,
                            book_id: request.book_id,
                            reservation_id: reservationId,
                            reason: 'Livro tem reservas pendentes'
                        });

                        return res.json({
                            message: 'Renovação recusada. Utilizador adicionado à fila de espera do livro.',
                            reservation_id: reservationId,
                            type: 'added_to_queue'
                        });
                    } catch (queueError) {
                        console.error('Erro ao adicionar utilizador à fila:', queueError);
                        await pool.execute(
                            `UPDATE renewal_request SET status = '${RENEWAL_REQUEST_STATUS.PENDING}', reviewed_by = NULL, reviewed_at = NULL WHERE id = ?`,
                            [requestId]
                        );
                        return res.status(409).json({
                            error: 'Falha ao processar pedido de renovação'
                        });
                    }
                }

                // For other renewal errors, revert the approval status
                await pool.execute(
                    `UPDATE renewal_request SET status = '${RENEWAL_REQUEST_STATUS.PENDING}', reviewed_by = NULL, reviewed_at = NULL WHERE id = ?`,
                    [requestId]
                );
                console.error('Erro ao renovar empréstimo após aprovação:', renewalResult.error);
                return res.status(409).json({
                    error: renewalResult.error || 'Não foi possível renovar o empréstimo'
                });
            }

            // Log audit
            await logAudit(req.user.id, 'APPROVE_RENEWAL_REQUEST', 'RENEWAL_REQUEST', requestId, {
                loan_id: request.loan_id,
                user_id: request.user_id,
                user_name: request.user_nome,
                book_id: request.book_id,
                book_title: request.titulo,
                new_due_date: renewalResult.newDueDate
            });

            res.json({
                message: 'Pedido de renovação aprovado com sucesso',
                loan_id: request.loan_id,
                new_due_date: renewalResult.newDueDate
            });
        } catch (renewError) {
            // If renewal fails, revert the approval status
            await pool.execute(
                `UPDATE renewal_request SET status = '${RENEWAL_REQUEST_STATUS.PENDING}', reviewed_by = NULL, reviewed_at = NULL WHERE id = ?`,
                [requestId]
            );
            console.error('Erro ao renovar empréstimo após aprovação:', renewError);
            return res.status(409).json({
                error: renewError.message || 'Não foi possível renovar o empréstimo'
            });
        }
    } catch (error) {
        console.error('Erro ao aprovar pedido de renovação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /renewal-requests/:id/reject - Reject a renewal request
 * Admin/Librarian rejects the renewal with a reason
 * @middleware authenticateToken, requireAdminOrLibrarian
 * @param {number} req.params.id - The ID of the renewal request
 * @param {string} req.body.reason - Reason for rejection
 * @returns {200} Success message confirming rejection
 * @returns {400} Validation error
 * @returns {403} Access denied
 * @returns {404} Renewal request not found
 * @returns {500} Internal server error
 */
router.put('/:id/reject', authenticateToken, requireAdminOrLibrarian, [
    param('id').isInt(),
    body('reason').trim().notEmpty().withMessage('Motivo é obrigatório')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const requestId = req.params.id;
        const { reason } = req.body;
        const request = await RenewalRequest.findById(requestId);

        if (!request) {
            return res.status(404).json({ error: 'Pedido de renovação não encontrado' });
        }

        if (request.status !== RENEWAL_REQUEST_STATUS.PENDING) {
            return res.status(400).json({
                error: 'Este pedido de renovação já foi processado'
            });
        }

        // Reject the renewal request
        await RenewalRequest.reject(requestId, req.user.id, reason);

        // Log audit
        await logAudit(req.user.id, 'REJECT_RENEWAL_REQUEST', 'RENEWAL_REQUEST', requestId, {
            loan_id: request.loan_id,
            user_id: request.user_id,
            user_name: request.user_nome,
            book_id: request.book_id,
            book_title: request.titulo,
            reason: reason
        });

        res.json({
            message: 'Pedido de renovação recusado com sucesso'
        });
    } catch (error) {
        console.error('Erro ao recusar pedido de renovação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
