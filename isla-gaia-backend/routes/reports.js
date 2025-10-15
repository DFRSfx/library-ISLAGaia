const express = require('express');
const Loan = require('../models/Loan');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const router = express.Router();

// Relatório de empréstimos atrasados
router.get('/overdue', authenticateToken, requireLibrarian, async (req, res) => {
    try {
        const overdueLoans = await Loan.getOverdueLoans();
        res.json(overdueLoans);
    } catch (error) {
        console.error('Erro ao gerar relatório:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
