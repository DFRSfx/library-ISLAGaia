const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Reservation = require('../models/Reservation');
const { authenticateToken } = require('../middleware/auth');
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
router.get('/my-reservations', authenticateToken, async (req, res) => {
    try {
        const reservations = await Reservation.findByUserId(req.user.id);
        res.json(reservations);
    } catch (error) {
        console.error('Erro ao buscar reservas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
