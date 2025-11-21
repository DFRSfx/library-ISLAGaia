const express = require('express');
const { query, param, body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const PasswordReset = require('../models/PasswordReset');
const emailService = require('../services/emailService');
const db = require('../config/database');
const { logAudit } = require('../utils/auditLog');
const router = express.Router();

// Middleware para verificar se é admin
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
    }
    next();
};

// Middleware para verificar se é admin ou bibliotecário
const requireAdminOrLibrarian = (req, res, next) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'LIBRARIAN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas administradores e bibliotecários.' });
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

// Estatísticas de livros mais requisitados
router.get('/statistics/top-requested-books', authenticateToken, requireAdminOrLibrarian, [
    query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const limit = parseInt(req.query.limit) || 10;

        // Get most requested books (by reservations + loans)
        const [topRequestedRows] = await db.query(`
            SELECT
                b.id,
                b.codigo,
                b.titulo,
                b.tipo,
                b.stock,
                b.disponibilidade_status,
                b.imagens,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors,
                COALESCE(reservation_count, 0) as reservation_count,
                COALESCE(loan_count, 0) as loan_count,
                COALESCE(reservation_count, 0) + COALESCE(loan_count, 0) as total_requests,
                COALESCE(pending_reservations, 0) as pending_reservations
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as reservation_count
                FROM reservation
                GROUP BY book_id
            ) r ON b.id = r.book_id
            LEFT JOIN (
                SELECT b2.id as book_id, COUNT(*) as loan_count
                FROM books b2
                JOIN copy c ON b2.id = c.book_id
                JOIN loan l ON c.id = l.copy_id
                GROUP BY b2.id
            ) l ON b.id = l.book_id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as pending_reservations
                FROM reservation
                WHERE estado = 'pendente'
                GROUP BY book_id
            ) pr ON b.id = pr.book_id
            GROUP BY b.id, b.codigo, b.titulo, b.tipo, b.stock, b.disponibilidade_status,
                     b.imagens, reservation_count, loan_count, pending_reservations
            HAVING total_requests > 0
            ORDER BY total_requests DESC, pending_reservations DESC
            LIMIT ?
        `, [limit]);

        // Get books with high demand and low stock (warnings)
        const [highDemandLowStockRows] = await db.query(`
            SELECT
                b.id,
                b.codigo,
                b.titulo,
                b.tipo,
                b.stock,
                b.disponibilidade_status,
                b.imagens,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors,
                COALESCE(pr.pending_reservations, 0) as pending_reservations,
                COALESCE(out_of_stock_count, 0) as out_of_stock_count
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as pending_reservations
                FROM reservation
                WHERE estado = 'pendente'
                GROUP BY book_id
            ) pr ON b.id = pr.book_id
            LEFT JOIN (
                SELECT book_id, COUNT(*) as out_of_stock_count
                FROM reservation
                WHERE estado IN ('pendente', 'disponivel')
                  AND DATE(data_reserva) > DATE_SUB(CURDATE(), INTERVAL 90 DAY)
                GROUP BY book_id
            ) oos ON b.id = oos.book_id
            GROUP BY b.id, b.codigo, b.titulo, b.tipo, b.stock, b.disponibilidade_status,
                     b.imagens, pending_reservations, out_of_stock_count
            HAVING (pending_reservations > stock OR (stock = 0 AND out_of_stock_count > 3))
            ORDER BY pending_reservations DESC, out_of_stock_count DESC
            LIMIT 20
        `);

        // Process results to parse images
        const topRequested = topRequestedRows.map(book => ({
            ...book,
            authors: book.authors ? book.authors.split(', ') : [],
            imagens: book.imagens ? (typeof book.imagens === 'string' ? JSON.parse(book.imagens) : book.imagens) : [],
            reservation_count: parseInt(book.reservation_count),
            loan_count: parseInt(book.loan_count),
            total_requests: parseInt(book.total_requests),
            pending_reservations: parseInt(book.pending_reservations)
        }));

        const highDemandLowStock = highDemandLowStockRows.map(book => ({
            ...book,
            authors: book.authors ? book.authors.split(', ') : [],
            imagens: book.imagens ? (typeof book.imagens === 'string' ? JSON.parse(book.imagens) : book.imagens) : [],
            pending_reservations: parseInt(book.pending_reservations),
            out_of_stock_count: parseInt(book.out_of_stock_count),
            warning_level: book.pending_reservations > book.stock * 2 ? 'high' :
                          book.pending_reservations > book.stock ? 'medium' : 'low'
        }));

        res.json({
            topRequested,
            highDemandLowStock
        });
    } catch (error) {
        console.error('Erro ao buscar estatísticas de livros:', error);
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
                id, email, nome, role, 
                numero_interno as numero_estudante,
                phonenumber, estado, profile_img,
                created_at, updated_at
            FROM users
            WHERE 1=1
        `;

        const params = [];

        if (search) {
            query += ` AND (id = ? OR nome LIKE ? OR email LIKE ? OR numero_interno LIKE ?)`;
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
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').isLength({ min: 6 }),
    body('first_name').trim().notEmpty(),
    body('account_type').isIn(['student', 'teacher', 'professor', 'researcher', 'staff', 'admin']),
    body('student_number').optional().trim(),
    body('employee_number').optional().trim(),
    body('phonenumber').optional().trim(),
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

        // Verificar se numero_interno já existe (se fornecido)
        if (student_number) {
            const [existingStudent] = await db.query(
                'SELECT id FROM users WHERE numero_interno = ?',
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
            (email, password_hash, nome, role, numero_interno, phonenumber, estado, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                email,
                hashedPassword,
                first_name,
                role,
                student_number || null,
                phonenumber || null,
                estado
            ]
        );

        // Log de auditoria
        await logAudit(req.user.id, 'CREATE_USER', 'USER', result.insertId, {
            email: email,
            name: first_name,
            role: role,
            student_number: student_number,
            estado: estado
        });

        res.status(201).json({
            message: 'Utilizador criado com sucesso',
            userId: result.insertId
        });

    } catch (error) {
        console.error('Erro ao criar utilizador:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar utilizador (aceita numero_interno ou id)
router.put('/users/:identifier', authenticateToken, requireAdmin, [
    body('email').optional().isEmail(),
    body('nome').optional().trim(),
    body('role').optional().isIn(['STUDENT', 'LIBRARIAN', 'ADMIN']),
    body('numero_interno').optional().trim(),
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
        const { email, nome, role, numero_interno, phonenumber, estado, isActive } = req.body;

        // Primeiro, encontrar o usuário pelo numero_interno ou id
        let query = 'SELECT id, email, nome, numero_interno FROM users WHERE ';
        let params = [];

        if (isNaN(identifier)) {
            // É uma string com letras, procurar por numero_interno exato
            query += 'numero_interno = ?';
            params = [identifier];
        } else {
            // É numérico, tentar por numero_interno ou id
            query += '(numero_interno = ? OR id = ?)';
            params = [identifier, parseInt(identifier)];
        }

        // Verificar se o usuário existe
        const [existingUser] = await db.query(query, params);

        if (existingUser.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }

        const userId = existingUser[0].id;
        const previousUser = existingUser[0];

        // Construir query de atualização dinamicamente e preparar log de mudanças
        const updates = [];
        const updateParams = [];
        const changes = {};

        if (email !== undefined && email !== previousUser.email) {
            updates.push('email = ?');
            updateParams.push(email);
            changes.email = { from: previousUser.email, to: email };
        }
        if (nome !== undefined && nome !== previousUser.nome) {
            updates.push('nome = ?');
            updateParams.push(nome);
            changes.nome = { from: previousUser.nome, to: nome };
        }
        if (role !== undefined) {
            updates.push('role = ?');
            updateParams.push(role);
            changes.role = { to: role };
        }
        if (numero_interno !== undefined && numero_interno !== previousUser.numero_interno) {
            updates.push('numero_interno = ?');
            updateParams.push(numero_interno);
            changes.numero_interno = { from: previousUser.numero_interno, to: numero_interno };
        }
        if (phonenumber !== undefined) {
            updates.push('phonenumber = ?');
            updateParams.push(phonenumber);
            changes.phonenumber = { to: phonenumber };
        }
        if (estado !== undefined) {
            updates.push('estado = ?');
            updateParams.push(estado);
            changes.estado = { to: estado };
        }
        if (isActive !== undefined) {
            const newEstado = isActive ? 'activo' : 'suspenso';
            updates.push('estado = ?');
            updateParams.push(newEstado);
            changes.estado = { to: newEstado };
        }

        if (updates.length > 0) {
            updates.push('updated_at = NOW()');
            updateParams.push(userId);
            const updateQuery = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;

            await db.query(updateQuery, updateParams);

            // Log de auditoria
            const action = changes.estado ? 'SUSPEND_USER' : 'UPDATE_USER';
            await logAudit(req.user.id, action, 'USER', userId, {
                user_email: previousUser.email,
                user_name: previousUser.nome,
                changes: changes
            });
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

// Enviar email de recuperação de senha (aceita numero_interno ou id)
router.post('/users/:identifier/reset-password', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const identifier = req.params.identifier;
        const { language = 'pt' } = req.body;

        // Encontrar o usuário pelo numero_interno ou id
        let query = 'SELECT id, email, nome FROM users WHERE ';
        let params = [];

        if (isNaN(identifier)) {
            // É uma string com letras, procurar por numero_interno exato
            query += 'numero_interno = ?';
            params = [identifier];
        } else {
            // É numérico, tentar por numero_interno ou id
            query += '(numero_interno = ? OR id = ?)';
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

            // Log de auditoria
            await logAudit(req.user.id, 'RESET_PASSWORD_REQUEST', 'USER', user.id, {
                user_email: user.email,
                user_name: user.nome,
                requested_by_admin: true
            });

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
router.get('/loans', authenticateToken, requireAdminOrLibrarian, [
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

// Criar empréstimo
router.post('/loans', authenticateToken, requireAdminOrLibrarian, [
    body('user_id').isInt({ min: 1 }),
    body('resource_id').isInt({ min: 1 }),
    body('due_date').optional().isISO8601(),
    body('notes').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { user_id, resource_id, due_date, notes } = req.body;

        // Verificar se o usuário existe
        const [userResult] = await db.query(
            'SELECT id, nome FROM users WHERE id = ? AND estado = "activo"',
            [user_id]
        );

        if (userResult.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado ou inativo' });
        }

        // Verificar se o livro existe e tem stock
        const [bookResult] = await db.query(
            'SELECT id, titulo, stock FROM books WHERE id = ?',
            [resource_id]
        );

        if (bookResult.length === 0) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        const book = bookResult[0];

        // Verificar stock disponível
        if (book.stock <= 0) {
            return res.status(400).json({ error: 'Não há exemplares disponíveis em stock' });
        }

        // Buscar um exemplar disponível
        let [availableCopy] = await db.query(
            'SELECT id FROM copy WHERE book_id = ? AND ativo = TRUE LIMIT 1',
            [resource_id]
        );

        let copyId;

        // Se não existir exemplar disponível, criar um novo
        if (availableCopy.length === 0) {
            // Verificar se existe algum exemplar para este livro
            const [existingCopies] = await db.query(
                'SELECT COUNT(*) as count FROM copy WHERE book_id = ?',
                [resource_id]
            );

            // Criar um novo exemplar
            const copyNumber = existingCopies[0].count + 1;
            const codigoExemplar = `${resource_id}-${copyNumber}`;

            const [newCopy] = await db.query(
                `INSERT INTO copy (book_id, codigo_exemplar, localizacao_fisica, estado, ativo)
                 VALUES (?, ?, 'Biblioteca Principal', 'bom', TRUE)`,
                [resource_id, codigoExemplar]
            );
            copyId = newCopy.insertId;
        } else {
            copyId = availableCopy[0].id;
        }

        // Calcular data de devolução (15 dias padrão se não fornecida)
        let dueDateValue = due_date;
        if (!dueDateValue) {
            const defaultDueDate = new Date();
            defaultDueDate.setDate(defaultDueDate.getDate() + 15);
            dueDateValue = defaultDueDate.toISOString().split('T')[0];
        }

        // Criar empréstimo
        const [loanResult] = await db.query(
            `INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado)
             VALUES (?, ?, NOW(), ?, 'activo')`,
            [user_id, copyId, dueDateValue]
        );

        // Marcar exemplar como indisponível
        await db.query(
            'UPDATE copy SET ativo = FALSE WHERE id = ?',
            [copyId]
        );

        // Decrementar stock e atualizar status do livro
        await db.query(
            'UPDATE books SET stock = stock - 1, disponibilidade_status = IF(stock - 1 = 0, "emprestado", "disponivel") WHERE id = ?',
            [resource_id]
        );

        // Log de auditoria
        await logAudit(req.user.id, 'CREATE_LOAN', 'LOAN', loanResult.insertId, {
            user_id: user_id,
            user_name: userResult[0].nome,
            book_id: resource_id,
            book_title: book.titulo,
            copy_id: copyId,
            due_date: dueDateValue,
            notes: notes
        });

        res.status(201).json({
            message: 'Empréstimo criado com sucesso',
            loanId: loanResult.insertId,
            dueDate: dueDateValue
        });

    } catch (error) {
        console.error('Erro ao criar empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor', details: error.message });
    }
});

// Devolver empréstimo
router.post('/loans/:id/return', authenticateToken, requireAdminOrLibrarian, [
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

        // Incrementar stock e atualizar status do livro
        await db.query(`
            UPDATE books
            SET stock = stock + 1,
                disponibilidade_status = 'disponivel'
            WHERE id = ?
        `, [loan.book_id]);

        // Log de auditoria
        await logAudit(req.user.id, 'RETURN_LOAN', 'LOAN', loanId, {
            user_id: loan.user_id,
            book_id: loan.book_id,
            book_title: loan.titulo,
            loan_date: loan.data_inicio,
            return_date: new Date().toISOString()
        });

        res.json({ message: 'Empréstimo devolvido com sucesso' });
    } catch (error) {
        console.error('Erro ao devolver empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// GET /api/admin/audit-logs - Buscar logs de auditoria
router.get('/audit-logs', authenticateToken, requireAdminOrLibrarian, async (req, res) => {
    try {
        const { page = 1, limit = 50, action, userId, targetType, startDate, endDate } = req.query;
        const offset = (page - 1) * limit;

        // Construir query base
        let whereConditions = [];
        let queryParams = [];

        if (action) {
            whereConditions.push('action LIKE ?');
            queryParams.push(`%${action}%`);
        }

        if (userId) {
            whereConditions.push('user_id = ?');
            queryParams.push(userId);
        }

        if (targetType) {
            whereConditions.push('target_type = ?');
            queryParams.push(targetType);
        }

        if (startDate) {
            whereConditions.push('created_at >= ?');
            queryParams.push(startDate);
        }

        if (endDate) {
            whereConditions.push('created_at <= ?');
            queryParams.push(endDate);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Buscar logs com informações do utilizador
        const [logs] = await db.query(`
            SELECT
                al.id,
                al.user_id,
                u.nome as user_name,
                u.email as user_email,
                al.action,
                al.target_type,
                al.target_id,
                al.meta,
                al.created_at
            FROM audit_log al
            LEFT JOIN users u ON al.user_id = u.id
            ${whereClause}
            ORDER BY al.created_at DESC
            LIMIT ? OFFSET ?
        `, [...queryParams, parseInt(limit), parseInt(offset)]);

        // Contar total de logs para paginação
        const [countResult] = await db.query(`
            SELECT COUNT(*) as total
            FROM audit_log al
            ${whereClause}
        `, queryParams);

        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        // Processar meta (JSON) para cada log
        const processedLogs = logs.map(log => {
            let parsedMeta = null;
            if (log.meta) {
                try {
                    parsedMeta = JSON.parse(log.meta);
                } catch (e) {
                    parsedMeta = log.meta;
                }
            }

            return {
                ...log,
                meta: parsedMeta
            };
        });

        res.json({
            data: processedLogs,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages
            }
        });
    } catch (error) {
        console.error('Erro ao buscar audit logs:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
