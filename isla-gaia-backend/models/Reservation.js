const pool = require('../config/database');
const { getReservationExpiryHours } = require('../utils/settingsHelper');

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
     * Retrieves all active reservations for a specific user
     * Includes pending (waiting) and available (ready for pickup) reservations
     * Includes book details, author names, and queue position
     * Results are ordered by reservation date (earliest first)
     * @param {number} userId - The ID of the user
     * @returns {Promise<Array<Object>>} Array of reservation objects with details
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
                     AND r2.estado IN ('pendente', 'disponivel')
                     AND r2.data_reserva < r.data_reserva) as position
             FROM reservation r
             INNER JOIN books b ON r.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE r.user_id = ? AND r.estado IN ('pendente', 'disponivel')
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
     * Changes status to 'expirada' for reservations available longer than configured hours
     * Should be run periodically (e.g., daily via cron job)
     * @returns {Promise<void>}
     */
    static async expireOldReservations() {
        const expiryHours = getReservationExpiryHours();
        const expiryDate = new Date(Date.now() - expiryHours * 60 * 60 * 1000);

        await pool.execute(
            `UPDATE reservation
             SET estado = 'expirada'
             WHERE estado = 'disponivel' AND notified_at < ?`,
            [expiryDate]
        );
    }

    /**
     * Verifica se utilizador já tem uma reserva pendente para o livro
     * @param {number} userId
     * @param {number} bookId
     * @returns {Promise<boolean>} true se existe reserva pendente duplicada
     */
    static async checkDuplicateReservation(userId, bookId) {
        const [rows] = await pool.execute(
            `SELECT id FROM reservation
             WHERE user_id = ? AND book_id = ? AND estado = 'pendente'`,
            [userId, bookId]
        );
        return rows.length > 0;
    }

    /**
     * Verifica disponibilidade de stock do livro
     * @param {number} bookId
     * @returns {Promise<Object>} {hasStock: boolean, stock: number}
     */
    static async checkBookAvailability(bookId) {
        const [rows] = await pool.execute(
            `SELECT (SELECT COUNT(*) FROM copy c
                     WHERE c.book_id = b.id AND c.ativo = 1
                     AND c.id NOT IN (SELECT l.copy_id FROM loan l WHERE l.estado IN ('activo','atrasado'))
                    ) AS stock
             FROM books b WHERE b.id = ?`,
            [bookId]
        );
        if (rows.length === 0) {
            return { hasStock: false, stock: 0 };
        }
        return { hasStock: rows[0].stock > 0, stock: rows[0].stock };
    }

    /**
     * Lista todas as reservas com paginação e filtros (para admin)
     * @param {Object} filters - {estado, bookId, limit, offset}
     * @returns {Promise<Array>} Array de reservas com detalhes
     */
    static async getAllReservations(filters = {}) {
        const { estado, bookId, limit = 50, offset = 0 } = filters;

        let query = `
            SELECT r.*, u.nome as user_nome, u.email, u.numero_interno,
                   b.titulo,
                   (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1
                    AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))
                   ) as stock,
                   (SELECT COUNT(*) FROM reservation r2
                    WHERE r2.book_id = r.book_id AND r2.estado IN ('pendente', 'disponivel')
                    AND r2.data_reserva < r.data_reserva) as position
            FROM reservation r
            INNER JOIN users u ON r.user_id = u.id
            INNER JOIN books b ON r.book_id = b.id
            WHERE 1=1`;

        const params = [];
        if (estado) {
            query += ` AND r.estado = ?`;
            params.push(estado);
        }
        if (bookId) {
            query += ` AND r.book_id = ?`;
            params.push(bookId);
        }

        query += ` ORDER BY r.data_reserva ASC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    /**
     * Retorna a fila de espera de um livro específico
     * Includes both pending (waiting) and available (ready for pickup) reservations
     * @param {number} bookId
     * @returns {Promise<Array>} Array ordenado de reservas ativas
     */
    static async getQueueByBook(bookId) {
        const [rows] = await pool.execute(
            `SELECT r.*, u.nome as user_nome, u.email, u.numero_interno,
                    (SELECT COUNT(*) + 1 FROM reservation r2
                     WHERE r2.book_id = r.book_id AND r2.estado IN ('pendente', 'disponivel')
                     AND r2.data_reserva < r.data_reserva) as position
             FROM reservation r
             INNER JOIN users u ON r.user_id = u.id
             WHERE r.book_id = ? AND r.estado IN ('pendente', 'disponivel')
             ORDER BY r.data_reserva ASC`,
            [bookId]
        );
        return rows;
    }

    /**
     * Reordena a fila de espera de um livro (altera ordem de reservas)
     * @param {number} bookId
     * @param {Array} newOrder - Array com {reservationId, newPosition}
     * @returns {Promise<void>}
     */
    static async reorderQueue(bookId, newOrder) {
        if (!Array.isArray(newOrder) || newOrder.length === 0) {
            return;
        }
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const reservationIds = [...new Set(newOrder.map(item => Number(item.reservationId)))];
            if (reservationIds.some(id => !Number.isInteger(id) || id <= 0) || reservationIds.length !== newOrder.length) {
                await connection.rollback();
                throw new Error('Invalid reservation IDs for this book');
            }
            const placeholders = reservationIds.map(() => '?').join(',');

            // Validar que todas as reservas pertencem a este livro
            const [existing] = await connection.execute(
                `SELECT id FROM reservation
                 WHERE id IN (${placeholders}) AND book_id = ? AND estado = 'pendente'`,
                [...reservationIds, bookId]
            );

            if (existing.length !== reservationIds.length) {
                await connection.rollback();
                throw new Error('Invalid reservation IDs for this book');
            }

            // Reordenar utilizando timestamps (data_reserva)
            // Base: 2000-01-01 00:00:00, cada posição adiciona N segundos
            const baseDate = new Date('2000-01-01T00:00:00Z');
            for (const item of newOrder) {
                const newDate = new Date(baseDate);
                newDate.setSeconds(newDate.getSeconds() + item.newPosition * 60); // +1min por posição

                await connection.execute(
                    `UPDATE reservation SET data_reserva = ? WHERE id = ?`,
                    [newDate, item.reservationId]
                );
            }

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }
}

module.exports = Reservation;
