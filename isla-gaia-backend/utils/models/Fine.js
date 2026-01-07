const pool = require('../config/database');

/**
 * Fine model for managing library fines for overdue book returns
 * Handles creation, calculation, payment tracking, and reporting of fines
 * Automatically calculates fines based on days overdue and configurable daily rate
 */
class Fine {
    /**
     * Creates a new fine record in the database
     * Fines are typically created when a book is returned late
     * @param {Object} fineData - The fine data to create
     * @param {number} fineData.user_id - ID of the user who owes the fine
     * @param {number} fineData.loan_id - ID of the loan that generated the fine
     * @param {number} fineData.valor - The monetary value of the fine
     * @returns {Promise<number>} The ID of the newly created fine
     */
    static async create(fineData) {
        const { user_id, loan_id, valor } = fineData;
        const [result] = await pool.execute(
            `INSERT INTO fine (user_id, loan_id, valor)
             VALUES (?, ?, ?)`,
            [user_id, loan_id, valor]
        );
        return result.insertId;
    }

    /**
     * Retrieves all unpaid fines for a specific user
     * Includes loan details and book information for each fine
     * Results are ordered by issue date (newest first)
     * @param {number} userId - The ID of the user
     * @returns {Promise<Array<Object>>} Array of unpaid fine objects with loan and book details
     * @property {Date} data_inicio - Loan start date
     * @property {Date} data_fim_prevista - Loan expected return date
     * @property {string} titulo - Book title associated with the fine
     * @property {number} valor - Fine amount
     * @property {Date} data_emitido - Date when the fine was issued
     * @property {boolean} pago - Payment status (always false in results)
     */
    static async findByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT f.*, l.data_inicio, l.data_fim_prevista, b.titulo
             FROM fine f
             INNER JOIN loan l ON f.loan_id = l.id
             INNER JOIN copy c ON l.copy_id = c.id
             INNER JOIN books b ON c.book_id = b.id
             WHERE f.user_id = ? AND f.pago = FALSE
             ORDER BY f.data_emitido DESC`,
            [userId]
        );
        return rows;
    }

    /**
     * Marks a fine as paid
     * Updates the payment status and records the payment date
     * @param {number} id - The ID of the fine to mark as paid
     * @returns {Promise<void>}
     */
    static async markAsPaid(id) {
        await pool.execute(
            `UPDATE fine SET pago = TRUE, data_pago = NOW() WHERE id = ?`,
            [id]
        );
    }

    /**
     * Calculates the fine amount for a potentially overdue loan
     * Computes days overdue and multiplies by the daily fine rate
     * Returns null if the loan is not overdue
     * @param {number} loanId - The ID of the loan to check
     * @param {number} finePerDay - The fine amount per day (e.g., 0.50 for €0.50/day)
     * @returns {Promise<Object|null>} Fine calculation object if overdue, null if not overdue
     * @property {number} dias_atraso - Number of days overdue
     * @property {number} valor - Total fine amount (dias_atraso * finePerDay)
     * @property {number} user_id - ID of the user who has the overdue loan
     */
    static async calculateFine(loanId, finePerDay) {
        const [loan] = await pool.execute(
            `SELECT DATEDIFF(NOW(), data_fim_prevista) as dias_atraso, user_id
             FROM loan WHERE id = ?`,
            [loanId]
        );

        if (loan.length > 0 && loan[0].dias_atraso > 0) {
            const valor = loan[0].dias_atraso * finePerDay;
            return {
                dias_atraso: loan[0].dias_atraso,
                valor,
                user_id: loan[0].user_id
            };
        }

        return null;
    }

    /**
     * Calculates the total amount of unpaid fines for a user
     * Sums all outstanding fines to get the total debt
     * @param {number} userId - The ID of the user
     * @returns {Promise<number>} The total amount owed in unpaid fines (0 if no fines)
     */
    static async getTotalByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT SUM(valor) as total FROM fine WHERE user_id = ? AND pago = FALSE`,
            [userId]
        );
        return rows[0].total || 0;
    }
}

module.exports = Fine;
