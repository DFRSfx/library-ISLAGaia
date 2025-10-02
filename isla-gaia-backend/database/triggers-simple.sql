-- Simple triggers without DELIMITER for Node.js execution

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
            SET NEW.max_loans = 25;
            SET NEW.loan_period_days = 90;
        ELSE
            SET NEW.max_loans = 5;
            SET NEW.loan_period_days = 14;
    END CASE;
END;

-- Trigger to update loan limits when user role changes
CREATE TRIGGER update_user_role_limits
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
                SET NEW.max_loans = 25;
                SET NEW.loan_period_days = 90;
            ELSE
                SET NEW.max_loans = 5;
                SET NEW.loan_period_days = 14;
        END CASE;
    END IF;
END;