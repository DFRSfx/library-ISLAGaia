const express = require('express');
const { query, validationResult } = require('express-validator');
const router = express.Router();

// Reports routes for ISLA Gaia Library System

// Dashboard statistics (librarian only)
router.get('/dashboard', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, async (req, res) => {
    try {
        // Get overall statistics
        const [stats] = await req.db.execute(`
            SELECT 
                (SELECT COUNT(*) FROM books) as total_books,
                (SELECT COUNT(*) FROM books WHERE digital_only = FALSE) as physical_books,
                (SELECT COUNT(*) FROM books WHERE digital_only = TRUE) as digital_books,
                (SELECT COUNT(*) FROM copy WHERE ativo = TRUE) as total_copies,
                (SELECT COUNT(*) FROM copy WHERE ativo = TRUE AND estado = 'bom') as available_copies,
                (SELECT COUNT(*) FROM users WHERE estado = 'activo') as active_users,
                (SELECT COUNT(*) FROM users WHERE estado = 'activo' AND role = 'STUDENT') as students,
                (SELECT COUNT(*) FROM users WHERE estado = 'activo' AND role = 'TEACHER') as teachers,
                (SELECT COUNT(*) FROM loan WHERE estado IN ('activo', 'atrasado', 'renovado')) as active_loans,
                (SELECT COUNT(*) FROM loan WHERE estado = 'atrasado') as overdue_loans,
                (SELECT COUNT(*) FROM reservation WHERE estado = 'pendente') as active_reservations,
                (SELECT COUNT(*) FROM fine WHERE pago = FALSE) as unpaid_fines,
                (SELECT COALESCE(SUM(valor), 0) FROM fine WHERE pago = FALSE) as total_unpaid_amount
        `);

        // Get recent activity (last 7 days)
        const [recentActivity] = await req.db.execute(`
            SELECT 
                'loan' as activity_type,
                l.id as activity_id,
                l.user_id,
                u.nome as user_name,
                CONCAT('Empréstimo: ', b.titulo) as description,
                l.data_inicio as activity_date
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            WHERE l.data_inicio >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)

            UNION ALL

            SELECT 
                'return' as activity_type,
                l.id as activity_id,
                l.user_id,
                u.nome as user_name,
                CONCAT('Devolução: ', b.titulo) as description,
                l.data_devolucao as activity_date
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            WHERE l.data_devolucao >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            AND l.estado = 'devolvido'

            UNION ALL

            SELECT 
                'reservation' as activity_type,
                r.id as activity_id,
                r.user_id,
                u.nome as user_name,
                CONCAT('Reserva: ', b.titulo) as description,
                r.data_reserva as activity_date
            FROM reservation r
            JOIN users u ON r.user_id = u.id
            JOIN books b ON r.book_id = b.id
            WHERE r.data_reserva >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)

            ORDER BY activity_date DESC
            LIMIT 20
        `);

        // Get popular books (most borrowed in last 30 days)
        const [popularBooks] = await req.db.execute(`
            SELECT 
                b.id, b.titulo, b.tipo,
                GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                COUNT(l.id) as loan_count
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN loan l ON b.id = l.book_id AND l.data_inicio >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY b.id, b.titulo, b.tipo
            HAVING loan_count > 0
            ORDER BY loan_count DESC
            LIMIT 10
        `);

        // Get users with most loans
        const [activeUsers] = await req.db.execute(`
            SELECT 
                u.id, u.nome, u.email, u.role,
                COUNT(l.id) as active_loans,
                u.max_loans,
                (u.max_loans - COUNT(l.id)) as available_loans
            FROM users u
            LEFT JOIN loan l ON u.id = l.user_id AND l.estado IN ('activo', 'atrasado', 'renovado')
            WHERE u.estado = 'activo'
            GROUP BY u.id, u.nome, u.email, u.role, u.max_loans
            HAVING active_loans > 0
            ORDER BY active_loans DESC
            LIMIT 10
        `);

        res.json({
            statistics: stats[0],
            recentActivity: recentActivity,
            popularBooks: popularBooks,
            activeUsers: activeUsers
        });

    } catch (error) {
        console.error('Dashboard statistics error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Overdue loans report (librarian only)
router.get('/overdue-loans', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('department').optional().isInt(),
    query('userType').optional().isIn(['STUDENT', 'TEACHER', 'LIBRARIAN', 'ADMIN'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        let whereConditions = ['l.estado IN ("activo", "renovado")', 'l.data_fim_prevista < CURDATE()'];
        let queryParams = [];

        if (req.query.department) {
            whereConditions.push('u.departamento_id = ?');
            queryParams.push(req.query.department);
        }

        if (req.query.userType) {
            whereConditions.push('u.role = ?');
            queryParams.push(req.query.userType);
        }

        const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

        // Get total count
        const countQuery = `SELECT COUNT(*) as total FROM loan l JOIN users u ON l.user_id = u.id ${whereClause}`;
        const [countResult] = await req.db.execute(countQuery, queryParams);
        const total = countResult[0].total;

        // Get overdue loans
        const loansQuery = `
            SELECT l.id, l.user_id, l.book_id, l.copy_id, l.data_inicio, l.data_fim_prevista,
                   l.estado, l.renewal_count, l.multa_aplicada,
                   u.nome as user_name, u.email as user_email, u.role as user_role,
                   u.numero_estudante, u.numero_funcionario,
                   d.nome as department_name, d.sigla as department_abbreviation,
                   b.titulo, b.tipo, b.isbn,
                   c.codigo_exemplar, c.localizacao_fisica,
                   GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                   DATEDIFF(CURDATE(), l.data_fim_prevista) as days_overdue,
                   COALESCE(f.valor, 0) as fine_amount
            FROM loan l
            JOIN users u ON l.user_id = u.id
            LEFT JOIN department d ON u.departamento_id = d.id
            JOIN books b ON l.book_id = b.id
            LEFT JOIN copy c ON l.copy_id = c.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN fine f ON l.id = f.loan_id AND f.tipo = 'atraso' AND f.pago = FALSE
            ${whereClause}
            GROUP BY l.id
            ORDER BY days_overdue DESC, l.data_fim_prevista ASC
            LIMIT ? OFFSET ?
        `;

        const [overdueLoans] = await req.db.execute(loansQuery, [...queryParams, limit, offset]);

        // Get summary statistics
        const [summary] = await req.db.execute(`
            SELECT 
                COUNT(*) as total_overdue,
                AVG(DATEDIFF(CURDATE(), l.data_fim_prevista)) as avg_days_overdue,
                MAX(DATEDIFF(CURDATE(), l.data_fim_prevista)) as max_days_overdue,
                COALESCE(SUM(f.valor), 0) as total_fines
            FROM loan l
            JOIN users u ON l.user_id = u.id
            LEFT JOIN fine f ON l.id = f.loan_id AND f.tipo = 'atraso' AND f.pago = FALSE
            ${whereClause}
        `, queryParams);

        res.json({
            data: overdueLoans,
            summary: summary[0],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Overdue loans report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Circulation report (librarian only)
router.get('/circulation', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('department').optional().isInt(),
    query('bookType').optional().isIn(['book', 'article', 'thesis', 'ebook', 'multimedia', 'document'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const startDate = req.query.startDate || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
        const endDate = req.query.endDate || new Date().toISOString().split('T')[0];

        let whereConditions = ['l.data_inicio BETWEEN ? AND ?'];
        let queryParams = [startDate, endDate];

        if (req.query.department) {
            whereConditions.push('u.departamento_id = ?');
            queryParams.push(req.query.department);
        }

        if (req.query.bookType) {
            whereConditions.push('b.tipo = ?');
            queryParams.push(req.query.bookType);
        }

        const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

        // Get circulation statistics
        const [stats] = await req.db.execute(`
            SELECT 
                COUNT(*) as total_loans,
                COUNT(DISTINCT l.user_id) as unique_users,
                COUNT(DISTINCT l.book_id) as unique_books,
                COUNT(CASE WHEN l.estado = 'devolvido' THEN 1 END) as returned_loans,
                COUNT(CASE WHEN l.estado IN ('activo', 'renovado') THEN 1 END) as active_loans,
                COUNT(CASE WHEN l.estado = 'atrasado' THEN 1 END) as overdue_loans,
                AVG(CASE WHEN l.data_devolucao IS NOT NULL 
                    THEN DATEDIFF(l.data_devolucao, l.data_inicio) 
                    ELSE NULL END) as avg_loan_duration
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            ${whereClause}
        `, queryParams);

        // Get loans by month
        const [monthlyLoans] = await req.db.execute(`
            SELECT 
                YEAR(l.data_inicio) as year,
                MONTH(l.data_inicio) as month,
                MONTHNAME(l.data_inicio) as month_name,
                COUNT(*) as loan_count,
                COUNT(DISTINCT l.user_id) as unique_users
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            ${whereClause}
            GROUP BY YEAR(l.data_inicio), MONTH(l.data_inicio), MONTHNAME(l.data_inicio)
            ORDER BY year, month
        `, queryParams);

        // Get loans by user type
        const [userTypeStats] = await req.db.execute(`
            SELECT 
                u.role,
                COUNT(*) as loan_count,
                COUNT(DISTINCT l.user_id) as unique_users,
                AVG(CASE WHEN l.data_devolucao IS NOT NULL 
                    THEN DATEDIFF(l.data_devolucao, l.data_inicio) 
                    ELSE NULL END) as avg_loan_duration
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            ${whereClause}
            GROUP BY u.role
            ORDER BY loan_count DESC
        `, queryParams);

        // Get loans by book type
        const [bookTypeStats] = await req.db.execute(`
            SELECT 
                b.tipo,
                COUNT(*) as loan_count,
                COUNT(DISTINCT b.id) as unique_books,
                AVG(CASE WHEN l.data_devolucao IS NOT NULL 
                    THEN DATEDIFF(l.data_devolucao, l.data_inicio) 
                    ELSE NULL END) as avg_loan_duration
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            ${whereClause}
            GROUP BY b.tipo
            ORDER BY loan_count DESC
        `, queryParams);

        // Get most popular books
        const [popularBooks] = await req.db.execute(`
            SELECT 
                b.id, b.titulo, b.tipo, b.isbn, b.ano,
                GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                COUNT(l.id) as loan_count
            FROM loan l
            JOIN users u ON l.user_id = u.id
            JOIN books b ON l.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            ${whereClause}
            GROUP BY b.id, b.titulo, b.tipo, b.isbn, b.ano
            ORDER BY loan_count DESC
            LIMIT 20
        `, queryParams);

        res.json({
            period: { startDate, endDate },
            statistics: stats[0],
            monthlyTrends: monthlyLoans,
            userTypeBreakdown: userTypeStats,
            bookTypeBreakdown: bookTypeStats,
            popularBooks: popularBooks
        });

    } catch (error) {
        console.error('Circulation report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Collection report (librarian only)
router.get('/collection', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, async (req, res) => {
    try {
        // Get collection statistics
        const [collectionStats] = await req.db.execute(`
            SELECT 
                COUNT(*) as total_books,
                COUNT(CASE WHEN digital_only = TRUE THEN 1 END) as digital_books,
                COUNT(CASE WHEN digital_only = FALSE THEN 1 END) as physical_books,
                COUNT(CASE WHEN disponibilidade_status = 'disponivel' THEN 1 END) as available_books,
                COUNT(CASE WHEN disponibilidade_status = 'emprestado' THEN 1 END) as borrowed_books,
                COUNT(CASE WHEN disponibilidade_status = 'reservado' THEN 1 END) as reserved_books,
                COUNT(CASE WHEN disponibilidade_status = 'manutencao' THEN 1 END) as maintenance_books,
                COUNT(CASE WHEN disponibilidade_status = 'perdido' THEN 1 END) as lost_books,
                AVG(ano) as avg_publication_year,
                MIN(ano) as oldest_book_year,
                MAX(ano) as newest_book_year
            FROM books
        `);

        // Get books by type
        const [bookTypes] = await req.db.execute(`
            SELECT 
                tipo,
                COUNT(*) as count,
                COUNT(CASE WHEN digital_only = TRUE THEN 1 END) as digital_count,
                COUNT(CASE WHEN digital_only = FALSE THEN 1 END) as physical_count,
                AVG(ano) as avg_year
            FROM books
            GROUP BY tipo
            ORDER BY count DESC
        `);

        // Get books by language
        const [languages] = await req.db.execute(`
            SELECT 
                idioma,
                COUNT(*) as count,
                ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM books)), 2) as percentage
            FROM books
            GROUP BY idioma
            ORDER BY count DESC
        `);

        // Get books by category
        const [categories] = await req.db.execute(`
            SELECT 
                c.nome as category_name,
                COUNT(DISTINCT b.id) as book_count,
                ROUND((COUNT(DISTINCT b.id) * 100.0 / (SELECT COUNT(*) FROM books)), 2) as percentage
            FROM category c
            LEFT JOIN book_category bc ON c.id = bc.category_id
            LEFT JOIN books b ON bc.book_id = b.id
            WHERE c.parent_id IS NULL
            GROUP BY c.id, c.nome
            ORDER BY book_count DESC
        `);

        // Get books by publication decade
        const [decades] = await req.db.execute(`
            SELECT 
                CONCAT(FLOOR(ano/10)*10, 's') as decade,
                COUNT(*) as count
            FROM books
            WHERE ano IS NOT NULL
            GROUP BY FLOOR(ano/10)*10
            ORDER BY FLOOR(ano/10)*10 DESC
        `);

        // Get copy condition statistics
        const [copyStats] = await req.db.execute(`
            SELECT 
                COUNT(*) as total_copies,
                COUNT(CASE WHEN ativo = TRUE THEN 1 END) as active_copies,
                COUNT(CASE WHEN estado = 'bom' AND ativo = TRUE THEN 1 END) as good_condition,
                COUNT(CASE WHEN estado = 'danificado' AND ativo = TRUE THEN 1 END) as damaged_condition,
                COUNT(CASE WHEN estado = 'perdido' THEN 1 END) as lost_copies,
                COUNT(CASE WHEN estado = 'manutencao' THEN 1 END) as maintenance_copies
            FROM copy
        `);

        // Get most borrowed books (all time)
        const [mostBorrowed] = await req.db.execute(`
            SELECT 
                b.id, b.titulo, b.tipo, b.ano,
                GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                COUNT(l.id) as total_loans,
                COUNT(CASE WHEN l.data_inicio >= DATE_SUB(CURDATE(), INTERVAL 365 DAY) THEN 1 END) as loans_last_year
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN loan l ON b.id = l.book_id
            GROUP BY b.id, b.titulo, b.tipo, b.ano
            HAVING total_loans > 0
            ORDER BY total_loans DESC
            LIMIT 20
        `);

        // Get never borrowed books
        const [neverBorrowed] = await req.db.execute(`
            SELECT 
                b.id, b.titulo, b.tipo, b.ano, b.created_at,
                GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                DATEDIFF(CURDATE(), b.created_at) as days_since_added
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN loan l ON b.id = l.book_id
            WHERE l.id IS NULL
            GROUP BY b.id, b.titulo, b.tipo, b.ano, b.created_at
            ORDER BY b.created_at ASC
            LIMIT 20
        `);

        res.json({
            collectionOverview: collectionStats[0],
            copyConditions: copyStats[0],
            breakdowns: {
                byType: bookTypes,
                byLanguage: languages,
                byCategory: categories,
                byDecade: decades
            },
            usage: {
                mostBorrowed: mostBorrowed,
                neverBorrowed: neverBorrowed
            }
        });

    } catch (error) {
        console.error('Collection report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// User activity report (librarian only)
router.get('/user-activity', (req, res, next) => { if (!["ADMIN", "LIBRARIAN"].includes(req.user.role)) return res.status(403).json({ error: "Librarian privileges required" }); next(); }, [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('department').optional().isInt(),
    query('userType').optional().isIn(['STUDENT', 'TEACHER', 'LIBRARIAN', 'ADMIN'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const startDate = req.query.startDate || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
        const endDate = req.query.endDate || new Date().toISOString().split('T')[0];

        let whereConditions = ['l.data_inicio BETWEEN ? AND ?'];
        let queryParams = [startDate, endDate];

        if (req.query.department) {
            whereConditions.push('u.departamento_id = ?');
            queryParams.push(req.query.department);
        }

        if (req.query.userType) {
            whereConditions.push('u.role = ?');
            queryParams.push(req.query.userType);
        }

        const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

        // Get active users statistics
        const [activeUsers] = await req.db.execute(`
            SELECT 
                u.id, u.nome, u.email, u.role,
                d.nome as department_name,
                COUNT(l.id) as total_loans,
                COUNT(CASE WHEN l.estado = 'devolvido' THEN 1 END) as returned_loans,
                COUNT(CASE WHEN l.estado IN ('activo', 'renovado') THEN 1 END) as active_loans,
                COUNT(CASE WHEN l.estado = 'atrasado' THEN 1 END) as overdue_loans,
                COALESCE(SUM(f.valor), 0) as total_fines,
                COALESCE(SUM(CASE WHEN f.pago = FALSE THEN f.valor ELSE 0 END), 0) as unpaid_fines,
                MAX(l.data_inicio) as last_loan_date
            FROM users u
            LEFT JOIN department d ON u.departamento_id = d.id
            LEFT JOIN loan l ON u.id = l.user_id
            LEFT JOIN fine f ON u.id = f.user_id
            ${whereClause.replace('l.data_inicio', 'COALESCE(l.data_inicio, "1900-01-01")')}
            GROUP BY u.id, u.nome, u.email, u.role, d.nome
            HAVING total_loans > 0
            ORDER BY total_loans DESC
            LIMIT 50
        `, queryParams);

        // Get user registration trends
        const [registrationTrends] = await req.db.execute(`
            SELECT 
                YEAR(created_at) as year,
                MONTH(created_at) as month,
                MONTHNAME(created_at) as month_name,
                role,
                COUNT(*) as registrations
            FROM users
            WHERE created_at BETWEEN ? AND ?
            GROUP BY YEAR(created_at), MONTH(created_at), MONTHNAME(created_at), role
            ORDER BY year, month, role
        `, [startDate, endDate]);

        // Get department activity
        const [departmentActivity] = await req.db.execute(`
            SELECT 
                d.nome as department_name,
                d.sigla as department_abbreviation,
                COUNT(DISTINCT u.id) as total_users,
                COUNT(l.id) as total_loans,
                COUNT(DISTINCT l.user_id) as active_users,
                ROUND((COUNT(DISTINCT l.user_id) * 100.0 / COUNT(DISTINCT u.id)), 2) as activity_rate
            FROM department d
            LEFT JOIN users u ON d.id = u.departamento_id AND u.estado = 'activo'
            LEFT JOIN loan l ON u.id = l.user_id
            ${whereClause.replace('WHERE l.data_inicio', 'AND l.data_inicio')}
            GROUP BY d.id, d.nome, d.sigla
            ORDER BY total_loans DESC
        `, queryParams);

        res.json({
            period: { startDate, endDate },
            activeUsers: activeUsers,
            registrationTrends: registrationTrends,
            departmentActivity: departmentActivity
        });

    } catch (error) {
        console.error('User activity report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Financial report (admin only)
router.get('/financial', (req, res, next) => { if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Admin privileges required" }); next(); }, [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const startDate = req.query.startDate || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
        const endDate = req.query.endDate || new Date().toISOString().split('T')[0];

        // Get financial overview
        const [overview] = await req.db.execute(`
            SELECT 
                COUNT(*) as total_fines,
                COALESCE(SUM(valor), 0) as total_amount,
                COALESCE(SUM(CASE WHEN pago = TRUE THEN valor ELSE 0 END), 0) as collected_amount,
                COALESCE(SUM(CASE WHEN pago = FALSE THEN valor ELSE 0 END), 0) as outstanding_amount,
                COUNT(CASE WHEN pago = TRUE THEN 1 END) as paid_fines,
                COUNT(CASE WHEN pago = FALSE THEN 1 END) as unpaid_fines,
                ROUND((COUNT(CASE WHEN pago = TRUE THEN 1 END) * 100.0 / COUNT(*)), 2) as collection_rate
            FROM fine
            WHERE data_emitido BETWEEN ? AND ?
        `, [startDate, endDate]);

        // Get monthly collection trends
        const [monthlyTrends] = await req.db.execute(`
            SELECT 
                YEAR(data_emitido) as year,
                MONTH(data_emitido) as month,
                MONTHNAME(data_emitido) as month_name,
                COUNT(*) as fines_issued,
                COALESCE(SUM(valor), 0) as amount_issued,
                COUNT(CASE WHEN pago = TRUE THEN 1 END) as fines_paid,
                COALESCE(SUM(CASE WHEN pago = TRUE THEN valor ELSE 0 END), 0) as amount_collected
            FROM fine
            WHERE data_emitido BETWEEN ? AND ?
            GROUP BY YEAR(data_emitido), MONTH(data_emitido), MONTHNAME(data_emitido)
            ORDER BY year, month
        `, [startDate, endDate]);

        // Get fines by type
        const [finesByType] = await req.db.execute(`
            SELECT 
                tipo,
                COUNT(*) as count,
                COALESCE(SUM(valor), 0) as total_amount,
                COALESCE(SUM(CASE WHEN pago = TRUE THEN valor ELSE 0 END), 0) as collected_amount,
                ROUND((COUNT(CASE WHEN pago = TRUE THEN 1 END) * 100.0 / COUNT(*)), 2) as collection_rate
            FROM fine
            WHERE data_emitido BETWEEN ? AND ?
            GROUP BY tipo
            ORDER BY total_amount DESC
        `, [startDate, endDate]);

        // Get payment methods
        const [paymentMethods] = await req.db.execute(`
            SELECT 
                metodo_pagamento,
                COUNT(*) as count,
                COALESCE(SUM(valor), 0) as total_amount,
                ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM fine WHERE pago = TRUE AND data_pago BETWEEN ? AND ?)), 2) as percentage
            FROM fine
            WHERE pago = TRUE AND data_pago BETWEEN ? AND ?
            GROUP BY metodo_pagamento
            ORDER BY total_amount DESC
        `, [startDate, endDate, startDate, endDate]);

        res.json({
            period: { startDate, endDate },
            overview: overview[0],
            monthlyTrends: monthlyTrends,
            finesByType: finesByType,
            paymentMethods: paymentMethods
        });

    } catch (error) {
        console.error('Financial report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;