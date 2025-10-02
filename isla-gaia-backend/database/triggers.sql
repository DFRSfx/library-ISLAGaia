-- Database Triggers for ISLA Gaia Library System

USE isla_gaia_library;

DELIMITER //

-- Trigger to update loan limits based on user role
CREATE TRIGGER update_user_loan_limits
    BEFORE INSERT ON users
    FOR EACH ROW
BEGIN
    CASE NEW.role
        WHEN 'STUDENT' THEN
            SET NEW.max_loans = 5;
            SET NEW.loan_period_days = 14;
        WHEN 'TEACHER' THEN
            SET NEW.max_loans = 10;
            SET NEW.loan_period_days = 60;
        WHEN 'LIBRARIAN' THEN
            SET NEW.max_loans = 20;
            SET NEW.loan_period_days = 90;
        WHEN 'ADMIN' THEN
            SET NEW.max_loans = 50;
            SET NEW.loan_period_days = 90;
    END CASE;
END//

CREATE TRIGGER update_user_loan_limits_on_update
    BEFORE UPDATE ON users
    FOR EACH ROW
BEGIN
    IF NEW.role != OLD.role THEN
        CASE NEW.role
            WHEN 'STUDENT' THEN
                SET NEW.max_loans = 5;
                SET NEW.loan_period_days = 14;
            WHEN 'TEACHER' THEN
                SET NEW.max_loans = 10;
                SET NEW.loan_period_days = 60;
            WHEN 'LIBRARIAN' THEN
                SET NEW.max_loans = 20;
                SET NEW.loan_period_days = 90;
            WHEN 'ADMIN' THEN
                SET NEW.max_loans = 50;
                SET NEW.loan_period_days = 90;
        END CASE;
    END IF;
END//

-- Trigger to update book availability when copies change
CREATE TRIGGER update_book_availability_on_copy_insert
    AFTER INSERT ON copy
    FOR EACH ROW
BEGIN
    UPDATE books 
    SET available_copies = (
        SELECT COUNT(*) 
        FROM copy 
        WHERE book_id = NEW.book_id 
        AND ativo = TRUE 
        AND estado IN ('bom', 'danificado')
    ),
    total_copies = (
        SELECT COUNT(*) 
        FROM copy 
        WHERE book_id = NEW.book_id 
        AND ativo = TRUE
    )
    WHERE id = NEW.book_id;
END//

CREATE TRIGGER update_book_availability_on_copy_update
    AFTER UPDATE ON copy
    FOR EACH ROW
BEGIN
    UPDATE books 
    SET available_copies = (
        SELECT COUNT(*) 
        FROM copy 
        WHERE book_id = NEW.book_id 
        AND ativo = TRUE 
        AND estado IN ('bom', 'danificado')
    ),
    total_copies = (
        SELECT COUNT(*) 
        FROM copy 
        WHERE book_id = NEW.book_id 
        AND ativo = TRUE
    )
    WHERE id = NEW.book_id;
END//

CREATE TRIGGER update_book_availability_on_copy_delete
    AFTER DELETE ON copy
    FOR EACH ROW
BEGIN
    UPDATE books 
    SET available_copies = (
        SELECT COUNT(*) 
        FROM copy 
        WHERE book_id = OLD.book_id 
        AND ativo = TRUE 
        AND estado IN ('bom', 'danificado')
    ),
    total_copies = (
        SELECT COUNT(*) 
        FROM copy 
        WHERE book_id = OLD.book_id 
        AND ativo = TRUE
    )
    WHERE id = OLD.book_id;
END//

-- Trigger to update book availability when loans change
CREATE TRIGGER update_book_availability_on_loan_insert
    AFTER INSERT ON loan
    FOR EACH ROW
BEGIN
    IF NEW.copy_id IS NOT NULL THEN
        UPDATE books 
        SET disponibilidade_status = CASE 
            WHEN available_copies <= 0 THEN 'emprestado'
            ELSE 'disponivel'
        END
        WHERE id = NEW.book_id;
    END IF;
END//

CREATE TRIGGER update_book_availability_on_loan_update
    AFTER UPDATE ON loan
    FOR EACH ROW
BEGIN
    -- When loan is returned
    IF OLD.estado IN ('activo', 'atrasado') AND NEW.estado = 'devolvido' THEN
        UPDATE books 
        SET disponibilidade_status = 'disponivel'
        WHERE id = NEW.book_id;
    END IF;
END//

-- Trigger to automatically calculate fines for overdue loans
CREATE TRIGGER calculate_overdue_fine
    BEFORE UPDATE ON loan
    FOR EACH ROW
BEGIN
    DECLARE fine_per_day DECIMAL(10,2) DEFAULT 0.50;
    DECLARE days_overdue INT;
    
    -- Only calculate if loan is being marked as overdue
    IF NEW.estado = 'atrasado' AND OLD.estado != 'atrasado' THEN
        SET days_overdue = DATEDIFF(CURDATE(), NEW.data_fim_prevista);
        IF days_overdue > 0 THEN
            SET NEW.multa_aplicada = days_overdue * fine_per_day;
        END IF;
    END IF;
END//

-- Trigger to update reservation queue positions
CREATE TRIGGER update_reservation_queue_on_insert
    AFTER INSERT ON reservation
    FOR EACH ROW
BEGIN
    DECLARE max_position INT DEFAULT 0;
    
    SELECT COALESCE(MAX(position_in_queue), 0) INTO max_position
    FROM reservation 
    WHERE book_id = NEW.book_id 
    AND estado = 'pendente' 
    AND id != NEW.id;
    
    UPDATE reservation 
    SET position_in_queue = max_position + 1 
    WHERE id = NEW.id;
END//

CREATE TRIGGER update_reservation_queue_on_cancel
    AFTER UPDATE ON reservation
    FOR EACH ROW
BEGIN
    -- When a reservation is cancelled or fulfilled, update queue positions
    IF OLD.estado = 'pendente' AND NEW.estado IN ('cancelada', 'atendida', 'expirada') THEN
        UPDATE reservation 
        SET position_in_queue = position_in_queue - 1
        WHERE book_id = NEW.book_id 
        AND estado = 'pendente' 
        AND position_in_queue > OLD.position_in_queue;
    END IF;
END//

DELIMITER ;