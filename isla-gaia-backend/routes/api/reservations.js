const express = require('express');
const { body, param, validationResult } = require('express-validator');
const pool = require('../../config/database');
const Reservation = require('../../models/Reservation');
const { authenticateToken } = require('../../middleware/auth');
const { RESERVATION_STATUS, STATUS_DB_TO_API, STATUS_API_TO_DB } = require('../../constants/status');
const router = express.Router();

/**
 * Creates a new reservation for a book
 * Allows authenticated users to reserve a book when no copies are currently available
 * @route POST /reservations
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.body.book_id - The ID of the book to reserve
 * @returns {201} Success response with reservation ID
 * @returns {400} Validation error
 * @returns {500} Internal server error
 */
router.post('/', authenticateToken, [
    body('book_id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { book_id } = req.body;
        const user_id = req.user.id;

        // VALIDAÇÃO 1: Verificar se utilizador já tem uma reserva pendente para este livro
        const isDuplicate = await Reservation.checkDuplicateReservation(user_id, book_id);
        if (isDuplicate) {
            return res.status(400).json({
                error: 'Já tem uma reserva pendente para este livro'
            });
        }

        // VALIDAÇÃO 2: Verificar se livro tem stock disponível (não pode reservar se tem stock)
        const { hasStock, stock } = await Reservation.checkBookAvailability(book_id);
        if (hasStock) {
            return res.status(400).json({
                error: 'Este livro está disponível. Não é necessário reservar.',
                stock: stock
            });
        }

        const reservationId = await Reservation.create({
            user_id,
            book_id
        });

        res.status(201).json({
            message: 'Reserva criada com sucesso',
            id: reservationId
        });
    } catch (error) {
        console.error('Erro ao criar reserva:', error);

        // Capturar erro de constraint UNIQUE (duplicação via DB)
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                error: 'Já tem uma reserva pendente para este livro'
            });
        }

        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Cancels an existing reservation
 * Users can only cancel their own reservations
 * @route PUT /reservations/:id/cancel
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.params.id - The ID of the reservation to cancel
 * @returns {200} Success message confirming cancellation
 * @returns {400} Validation error
 * @returns {403} Permission denied - user doesn't own the reservation
 * @returns {404} Reservation not found
 * @returns {500} Internal server error
 */
router.put('/:id/cancel', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const reservationId = req.params.id;
        const reservation = await Reservation.findById(reservationId);

        if (!reservation) {
            return res.status(404).json({ error: 'Reserva não encontrada' });
        }

        if (reservation.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        await Reservation.cancel(reservationId);

        res.json({ message: 'Reserva cancelada com sucesso' });
    } catch (error) {
        console.error('Erro ao cancelar reserva:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Lists all reservations for the authenticated user
 * Returns all reservations (pending, available, cancelled) for the current user
 * @route GET /reservations/my-reservations
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @returns {200} Array of user's reservations with book details
 * @returns {500} Internal server error
 */
/**
 * Retrieves user's active reservations (my-reservations endpoint)
 * Shows pending and available reservations with pagination
 * @route GET /reservations/my-reservations
 */
router.get('/my-reservations', authenticateToken, async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
        const offset = (page - 1) * limit;

        // Get total count first
        const [countResult] = await pool.execute(
            `SELECT COUNT(*) as count FROM reservation
             WHERE user_id = ? AND estado IN ('${RESERVATION_STATUS.PENDING}', 'disponivel')`,
            [req.user.id]
        );
        const total = countResult[0]?.count || 0;

        // Early return if no reservations
        if (total === 0) {
            return res.json({
                data: [],
                pagination: { page, limit, total: 0, totalPages: 0 }
            });
        }

        // Fetch paginated reservations
        const [rows] = await pool.execute(
            `SELECT r.*, b.titulo, b.tipo,
                    GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') as autores,
                    (SELECT COUNT(*) + 1 FROM reservation r2
                     WHERE r2.book_id = r.book_id
                     AND r2.estado IN ('${RESERVATION_STATUS.PENDING}', 'disponivel')
                     AND r2.data_reserva < r.data_reserva) as position
             FROM reservation r
             INNER JOIN books b ON r.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE r.user_id = ? AND r.estado IN ('${RESERVATION_STATUS.PENDING}', 'disponivel')
             GROUP BY r.id, b.titulo, b.tipo
             ORDER BY r.data_reserva ASC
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
        console.error('Erro ao buscar reservas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Resend notification for an available reservation
 * Allows users to manually resend the availability notification email
 * Useful if the initial email was not received
 * @route POST /reservations/:id/resend-notification
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.params.id - The ID of the reservation
 * @returns {200} Notification sent successfully or already sent today
 * @returns {400} Reservation is not in 'disponivel' state
 * @returns {403} Permission denied - user doesn't own the reservation
 * @returns {404} Reservation not found
 * @returns {500} Internal server error
 */
router.post('/:id/resend-notification', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const reservationId = req.params.id;
        const reservation = await Reservation.findById(reservationId);

        if (!reservation) {
            return res.status(404).json({ error: 'Reserva não encontrada' });
        }

        // Check ownership
        if (reservation.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        // Only available reservations can have notification resent
        if (reservation.estado !== 'disponivel') {
            return res.status(400).json({
                error: `Não é possível reenviar notificação para reserva no estado '${reservation.estado}'. Apenas reservas disponíveis podem ter a notificação reenviada.`
            });
        }

        try {
            const emailService = require('../../services/emailService');
            const User = require('../../models/User');
            const pool = require('../../config/database');

            const user = await User.findById(reservation.user_id);

            // Check if notification was already sent today
            const [existingNotification] = await pool.execute(
                `SELECT id FROM email_notification_log
                 WHERE reservation_id = ? AND notification_type = 'reservation_available'
                 AND DATE(sent_at) = CURDATE()`,
                [reservationId]
            );

            if (existingNotification.length > 0) {
                return res.json({
                    message: 'A notificação já foi enviada hoje. Tente novamente amanhã se não a recebeu.',
                    alreadySent: true
                });
            }

            // Send email
            const emailResult = await emailService.sendReservationAvailableEmail(
                user.email,
                user.nome,
                reservation.titulo,
                user.language || 'pt'
            );

            if (emailResult.success) {
                // Log the notification
                await pool.execute(
                    `INSERT INTO email_notification_log
                     (reservation_id, user_id, notification_type, email, status, sent_at)
                     VALUES (?, ?, 'reservation_available', ?, 'sent', NOW())`,
                    [reservationId, user.id, user.email]
                );

                console.log(`✅ Notificação reenviada: ${user.email} (Reserva: ${reservationId})`);

                return res.json({
                    message: 'Notificação reenviada com sucesso',
                    email: user.email
                });
            } else {
                // Log failed attempt
                await pool.execute(
                    `INSERT INTO email_notification_log
                     (reservation_id, user_id, notification_type, email, status, sent_at)
                     VALUES (?, ?, 'reservation_available', ?, 'failed', NOW())`,
                    [reservationId, user.id, user.email]
                );

                console.error(`❌ Falha ao reenviar notificação para ${user.email}: ${emailResult.error}`);

                return res.status(500).json({
                    error: 'Falha ao enviar notificação. Tente novamente mais tarde.'
                });
            }
        } catch (error) {
            console.error(`Erro ao reenviar notificação de reserva ${reservationId}:`, error.message);
            res.status(500).json({ error: 'Erro interno do servidor' });
        }
    } catch (error) {
        console.error('Erro ao processar reenviamento de notificação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
