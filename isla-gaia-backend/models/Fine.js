const pool = require('../config/database');

class Fine {
    static async create(fineData) {
        const { user_id, loan_id, valor } = fineData;
        const [result] = await pool.execute(
            `INSERT INTO fine (user_id, loan_id, valor)
             VALUES (?, ?, ?)`,
            [user_id, loan_id, valor]
        );
        return result.insertId;
    }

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

    static async markAsPaid(id) {
        await pool.execute(
            `UPDATE fine SET pago = TRUE, data_pago = NOW() WHERE id = ?`,
            [id]
        );
    }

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

    static async getTotalByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT SUM(valor) as total FROM fine WHERE user_id = ? AND pago = FALSE`,
            [userId]
        );
        return rows[0].total || 0;
    }
}

module.exports = Fine;
