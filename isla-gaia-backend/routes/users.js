const express = require('express');
const { param, validationResult } = require('express-validator');
const Loan = require('../models/Loan');
const Fine = require('../models/Fine');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// Histórico de empréstimos do utilizador
router.get('/:id/loans', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        // Verificar se o utilizador está a aceder ao seu próprio histórico
        if (req.user.id !== parseInt(req.params.id) && req.user.role !== 'ADMIN' && req.user.role !== 'LIBRARIAN') {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        const loans = await Loan.findByUserId(req.params.id);
        res.json(loans);
    } catch (error) {
        console.error('Erro ao buscar histórico:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Multas pendentes do utilizador
router.get('/:id/fines', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        // Verificar se o utilizador está a aceder às suas próprias multas
        if (req.user.id !== parseInt(req.params.id) && req.user.role !== 'ADMIN' && req.user.role !== 'LIBRARIAN') {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        const fines = await Fine.findByUserId(req.params.id);
        const total = await Fine.getTotalByUserId(req.params.id);

        res.json({
            multas: fines,
            total
        });
    } catch (error) {
        console.error('Erro ao buscar multas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
