-- Database Views for ISLA Gaia Library System

USE isla_gaia_library;

-- Create views for common queries

-- Active loans view
CREATE VIEW active_loans AS
SELECT 
    l.id,
    l.user_id,
    u.nome as user_name,
    u.email as user_email,
    u.role as user_role,
    l.book_id,
    b.titulo as book_title,
    b.tipo as book_type,
    l.copy_id,
    c.codigo_exemplar,
    l.data_inicio,
    l.data_fim_prevista,
    l.estado,
    l.renewal_count,
    l.max_renewals,
    DATEDIFF(CURDATE(), l.data_fim_prevista) as days_overdue,
    CASE 
        WHEN l.data_fim_prevista < CURDATE() THEN 'overdue'
        WHEN DATEDIFF(l.data_fim_prevista, CURDATE()) <= 2 THEN 'due_soon'
        ELSE 'active'
    END as loan_status
FROM loan l
JOIN users u ON l.user_id = u.id
JOIN books b ON l.book_id = b.id
LEFT JOIN copy c ON l.copy_id = c.id
WHERE l.estado IN ('activo', 'atrasado');

-- Overdue loans view
CREATE VIEW overdue_loans AS
SELECT *
FROM active_loans
WHERE data_fim_prevista < CURDATE()
AND estado = 'activo';

-- User loan summary view
CREATE VIEW user_loan_summary AS
SELECT 
    u.id as user_id,
    u.nome,
    u.email,
    u.role,
    u.max_loans,
    COUNT(l.id) as active_loans,
    (u.max_loans - COUNT(l.id)) as available_loans,
    SUM(CASE WHEN l.data_fim_prevista < CURDATE() THEN 1 ELSE 0 END) as overdue_loans,
    COALESCE(SUM(f.valor), 0) as total_fines,
    COALESCE(SUM(CASE WHEN f.pago = FALSE THEN f.valor ELSE 0 END), 0) as unpaid_fines
FROM users u
LEFT JOIN loan l ON u.id = l.user_id AND l.estado IN ('activo', 'atrasado')
LEFT JOIN fine f ON u.id = f.user_id
WHERE u.estado = 'activo'
GROUP BY u.id, u.nome, u.email, u.role, u.max_loans;

-- Book availability view
CREATE VIEW book_availability AS
SELECT 
    b.id,
    b.titulo,
    b.tipo,
    b.ano,
    b.idioma,
    b.disponibilidade_status,
    b.total_copies,
    b.available_copies,
    b.digital_only,
    COUNT(DISTINCT l.id) as active_loans,
    COUNT(DISTINCT r.id) as active_reservations,
    GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
    GROUP_CONCAT(DISTINCT cat.nome SEPARATOR ', ') as categories
FROM books b
LEFT JOIN book_author ba ON b.id = ba.book_id
LEFT JOIN authors a ON ba.author_id = a.id
LEFT JOIN book_category bc ON b.id = bc.book_id
LEFT JOIN category cat ON bc.category_id = cat.id
LEFT JOIN loan l ON b.id = l.book_id AND l.estado IN ('activo', 'atrasado')
LEFT JOIN reservation r ON b.id = r.book_id AND r.estado = 'pendente'
GROUP BY b.id;

-- Popular books view (most borrowed)
CREATE VIEW popular_books AS
SELECT 
    b.id,
    b.titulo,
    b.tipo,
    GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
    COUNT(l.id) as total_loans,
    COUNT(CASE WHEN l.data_inicio >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 END) as loans_last_30_days,
    COUNT(CASE WHEN l.data_inicio >= DATE_SUB(CURDATE(), INTERVAL 90 DAY) THEN 1 END) as loans_last_90_days,
    AVG(DATEDIFF(COALESCE(l.data_devolucao, CURDATE()), l.data_inicio)) as avg_loan_duration
FROM books b
LEFT JOIN book_author ba ON b.id = ba.book_id
LEFT JOIN authors a ON ba.author_id = a.id
LEFT JOIN loan l ON b.id = l.book_id
GROUP BY b.id
HAVING total_loans > 0
ORDER BY loans_last_30_days DESC, total_loans DESC;

-- Reservation queue view
CREATE VIEW reservation_queue AS
SELECT 
    r.id,
    r.user_id,
    u.nome as user_name,
    u.email as user_email,
    r.book_id,
    b.titulo as book_title,
    GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
    r.data_reserva,
    r.data_expiracao,
    r.position_in_queue,
    r.estado,
    DATEDIFF(r.data_expiracao, CURDATE()) as days_until_expiry
FROM reservation r
JOIN users u ON r.user_id = u.id
JOIN books b ON r.book_id = b.id
LEFT JOIN book_author ba ON b.id = ba.book_id
LEFT JOIN authors a ON ba.author_id = a.id
WHERE r.estado = 'pendente'
GROUP BY r.id
ORDER BY r.book_id, r.position_in_queue;

-- Fine summary view
CREATE VIEW fine_summary AS
SELECT 
    f.id,
    f.user_id,
    u.nome as user_name,
    u.email as user_email,
    f.loan_id,
    b.titulo as book_title,
    f.tipo,
    f.valor,
    f.descricao,
    f.pago,
    f.data_emitido,
    f.data_vencimento,
    f.data_pago,
    CASE 
        WHEN f.pago = TRUE THEN 'paid'
        WHEN f.data_vencimento < CURDATE() THEN 'overdue'
        WHEN DATEDIFF(f.data_vencimento, CURDATE()) <= 7 THEN 'due_soon'
        ELSE 'pending'
    END as payment_status
FROM fine f
JOIN users u ON f.user_id = u.id
LEFT JOIN loan l ON f.loan_id = l.id
LEFT JOIN books b ON l.book_id = b.id;

-- Library statistics view
CREATE VIEW library_statistics AS
SELECT 
    (SELECT COUNT(*) FROM books) as total_books,
    (SELECT COUNT(*) FROM books WHERE digital_only = FALSE) as physical_books,
    (SELECT COUNT(*) FROM books WHERE digital_only = TRUE) as digital_books,
    (SELECT COUNT(*) FROM copy WHERE ativo = TRUE) as total_copies,
    (SELECT COUNT(*) FROM copy WHERE ativo = TRUE AND estado = 'bom') as available_copies,
    (SELECT COUNT(*) FROM users WHERE estado = 'activo') as active_users,
    (SELECT COUNT(*) FROM users WHERE estado = 'activo' AND role = 'STUDENT') as students,
    (SELECT COUNT(*) FROM users WHERE estado = 'activo' AND role = 'TEACHER') as teachers,
    (SELECT COUNT(*) FROM loan WHERE estado IN ('activo', 'atrasado')) as active_loans,
    (SELECT COUNT(*) FROM loan WHERE estado = 'atrasado') as overdue_loans,
    (SELECT COUNT(*) FROM reservation WHERE estado = 'pendente') as active_reservations,
    (SELECT COUNT(*) FROM fine WHERE pago = FALSE) as unpaid_fines,
    (SELECT COALESCE(SUM(valor), 0) FROM fine WHERE pago = FALSE) as total_unpaid_amount;

-- Recent activity view
CREATE VIEW recent_activity AS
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
LIMIT 50;