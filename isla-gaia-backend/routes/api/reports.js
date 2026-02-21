const express = require('express');
const Loan = require('../../models/Loan');
const { authenticateToken, requireLibrarian } = require('../../middleware/auth');
const router = express.Router();

/**
 * Generates a report of all overdue loans
 * Returns loans that have passed their expected return date without being returned
 * Only librarians and admins can access this report
 * @route GET /reports/overdue
 * @middleware authenticateToken - Verifies JWT token
 * @middleware requireLibrarian - Ensures user has librarian or admin role
 * @returns {200} Array of overdue loans with user and book details
 * @returns {500} Internal server error
 */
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
