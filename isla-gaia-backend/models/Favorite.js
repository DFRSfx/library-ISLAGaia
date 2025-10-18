const pool = require('../config/database');

class Favorite {
    // Obter todos os favoritos de um utilizador
    static async findByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT f.id, f.book_id, f.created_at,
             b.titulo, b.tipo, b.ano, b.imagens,
             GROUP_CONCAT(DISTINCT a.nome) as autores
             FROM favorites f
             JOIN books b ON f.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE f.user_id = ?
             GROUP BY f.id, f.book_id, f.created_at, b.titulo, b.tipo, b.ano, b.imagens
             ORDER BY f.created_at DESC`,
            [userId]
        );

        // Parse JSON de imagens
        return rows.map(fav => {
            if (fav.imagens) {
                try {
                    fav.imagens = JSON.parse(fav.imagens);
                } catch {
                    fav.imagens = [];
                }
            } else {
                fav.imagens = [];
            }
            return fav;
        });
    }

    // Adicionar favorito
    static async create(userId, bookId) {
        try {
            const [result] = await pool.execute(
                'INSERT INTO favorites (user_id, book_id) VALUES (?, ?)',
                [userId, bookId]
            );
            return result.insertId;
        } catch (error) {
            // Se já existe (erro de chave única), retorna null
            if (error.code === 'ER_DUP_ENTRY') {
                return null;
            }
            throw error;
        }
    }

    // Remover favorito
    static async delete(userId, bookId) {
        const [result] = await pool.execute(
            'DELETE FROM favorites WHERE user_id = ? AND book_id = ?',
            [userId, bookId]
        );
        return result.affectedRows > 0;
    }

    // Verificar se um livro é favorito
    static async isFavorite(userId, bookId) {
        const [rows] = await pool.execute(
            'SELECT id FROM favorites WHERE user_id = ? AND book_id = ?',
            [userId, bookId]
        );
        return rows.length > 0;
    }

    // Contar favoritos de um utilizador
    static async countByUserId(userId) {
        const [rows] = await pool.execute(
            'SELECT COUNT(*) as count FROM favorites WHERE user_id = ?',
            [userId]
        );
        return rows[0].count;
    }
}

module.exports = Favorite;
