const pool = require('../config/database');

/**
 * Author model for managing author data in the library system
 * Handles CRUD operations for authors and their biographical information
 */
class Author {
    /**
     * Finds an author by their unique ID
     * @param {number} id - The unique identifier of the author
     * @returns {Promise<Object|undefined>} Author object if found, undefined otherwise
     * @property {number} id - Author's unique identifier
     * @property {string} nome - Author's name
     * @property {string|null} bio - Author's biography
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM authors WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    /**
     * Retrieves all authors from the database
     * Authors are returned in alphabetical order by name
     * @returns {Promise<Array<Object>>} Array of all author objects
     * @property {number} id - Author's unique identifier
     * @property {string} nome - Author's name
     * @property {string|null} bio - Author's biography
     */
    static async findAll() {
        const [rows] = await pool.execute(
            'SELECT * FROM authors ORDER BY nome ASC'
        );
        return rows;
    }

    /**
     * Creates a new author in the database
     * @param {Object} authorData - The author data to create
     * @param {string} authorData.nome - The author's name (required)
     * @param {string} [authorData.bio] - The author's biography (optional)
     * @returns {Promise<number>} The ID of the newly created author
     */
    static async create(authorData) {
        const { nome, bio } = authorData;
        const [result] = await pool.execute(
            'INSERT INTO authors (nome, bio) VALUES (?, ?)',
            [nome, bio || null]
        );
        return result.insertId;
    }

    /**
     * Updates an existing author's information
     * @param {number} id - The ID of the author to update
     * @param {Object} authorData - The updated author data
     * @param {string} authorData.nome - The author's name
     * @param {string} [authorData.bio] - The author's biography (optional)
     * @returns {Promise<void>}
     */
    static async update(id, authorData) {
        const { nome, bio } = authorData;
        await pool.execute(
            'UPDATE authors SET nome = ?, bio = ? WHERE id = ?',
            [nome, bio || null, id]
        );
    }

    /**
     * Deletes an author from the database
     * Note: This may fail if the author is referenced by existing books
     * @param {number} id - The ID of the author to delete
     * @returns {Promise<void>}
     * @throws {Error} If the author is referenced by books (foreign key constraint)
     */
    static async delete(id) {
        await pool.execute(
            'DELETE FROM authors WHERE id = ?',
            [id]
        );
    }

    /**
     * Searches for authors by name using partial matching
     * Search is case-insensitive and matches any part of the name
     * @param {string} searchTerm - The search term to match against author names
     * @returns {Promise<Array<Object>>} Array of matching authors, ordered alphabetically
     * @property {number} id - Author's unique identifier
     * @property {string} nome - Author's name
     * @property {string|null} bio - Author's biography
     */
    static async search(searchTerm) {
        const [rows] = await pool.execute(
            'SELECT * FROM authors WHERE nome LIKE ? ORDER BY nome ASC',
            [`%${searchTerm}%`]
        );
        return rows;
    }
}

module.exports = Author;
