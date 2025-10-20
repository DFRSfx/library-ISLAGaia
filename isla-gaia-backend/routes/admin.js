const express = require('express');
const { query, param, body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const PasswordReset = require('../models/PasswordReset');
const emailService = require('../services/emailService');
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
    query('accountType').optional().trim(),
    query('status').optional().trim()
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
        const status = req.query.status || '';

        let query = `
            SELECT
                id, email, nome, role, numero_estudante,
                departamento_id, phonenumber, estado,
                created_at, updated_at
            FROM users
            WHERE 1=1
        `;

        const params = [];

        if (search) {
            query += ` AND (id = ? OR nome LIKE ? OR email LIKE ? OR numero_estudante LIKE ?)`;
            // Try to parse search as int for ID search, otherwise use 0
            const searchId = !isNaN(search) ? parseInt(search) : 0;
            params.push(searchId, `%${search}%`, `%${search}%`, `%${search}%`);
        }

        if (accountType) {
            query += ` AND role = ?`;
            params.push(accountType.toUpperCase());
        }

        if (status) {
            query += ` AND estado = ?`;
            params.push(status);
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

// Criar novo utilizador
router.post('/users', authenticateToken, requireAdmin, [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('first_name').trim().notEmpty(),
    body('account_type').isIn(['student', 'teacher', 'researcher', 'staff', 'admin']),
    body('student_number').optional().trim(),
    body('employee_number').optional().trim(),
    body('phonenumber').optional().trim(),
    body('department').optional().trim(),
    body('course').optional().trim(),
    body('is_active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            email,
            password,
            first_name,
            account_type,
            student_number,
            employee_number,
            phonenumber,
            department,
            course,
            is_active = true
        } = req.body;

        // Verificar se o email já existe
        const [existingUsers] = await db.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'Email já está em uso' });
        }

        // Verificar se numero_estudante já existe (se fornecido)
        if (student_number) {
            const [existingStudent] = await db.query(
                'SELECT id FROM users WHERE numero_estudante = ?',
                [student_number]
            );

            if (existingStudent.length > 0) {
                return res.status(400).json({ error: 'Número de estudante já está em uso' });
            }
        }

        // Hash da senha
        const bcrypt = require('bcrypt');
        const hashedPassword = await bcrypt.hash(password, 10);

        // Criar utilizador
        const estado = is_active ? 'activo' : 'suspenso';
        const role = account_type.toUpperCase();

        const [result] = await db.query(
            `INSERT INTO users
            (email, password_hash, nome, role, numero_estudante, phonenumber, departamento_id, estado, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                email,
                hashedPassword,
                first_name,
                role,
                student_number || null,
                phonenumber || null,
                department || null,
                estado
            ]
        );

        res.status(201).json({
            message: 'Utilizador criado com sucesso',
            userId: result.insertId
        });

    } catch (error) {
        console.error('Erro ao criar utilizador:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar utilizador (aceita numero_estudante ou id)
router.put('/users/:identifier', authenticateToken, requireAdmin, [
    body('email').optional().isEmail(),
    body('nome').optional().trim(),
    body('role').optional().isIn(['STUDENT', 'LIBRARIAN', 'ADMIN']),
    body('numero_estudante').optional().trim(),
    body('phonenumber').optional(),
    body('estado').optional().isIn(['activo', 'suspenso']),
    body('isActive').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const identifier = req.params.identifier;
        const { email, nome, role, numero_estudante, phonenumber, estado, isActive } = req.body;

        // Primeiro, encontrar o usuário pelo numero_estudante ou id
        let query = 'SELECT id, email, nome, numero_estudante FROM users WHERE ';
        let params = [];

        if (isNaN(identifier)) {
            // É uma string com letras, procurar por numero_estudante exato
            query += 'numero_estudante = ?';
            params = [identifier];
        } else {
            // É numérico, tentar por numero_estudante ou id
            query += '(numero_estudante = ? OR id = ?)';
            params = [identifier, parseInt(identifier)];
        }

        // Verificar se o usuário existe
        const [existingUser] = await db.query(query, params);

        if (existingUser.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }

        const userId = existingUser[0].id;

        // Construir query de atualização dinamicamente
        const updates = [];
        const updateParams = [];

        if (email !== undefined) {
            updates.push('email = ?');
            updateParams.push(email);
        }
        if (nome !== undefined) {
            updates.push('nome = ?');
            updateParams.push(nome);
        }
        if (role !== undefined) {
            updates.push('role = ?');
            updateParams.push(role);
        }
        if (numero_estudante !== undefined) {
            updates.push('numero_estudante = ?');
            updateParams.push(numero_estudante);
        }
        if (phonenumber !== undefined) {
            updates.push('phonenumber = ?');
            updateParams.push(phonenumber);
        }
        if (estado !== undefined) {
            updates.push('estado = ?');
            updateParams.push(estado);
        }
        if (isActive !== undefined) {
            updates.push('estado = ?');
            updateParams.push(isActive ? 'activo' : 'suspenso');
        }

        if (updates.length > 0) {
            updates.push('updated_at = NOW()');
            updateParams.push(userId);
            const updateQuery = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
            
            await db.query(updateQuery, updateParams);
        }

        res.json({ message: 'Utilizador atualizado com sucesso' });
    } catch (error) {
        console.error('❌ Erro ao atualizar utilizador:', error);
        res.status(500).json({ 
            error: 'Erro interno do servidor',
            details: error.message 
        });
    }
});

// Enviar email de recuperação de senha (aceita numero_estudante ou id)
router.post('/users/:identifier/reset-password', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const identifier = req.params.identifier;
        const { language = 'pt' } = req.body;

        // Encontrar o usuário pelo numero_estudante ou id
        let query = 'SELECT id, email, nome FROM users WHERE ';
        let params = [];

        if (isNaN(identifier)) {
            // É uma string com letras, procurar por numero_estudante exato
            query += 'numero_estudante = ?';
            params = [identifier];
        } else {
            // É numérico, tentar por numero_estudante ou id
            query += '(numero_estudante = ? OR id = ?)';
            params = [identifier, parseInt(identifier)];
        }

        // Buscar o usuário
        const [users] = await db.query(query, params);

        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }

        const user = users[0];

        // Gerar token de reset
        const { token, expiresAt } = await PasswordReset.createToken(user.id, 15);

        // Enviar email
        try {
            await emailService.sendPasswordResetEmail(user.email, token, user.nome, language);
            console.log(`✅ Email de reset enviado para ${user.email} pelo admin`);

            res.json({
                success: true,
                message: 'Email de recuperação enviado com sucesso'
            });
        } catch (emailError) {
            console.error('Erro ao enviar email:', emailError);
            res.status(500).json({
                error: 'Erro ao enviar email de recuperação',
                details: emailError.message
            });
        }

    } catch (error) {
        console.error('Erro ao processar reset de senha:', error);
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
