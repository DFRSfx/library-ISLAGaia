const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Loan = require('../models/Loan');
const Reservation = require('../models/Reservation');
const Fine = require('../models/Fine');
const User = require('../models/User');
const pool = require('../config/database');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const router = express.Router();

// Criar empréstimo (bibliotecário)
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

        const limits = {
            STUDENT: 5,
            LIBRARIAN: 10,
            ADMIN: 10
        };

        if (activeLoans >= (limits[user.role] || 5)) {
            return res.status(400).json({ error: 'Limite de empréstimos atingido' });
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

// Registar devolução (bibliotecário)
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
        const finePerDay = parseFloat(process.env.FINE_PER_DAY) || 0.50;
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
            // TODO: Enviar notificação ao utilizador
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

// Listar empréstimos do utilizador
router.get('/my-loans', authenticateToken, async (req, res) => {
    try {
        const loans = await Loan.findByUserId(req.user.id);
        res.json(loans);
    } catch (error) {
        console.error('Erro ao buscar empréstimos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Histórico de empréstimos com paginação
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

module.exports = router;
