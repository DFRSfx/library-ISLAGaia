const pool = require('../config/database');

/**
 * Favorite model for managing user book favorites/wishlist
 * Allows users to mark books as favorites for quick access
 * Handles CRUD operations for favorite book associations
 */
class Favorite {
    /**
     * Retrieves all favorite books for a specific user
     * Includes book details, author information, and images
     * Results are ordered by when they were favorited (newest first)
     * @param {number} userId - The ID of the user
     * @returns {Promise<Array<Object>>} Array of favorite book objects with details
     * @property {number} id - Favorite record ID
     * @property {number} book_id - Book's unique identifier
     * @property {Date} created_at - When the book was favorited
     * @property {string} titulo - Book title
     * @property {string} tipo - Resource type (livro, artigo, multimedia)
     * @property {number} ano - Publication year
     * @property {Array} imagens - Array of image URLs (parsed from JSON)
     * @property {string} autores - Comma-separated list of author names
     */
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

    /**
     * Adds a book to a user's favorites
     * Prevents duplicate favorites using unique constraint
     * @param {number} userId - The ID of the user
     * @param {number} bookId - The ID of the book to favorite
     * @returns {Promise<number|null>} The ID of the newly created favorite, or null if already exists
     * @throws {Error} Database errors other than duplicate entry
     */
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

    /**
     * Removes a book from a user's favorites
     * @param {number} userId - The ID of the user
     * @param {number} bookId - The ID of the book to unfavorite
     * @returns {Promise<boolean>} True if the favorite was removed, false if it didn't exist
     */
    static async delete(userId, bookId) {
        const [result] = await pool.execute(
            'DELETE FROM favorites WHERE user_id = ? AND book_id = ?',
            [userId, bookId]
        );
        return result.affectedRows > 0;
    }

    /**
     * Checks if a specific book is in a user's favorites
     * Useful for displaying favorite status in UI (e.g., filled/unfilled heart icon)
     * @param {number} userId - The ID of the user
     * @param {number} bookId - The ID of the book to check
     * @returns {Promise<boolean>} True if the book is favorited by the user, false otherwise
     */
    static async isFavorite(userId, bookId) {
        const [rows] = await pool.execute(
            'SELECT id FROM favorites WHERE user_id = ? AND book_id = ?',
            [userId, bookId]
        );
        return rows.length > 0;
    }

    /**
     * Counts the total number of favorites for a user
     * Used for user statistics and dashboard displays
     * @param {number} userId - The ID of the user
     * @returns {Promise<number>} The total count of favorited books
     */
    static async countByUserId(userId) {
        const [rows] = await pool.execute(
            'SELECT COUNT(*) as count FROM favorites WHERE user_id = ?',
            [userId]
        );
        return rows[0].count;
    }
}

module.exports = Favorite;
