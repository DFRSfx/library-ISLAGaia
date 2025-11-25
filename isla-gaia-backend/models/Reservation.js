const pool = require('../config/database');

/**
 * Reservation model for managing book reservations/holds
 * Allows users to reserve books when no copies are available
 * Handles reservation queue, notifications, and expiration
 */
class Reservation {
    /**
     * Creates a new book reservation
     * Initial status is set to 'pendente' (pending)
     * @param {Object} reservationData - The reservation data to create
     * @param {number} reservationData.user_id - ID of the user making the reservation
     * @param {number} reservationData.book_id - ID of the book being reserved
     * @returns {Promise<number>} The ID of the newly created reservation
     */
    static async create(reservationData) {
        const { user_id, book_id } = reservationData;
        const [result] = await pool.execute(
            `INSERT INTO reservation (user_id, book_id, estado)
             VALUES (?, ?, 'pendente')`,
            [user_id, book_id]
        );
        return result.insertId;
    }

    /**
     * Finds a reservation by its unique ID
     * Includes user information and book details
     * @param {number} id - The unique identifier of the reservation
     * @returns {Promise<Object|undefined>} Reservation object with full details if found, undefined otherwise
     * @property {string} user_nome - User's name
     * @property {string} email - User's email
     * @property {string} titulo - Book title
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT r.*, u.nome as user_nome, u.email, b.titulo
             FROM reservation r
             INNER JOIN users u ON r.user_id = u.id
             INNER JOIN books b ON r.book_id = b.id
             WHERE r.id = ?`,
            [id]
        );
        return rows[0];
    }

    /**
     * Retrieves all pending reservations for a specific user
     * Includes book details, author names, and queue position
     * Results are ordered by reservation date (earliest first)
     * @param {number} userId - The ID of the user
     * @returns {Promise<Array<Object>>} Array of pending reservation objects with details
     * @property {string} titulo - Book title
     * @property {string} tipo - Resource type
     * @property {string} autores - Comma-separated list of author names
     * @property {number} position - User's position in the reservation queue for this book
     */
    static async findByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT r.*, b.titulo, b.tipo,
                    GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') as autores,
                    (SELECT COUNT(*) + 1 FROM reservation r2 
                     WHERE r2.book_id = r.book_id 
                     AND r2.estado = 'pendente' 
                     AND r2.data_reserva < r.data_reserva) as position
             FROM reservation r
             INNER JOIN books b ON r.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE r.user_id = ? AND r.estado = 'pendente'
             GROUP BY r.id, b.titulo, b.tipo
             ORDER BY r.data_reserva ASC`,
            [userId]
        );
        return rows;
    }

    /**
     * Cancels a reservation
     * Updates the reservation status to 'cancelada' (cancelled)
     * @param {number} id - The ID of the reservation to cancel
     * @returns {Promise<void>}
     */
    static async cancel(id) {
        await pool.execute(
            `UPDATE reservation SET estado = 'cancelada' WHERE id = ?`,
            [id]
        );
    }

    /**
     * Marks a reservation as available for pickup
     * Updates status to 'disponivel' and records notification timestamp
     * Called when the reserved book becomes available
     * @param {number} id - The ID of the reservation to mark as available
     * @returns {Promise<void>}
     */
    static async markAsAvailable(id) {
        await pool.execute(
            `UPDATE reservation SET estado = 'disponivel', notified_at = NOW() WHERE id = ?`,
            [id]
        );
    }

    /**
     * Finds the next pending reservation for a specific book
     * Returns the oldest pending reservation (first in queue)
     * Used to notify the next user when a book is returned
     * @param {number} bookId - The ID of the book
     * @returns {Promise<Object|undefined>} The next pending reservation if exists, undefined otherwise
     */
    static async findPendingByBookId(bookId) {
        const [rows] = await pool.execute(
            `SELECT * FROM reservation
             WHERE book_id = ? AND estado = 'pendente'
             ORDER BY data_reserva ASC
             LIMIT 1`,
            [bookId]
        );
        return rows[0];
    }

    /**
     * Expires old available reservations that weren't picked up
     * Changes status to 'expirada' for reservations available for more than 48 hours
     * Should be run periodically (e.g., daily via cron job)
     * @returns {Promise<void>}
     */
    static async expireOldReservations() {
        await pool.execute(
            `UPDATE reservation
             SET estado = 'expirada'
             WHERE estado = 'disponivel' AND notified_at < DATE_SUB(NOW(), INTERVAL 48 HOUR)`
        );
    }
}

module.exports = Reservation;
