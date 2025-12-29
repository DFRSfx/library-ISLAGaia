const pool = require('../config/database');

/**
 * RenewalRequest model for managing loan renewal requests
 * Handles pending renewal requests that require admin approval
 * Used when user tries to renew but no pending reservations exist
 */
class RenewalRequest {
    /**
     * Creates a new renewal request
     * Initial status is set to 'pendente' (pending)
     * @param {Object} requestData - The renewal request data
     * @param {number} requestData.loan_id - ID of the loan to renew
     * @param {number} requestData.user_id - ID of the user requesting renewal
     * @param {number} requestData.book_id - ID of the book being renewed
     * @returns {Promise<number>} The ID of the newly created renewal request
     */
    static async create(requestData) {
        const { loan_id, user_id, book_id } = requestData;
        const [result] = await pool.execute(
            `INSERT INTO renewal_request (loan_id, user_id, book_id, status, requested_at)
             VALUES (?, ?, ?, 'pendente', NOW())`,
            [loan_id, user_id, book_id]
        );
        return result.insertId;
    }

    /**
     * Finds a renewal request by its unique ID
     * Includes user information and book details
     * @param {number} id - The unique identifier of the renewal request
     * @returns {Promise<Object|undefined>} Renewal request object with full details if found
     * @property {string} user_nome - User's name
     * @property {string} email - User's email
     * @property {string} titulo - Book title
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT rr.*, u.nome as user_nome, u.email, u.numero_interno,
                    b.titulo, b.tipo,
                    l.data_inicio as loan_start,
                    l.data_fim_prevista as loan_due_date,
                    l.numero_renovacoes as renewals_count
             FROM renewal_request rr
             INNER JOIN users u ON rr.user_id = u.id
             INNER JOIN books b ON rr.book_id = b.id
             INNER JOIN loan l ON rr.loan_id = l.id
             WHERE rr.id = ?`,
            [id]
        );
        return rows[0];
    }

    /**
     * Gets the renewal request for a specific loan
     * @param {number} loanId - The ID of the loan
     * @returns {Promise<Object|undefined>} The renewal request if exists
     */
    static async getByLoanId(loanId) {
        const [rows] = await pool.execute(
            `SELECT rr.*, u.nome as user_nome, u.email,
                    b.titulo,
                    l.data_fim_prevista as loan_due_date,
                    l.numero_renovacoes as renewals_count
             FROM renewal_request rr
             INNER JOIN users u ON rr.user_id = u.id
             INNER JOIN books b ON rr.book_id = b.id
             INNER JOIN loan l ON rr.loan_id = l.id
             WHERE rr.loan_id = ? AND rr.status = 'pendente'`,
            [loanId]
        );
        return rows[0];
    }

    /**
     * Retrieves all pending renewal requests for a user
     * @param {number} userId - The ID of the user
     * @returns {Promise<Array<Object>>} Array of pending renewal request objects
     */
    static async findByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT rr.*, b.titulo, b.tipo, u.nome as user_nome,
                    l.data_fim_prevista as loan_due_date
             FROM renewal_request rr
             INNER JOIN users u ON rr.user_id = u.id
             INNER JOIN books b ON rr.book_id = b.id
             INNER JOIN loan l ON rr.loan_id = l.id
             WHERE rr.user_id = ? AND rr.status = 'pendente'
             ORDER BY rr.requested_at DESC`,
            [userId]
        );
        return rows;
    }

    /**
     * Gets all pending renewal requests (for admin view)
     * Includes book details, user info, and related loan information
     * @param {Object} filters - Optional filters {limit, offset}
     * @returns {Promise<Array<Object>>} Array of pending renewal requests
     */
    static async findPending(filters = {}) {
        const { limit = 50, offset = 0 } = filters;

        const [rows] = await pool.execute(
            `SELECT rr.*, u.nome as user_nome, u.email, u.numero_interno,
                    b.titulo, b.tipo, b.id as book_id_val,
                    l.data_inicio as loan_start,
                    l.data_fim_prevista as loan_due_date,
                    l.numero_renovacoes as renewals_count
             FROM renewal_request rr
             INNER JOIN users u ON rr.user_id = u.id
             INNER JOIN books b ON rr.book_id = b.id
             INNER JOIN loan l ON rr.loan_id = l.id
             WHERE rr.status = 'pendente'
             ORDER BY rr.requested_at ASC
             LIMIT ? OFFSET ?`,
            [limit, offset]
        );
        return rows;
    }

    /**
     * Gets the count of pending renewal requests
     * @returns {Promise<number>} Total count of pending requests
     */
    static async countPending() {
        const [rows] = await pool.execute(
            `SELECT COUNT(*) as count FROM renewal_request
             WHERE status = 'pendente'`
        );
        return rows[0].count;
    }

    /**
     * Approves a renewal request
     * Updates status to 'aceite' (accepted) and records reviewer info
     * @param {number} id - The ID of the renewal request
     * @param {number} reviewedBy - The ID of the admin/librarian approving
     * @returns {Promise<void>}
     */
    static async approve(id, reviewedBy) {
        await pool.execute(
            `UPDATE renewal_request
             SET status = 'aceite', reviewed_by = ?, reviewed_at = NOW()
             WHERE id = ?`,
            [reviewedBy, id]
        );
    }

    /**
     * Rejects a renewal request
     * Updates status to 'recusado' (rejected) and stores rejection reason
     * @param {number} id - The ID of the renewal request
     * @param {number} reviewedBy - The ID of the admin/librarian rejecting
     * @param {string} reason - The reason for rejection
     * @returns {Promise<void>}
     */
    static async reject(id, reviewedBy, reason) {
        await pool.execute(
            `UPDATE renewal_request
             SET status = 'recusado', reviewed_by = ?, reviewed_at = NOW(), reason = ?
             WHERE id = ?`,
            [reviewedBy, reason, id]
        );
    }

    /**
     * Deletes a renewal request
     * @param {number} id - The ID of the renewal request to delete
     * @returns {Promise<boolean>} True if deletion was successful
     */
    static async delete(id) {
        const [result] = await pool.execute(
            `DELETE FROM renewal_request WHERE id = ?`,
            [id]
        );
        return result.affectedRows > 0;
    }

    /**
     * Checks if there's already a pending renewal request for a loan
     * @param {number} loanId - The ID of the loan
     * @returns {Promise<boolean>} True if pending request exists
     */
    static async hasPendingRequest(loanId) {
        const [rows] = await pool.execute(
            `SELECT id FROM renewal_request
             WHERE loan_id = ? AND status = 'pendente'`,
            [loanId]
        );
        return rows.length > 0;
    }
}

module.exports = RenewalRequest;
