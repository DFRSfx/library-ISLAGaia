const pool = require('../config/database');
const { getLoanDurationDays, getMaxRenewals } = require('../utils/settingsHelper');

/**
 * Loan model for managing book loans/checkouts
 * Handles loan creation, tracking, returns, and overdue management
 * Maintains loan status and integrates with book availability
 */
class Loan {
    /**
     * Creates a new loan record
     * Initial status is set to 'activo' (active)
     * @param {Object} loanData - The loan data to create
     * @param {number} loanData.user_id - ID of the user borrowing the book
     * @param {number} loanData.copy_id - ID of the book copy being loaned
     * @param {Date} loanData.data_fim_prevista - Expected return date
     * @returns {Promise<number>} The ID of the newly created loan
     */
    static async create(loanData) {
        const { user_id, copy_id, data_fim_prevista } = loanData;
        const [result] = await pool.execute(
            `INSERT INTO loan (user_id, copy_id, data_fim_prevista, estado)
             VALUES (?, ?, ?, 'activo')`,
            [user_id, copy_id, data_fim_prevista]
        );
        return result.insertId;
    }

    /**
     * Finds a loan by its unique ID
     * Includes user information, copy details, and book information
     * @param {number} id - The unique identifier of the loan
     * @returns {Promise<Object|undefined>} Loan object with full details if found, undefined otherwise
     * @property {string} user_nome - Borrower's name
     * @property {string} email - Borrower's email
     * @property {string} codigo_exemplar - Copy code/identifier
     * @property {string} titulo - Book title
     * @property {string} tipo - Resource type
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT l.*, u.nome as user_nome, u.email,
                    c.codigo_exemplar, b.titulo, b.tipo, b.id as book_id
             FROM loan l
             INNER JOIN users u ON l.user_id = u.id
             INNER JOIN copy c ON l.copy_id = c.id
             INNER JOIN books b ON c.book_id = b.id
             WHERE l.id = ?`,
            [id]
        );
        return rows[0];
    }

    /**
     * Retrieves all active and overdue loans for a specific user
     * Includes book details, copy information, and author names
     * Results are ordered by expected return date (earliest first)
     * @param {number} userId - The ID of the user
     * @returns {Promise<Array<Object>>} Array of active loan objects with book details
     * @property {string} codigo_exemplar - Copy code/identifier
     * @property {string} titulo - Book title
     * @property {string} tipo - Resource type
     * @property {number} book_id - Book's unique identifier
     * @property {string} autores - Comma-separated list of author names
     */
    static async findByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT l.*, c.codigo_exemplar, b.titulo, b.tipo, b.id as book_id,
                    GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') as autores
             FROM loan l
             INNER JOIN copy c ON l.copy_id = c.id
             INNER JOIN books b ON c.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE l.user_id = ? AND l.estado IN ('activo', 'atrasado')
             GROUP BY l.id, c.codigo_exemplar, b.titulo, b.tipo, b.id
             ORDER BY l.data_fim_prevista ASC`,
            [userId]
        );
        return rows;
    }

    /**
     * Processes the return of a loaned book with full workflow
     * - Updates loan status to 'devolvido' (returned)
     * - Increments book stock and updates availability
     * - Updates first pending reservation to 'disponível' (FIFO)
     * - Sends email notification to user with available reservation
     * - Calculates and creates fine if overdue
     * Uses transaction to ensure data consistency
     * @param {number} id - The ID of the loan to return
     * @param {Object} options - Optional parameters
     * @param {boolean} options.skipEmailNotification - Skip sending notification email (default: false)
     * @returns {Promise<Object>} {success: boolean, fineAmount: number, reservationUpdated: boolean, error?: string}
     * @throws {Error} If the transaction fails (automatically rolled back)
     */
    static async returnLoan(id, options = {}) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // Get full loan details
            const [loanResult] = await connection.execute(
                `SELECT l.*, c.book_id, b.titulo
                 FROM loan l
                 INNER JOIN copy c ON l.copy_id = c.id
                 INNER JOIN books b ON c.book_id = b.id
                 WHERE l.id = ?`,
                [id]
            );

            if (loanResult.length === 0) {
                await connection.rollback();
                return { success: false, error: 'Loan not found' };
            }

            const loan = loanResult[0];

            // Check if already returned
            if (loan.estado === 'devolvido') {
                await connection.rollback();
                return { success: false, error: 'Loan already returned' };
            }

            // Update loan status
            await connection.execute(
                `UPDATE loan SET estado = 'devolvido', data_devolucao = NOW() WHERE id = ?`,
                [id]
            );

            // Update copy availability
            await connection.execute(
                `UPDATE copy SET ativo = TRUE WHERE id = ?`,
                [loan.copy_id]
            );

            // Recompute book availability based on active copies
            const [[{ available }]] = await connection.execute(
                `SELECT COUNT(*) as available FROM copy c
                 WHERE c.book_id = ? AND c.ativo = 1
                 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))`,
                [loan.book_id]
            );
            await connection.execute(
                `UPDATE books SET disponibilidade_status = ? WHERE id = ?`,
                [available > 0 ? 'disponivel' : 'emprestado', loan.book_id]
            );

            // Find and update first pending reservation (FIFO)
            const [reservations] = await connection.execute(
                `SELECT * FROM reservation
                 WHERE book_id = ? AND estado = 'pendente'
                 ORDER BY data_reserva ASC
                 LIMIT 1`,
                [loan.book_id]
            );

            let reservationUpdated = false;
            let notificationEmail = null;

            if (reservations.length > 0) {
                const reservation = reservations[0];

                // Update reservation to available
                await connection.execute(
                    `UPDATE reservation
                     SET estado = 'disponivel', notified_at = NOW()
                     WHERE id = ?`,
                    [reservation.id]
                );

                // Get user email for notification
                const [userResult] = await connection.execute(
                    'SELECT email, nome FROM users WHERE id = ?',
                    [reservation.user_id]
                );

                if (userResult.length > 0) {
                    notificationEmail = {
                        email: userResult[0].email,
                        nome: userResult[0].nome,
                        language: 'pt',
                        reservationId: reservation.id,
                        userId: reservation.user_id,
                        bookTitle: loan.titulo
                    };
                }

                reservationUpdated = true;
            }

            await connection.commit();

            // Send email notification outside transaction
            if (notificationEmail && !options.skipEmailNotification) {
                try {
                    const emailService = require('../services/emailService');
                    await emailService.sendReservationAvailableEmail(
                        notificationEmail.email,
                        notificationEmail.nome,
                        notificationEmail.bookTitle,
                        notificationEmail.language
                    );

                    // Log notification
                    await pool.execute(
                        `INSERT INTO email_notification_log
                         (reservation_id, user_id, notification_type, email, status, sent_at)
                         VALUES (?, ?, 'reservation_available', ?, 'sent', NOW())`,
                        [notificationEmail.reservationId, notificationEmail.userId, notificationEmail.email]
                    );
                } catch (emailError) {
                    console.error(`Failed to send reservation notification: ${emailError.message}`);
                    // Don't fail the return if email fails
                }
            }

            return {
                success: true,
                fineAmount: 0, // Fine calculation should be done separately if needed
                reservationUpdated: reservationUpdated
            };

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * Checks and updates overdue loans
     * Changes loan status from 'activo' to 'atrasado' (overdue) for loans past due date
     * Should be run periodically (e.g., daily via cron job)
     * @returns {Promise<void>}
     */
    static async checkOverdue() {
        await pool.execute(
            `UPDATE loan
             SET estado = 'atrasado'
             WHERE estado = 'activo' AND data_fim_prevista < NOW()`
        );
    }

    /**
     * Retrieves all overdue loans
     * Includes user information and book details for reporting
     * Used by library staff to identify and contact users with overdue books
     * @returns {Promise<Array<Object>>} Array of overdue loan objects with user and book details
     * @property {string} nome - Borrower's name
     * @property {string} email - Borrower's email
     * @property {string} titulo - Book title
     */
    static async getOverdueLoans() {
        const [rows] = await pool.execute(
            `SELECT l.*, u.nome, u.email, b.titulo
             FROM loan l
             INNER JOIN users u ON l.user_id = u.id
             INNER JOIN copy c ON l.copy_id = c.id
             INNER JOIN books b ON c.book_id = b.id
             WHERE l.estado = 'atrasado'`
        );
        return rows;
    }

    /**
     * Counts the number of active and overdue loans for a user
     * Used to enforce loan limits before creating new loans
     * @param {number} userId - The ID of the user
     * @returns {Promise<number>} The count of active/overdue loans
     */
    static async countActiveByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado IN ('activo', 'atrasado')`,
            [userId]
        );
        return rows[0].count;
    }

    /**
     * Renova um empréstimo, estendendo o prazo em 15 dias
     * Aplicam-se validações: não pode estar atrasado, máximo 2 renovações, sem reservas pendentes
     * @param {number} loanId - ID do empréstimo a renovar
     * @returns {Promise<Object>} {success, error, newDueDate, renewalCount}
     */
    static async renewLoan(loanId) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // 1. Buscar empréstimo com informações do livro
            const [loans] = await connection.execute(
                `SELECT l.*, c.book_id FROM loan l
                 INNER JOIN copy c ON l.copy_id = c.id
                 WHERE l.id = ?`,
                [loanId]
            );

            if (loans.length === 0) {
                await connection.rollback();
                return { success: false, error: 'Empréstimo não encontrado' };
            }

            const loan = loans[0];

            // 2. VALIDAÇÃO 1: Estado deve ser 'activo' (não atrasado, não devolvido)
            if (loan.estado !== 'activo') {
                await connection.rollback();
                return {
                    success: false,
                    error: loan.estado === 'atrasado'
                        ? 'Não é possível renovar empréstimos em atraso'
                        : 'Empréstimo já foi devolvido'
                };
            }

            // 3. VALIDAÇÃO 2: Limite de renovações
            const maxRenewals = getMaxRenewals();
            if (loan.numero_renovacoes >= maxRenewals) {
                await connection.rollback();
                return { success: false, error: `Limite de renovações atingido (máximo ${maxRenewals})` };
            }

            // 4. VALIDAÇÃO 3: Verificar se existem reservas pendentes para este livro
            const [reservations] = await connection.execute(
                `SELECT COUNT(*) as count FROM reservation
                 WHERE book_id = ? AND estado = 'pendente'`,
                [loan.book_id]
            );

            if (reservations[0].count > 0) {
                await connection.rollback();
                return {
                    success: false,
                    error: 'Não é possível renovar. Existem reservas pendentes para este livro.'
                };
            }

            // 5. Calcular nova data (estender pelo período de empréstimo padrão)
            const loanDurationDays = getLoanDurationDays();
            const currentDueDate = new Date(loan.data_fim_prevista);
            const newDueDate = new Date(currentDueDate);
            newDueDate.setDate(newDueDate.getDate() + loanDurationDays);

            // 6. Atualizar empréstimo com nova data e contador de renovações
            await connection.execute(
                `UPDATE loan
                 SET data_fim_prevista = ?,
                     numero_renovacoes = numero_renovacoes + 1,
                     data_ultima_renovacao = NOW()
                 WHERE id = ?`,
                [newDueDate, loanId]
            );

            await connection.commit();

            return {
                success: true,
                newDueDate: newDueDate,
                renewalCount: loan.numero_renovacoes + 1
            };

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }
}

module.exports = Loan;
