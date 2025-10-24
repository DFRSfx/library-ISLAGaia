const pool = require('../config/database');

class Reservation {
    static async create(reservationData) {
        const { user_id, book_id } = reservationData;
        const [result] = await pool.execute(
            `INSERT INTO reservation (user_id, book_id, estado)
             VALUES (?, ?, 'pendente')`,
            [user_id, book_id]
        );
        return result.insertId;
    }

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

    static async cancel(id) {
        await pool.execute(
            `UPDATE reservation SET estado = 'cancelada' WHERE id = ?`,
            [id]
        );
    }

    static async markAsAvailable(id) {
        await pool.execute(
            `UPDATE reservation SET estado = 'disponivel', notified_at = NOW() WHERE id = ?`,
            [id]
        );
    }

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

    static async expireOldReservations() {
        await pool.execute(
            `UPDATE reservation
             SET estado = 'expirada'
             WHERE estado = 'disponivel' AND notified_at < DATE_SUB(NOW(), INTERVAL 48 HOUR)`
        );
    }
}

module.exports = Reservation;
