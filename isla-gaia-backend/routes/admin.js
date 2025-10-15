const express = require('express');
const { query, param, body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const db = require('../config/database');
const router = express.Router();

// Middleware para verificar se é admin
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
    }
    next();
};

// Dashboard - Estatísticas gerais
router.get('/dashboard', authenticateToken, requireAdmin, async (req, res) => {
    try {
        // Contar utilizadores por tipo
        const [userStatsRows] = await db.query(`
            SELECT role, COUNT(*) as count
            FROM users
            WHERE estado = 'activo'
            GROUP BY role
        `);

        const users = {
            student: 0,
            teacher: 0,
            researcher: 0,
            staff: 0,
            admin: 0
        };

        userStatsRows.forEach(row => {
            if (row && row.role) {
                const role = row.role.toLowerCase();
                if (users.hasOwnProperty(role)) {
                    users[role] = parseInt(row.count);
                }
            }
        });

        // Contar recursos por tipo
        const [resourceStatsRows] = await db.query(`
            SELECT tipo, COUNT(*) as count
            FROM books
            GROUP BY tipo
        `);

        const resources = {
            book: 0,
            article: 0,
            thesis: 0,
            ebook: 0,
            multimedia: 0,
            document: 0
        };

        resourceStatsRows.forEach(row => {
            if (row && row.tipo) {
                const type = row.tipo.toLowerCase();
                if (resources.hasOwnProperty(type)) {
                    resources[type] = parseInt(row.count);
                }
            }
        });

        // Empréstimos ativos e em atraso
        const [loanStatsRows] = await db.query(`
            SELECT
                SUM(CASE WHEN estado = 'activo' THEN 1 ELSE 0 END) as active_loans,
                SUM(CASE WHEN estado = 'atrasado' THEN 1 ELSE 0 END) as overdue_loans,
                SUM(CASE WHEN estado IN ('activo', 'atrasado') THEN 1 ELSE 0 END) as total_active
            FROM loan
        `);

        const activeLoans = loanStatsRows.length > 0 ? parseInt(loanStatsRows[0].total_active) || 0 : 0;
        const overdueLoans = loanStatsRows.length > 0 ? parseInt(loanStatsRows[0].overdue_loans) || 0 : 0;

        // Reservas ativas
        const [reservationStatsRows] = await db.query(`
            SELECT COUNT(*) as count
            FROM reservation
            WHERE estado = 'pendente'
        `);

        const activeReservations = reservationStatsRows.length > 0 ? parseInt(reservationStatsRows[0].count) || 0 : 0;

        // Atividade recente (últimos 30 dias)
        const [activityStatsRows] = await db.query(`
            SELECT
                DATE(data_inicio) as date,
                COUNT(*) as count
            FROM loan
            WHERE data_inicio >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY DATE(data_inicio)
            ORDER BY date DESC
            LIMIT 30
        `);

        const recentActivity = activityStatsRows.map(row => ({
            date: row.date,
            count: parseInt(row.count)
        }));

        res.json({
            users,
            resources,
            activeLoans,
            overdueLoans,
            activeReservations,
            recentActivity
        });
    } catch (error) {
        console.error('Erro ao buscar estatísticas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar utilizadores com paginação e filtros
router.get('/users', authenticateToken, requireAdmin, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('accountType').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';
        const accountType = req.query.accountType || '';

        let query = `
            SELECT
                id, email, nome as first_name, '' as last_name,
                role as account_type, numero_estudante as student_number,
                NULL as phone, NULL as course,
                IF(estado = 'activo', 1, 0) as is_active, 0 as email_verified,
                created_at, updated_at as last_login
            FROM users
            WHERE 1=1
        `;

        const params = [];

        if (search) {
            query += ` AND (nome LIKE ? OR email LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }

        if (accountType) {
            query += ` AND role = ?`;
            params.push(accountType.toUpperCase());
        }

        // Contar total
        const countQuery = `SELECT COUNT(*) as count FROM (${query}) as count_query`;
        const [countResult] = await db.query(countQuery, params);
        const total = parseInt(countResult[0].count);

        // Adicionar ordenação e paginação
        query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [result] = await db.query(query, params);

        res.json({
            data: result,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao listar utilizadores:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar utilizador
router.put('/users/:id', authenticateToken, requireAdmin, [
    param('id').isInt(),
    body('isActive').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const { isActive } = req.body;

        if (isActive !== undefined) {
            const estado = isActive ? 'activo' : 'suspenso';
            await db.query(
                'UPDATE users SET estado = ? WHERE id = ?',
                [estado, userId]
            );
        }

        res.json({ message: 'Utilizador atualizado com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar utilizador:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar empréstimos com paginação e filtros
router.get('/loans', authenticateToken, requireAdmin, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().trim(),
    query('userId').optional().isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const status = req.query.status || '';
        const userId = req.query.userId || '';

        let query = `
            SELECT
                l.id,
                l.data_inicio as loan_date,
                l.data_fim_prevista as due_date,
                l.data_devolucao as return_date,
                0 as renewal_count,
                3 as max_renewals,
                l.estado as status,
                NULL as notes,
                u.nome as first_name,
                '' as last_name,
                u.email,
                u.role as account_type,
                b.titulo as title,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors,
                b.tipo as resource_type,
                u.nome as created_by_name
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN copy c ON l.copy_id = c.id
            JOIN books b ON c.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            WHERE 1=1
        `;

        const params = [];

        if (status) {
            // Map frontend status to database estado
            let dbEstado = status;
            if (status === 'active') dbEstado = 'activo';
            if (status === 'overdue') dbEstado = 'atrasado';
            if (status === 'returned') dbEstado = 'devolvido';

            query += ` AND l.estado = ?`;
            params.push(dbEstado);
        }

        if (userId) {
            query += ` AND l.user_id = ?`;
            params.push(userId);
        }

        query += ` GROUP BY l.id, l.data_inicio, l.data_fim_prevista, l.data_devolucao, l.estado,
                   u.nome, u.email, u.role, b.titulo, b.tipo`;

        // Contar total
        const countQuery = `SELECT COUNT(*) as count FROM (${query}) as count_query`;
        const [countResult] = await db.query(countQuery, params);
        const total = parseInt(countResult[0].count);

        // Adicionar ordenação e paginação
        query += ` ORDER BY l.data_inicio DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [result] = await db.query(query, params);

        // Processar dados para o frontend
        const loans = result.map(loan => ({
            ...loan,
            status: loan.status === 'activo' ? 'active' :
                    loan.status === 'atrasado' ? 'overdue' :
                    loan.status === 'devolvido' ? 'returned' : loan.status,
            authors: loan.authors ? loan.authors.split(', ') : []
        }));

        res.json({
            data: loans,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao listar empréstimos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Devolver empréstimo
router.post('/loans/:id/return', authenticateToken, requireAdmin, [
    param('id').isInt(),
    body('notes').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const loanId = req.params.id;
        const { notes } = req.body;

        // Buscar empréstimo
        const [loanResult] = await db.query(
            'SELECT l.*, c.book_id FROM loan l JOIN copy c ON l.copy_id = c.id WHERE l.id = ?',
            [loanId]
        );

        if (loanResult.length === 0) {
            return res.status(404).json({ error: 'Empréstimo não encontrado' });
        }

        const loan = loanResult[0];

        if (loan.estado === 'devolvido') {
            return res.status(400).json({ error: 'Empréstimo já foi devolvido' });
        }

        // Atualizar empréstimo
        await db.query(`
            UPDATE loan
            SET estado = 'devolvido',
                data_devolucao = NOW()
            WHERE id = ?
        `, [loanId]);

        // Atualizar disponibilidade do exemplar
        await db.query(`
            UPDATE copy
            SET ativo = TRUE
            WHERE id = ?
        `, [loan.copy_id]);

        // Atualizar status do livro se necessário
        await db.query(`
            UPDATE books b
            SET disponibilidade_status = 'disponivel'
            WHERE b.id = ?
            AND NOT EXISTS (
                SELECT 1 FROM loan l2
                JOIN copy c2 ON l2.copy_id = c2.id
                WHERE c2.book_id = b.id
                AND l2.estado IN ('activo', 'atrasado')
            )
        `, [loan.book_id]);

        res.json({ message: 'Empréstimo devolvido com sucesso' });
    } catch (error) {
        console.error('Erro ao devolver empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
