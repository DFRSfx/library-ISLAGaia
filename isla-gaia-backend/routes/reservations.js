const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Reservation = require('../models/Reservation');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// Criar reserva
router.post('/', authenticateToken, [
    body('book_id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { book_id } = req.body;

        const reservationId = await Reservation.create({
            user_id: req.user.id,
            book_id
        });

        res.status(201).json({
            message: 'Reserva criada com sucesso',
            id: reservationId
        });
    } catch (error) {
        console.error('Erro ao criar reserva:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Cancelar reserva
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

// Listar reservas do utilizador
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
