const pool = require('../config/database');

class Loan {
    static async create(loanData) {
        const { user_id, copy_id, data_fim_prevista } = loanData;
        const [result] = await pool.execute(
            `INSERT INTO loan (user_id, copy_id, data_fim_prevista, estado)
             VALUES (?, ?, ?, 'activo')`,
            [user_id, copy_id, data_fim_prevista]
        );
        return result.insertId;
    }

    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT l.*, u.nome as user_nome, u.email,
                    c.codigo_exemplar, b.titulo, b.tipo
             FROM loan l
             INNER JOIN users u ON l.user_id = u.id
             INNER JOIN copy c ON l.copy_id = c.id
             INNER JOIN books b ON c.book_id = b.id
             WHERE l.id = ?`,
            [id]
        );
        return rows[0];
    }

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

    static async returnLoan(id) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // Atualizar empréstimo
            await connection.execute(
                `UPDATE loan SET estado = 'devolvido', data_devolucao = NOW() WHERE id = ?`,
                [id]
            );

            // Obter copy_id para atualizar disponibilidade
            const [loan] = await connection.execute(
                'SELECT copy_id FROM loan WHERE id = ?',
                [id]
            );

            if (loan.length > 0) {
                const copyId = loan[0].copy_id;

                // Atualizar disponibilidade do livro
                await connection.execute(
                    `UPDATE books b
                     INNER JOIN copy c ON b.id = c.book_id
                     SET b.disponibilidade_status = 'disponivel'
                     WHERE c.id = ?`,
                    [copyId]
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

    static async checkOverdue() {
        await pool.execute(
            `UPDATE loan
             SET estado = 'atrasado'
             WHERE estado = 'activo' AND data_fim_prevista < NOW()`
        );
    }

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

    static async countActiveByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado IN ('activo', 'atrasado')`,
            [userId]
        );
        return rows[0].count;
    }
}

module.exports = Loan;
