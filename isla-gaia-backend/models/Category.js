const pool = require('../config/database');

/**
 * Category model for managing book categories in the library system
 * Supports hierarchical categories with parent-child relationships
 * Handles CRUD operations for category data
 */
class Category {
    /**
     * Finds a category by its unique ID
     * @param {number} id - The unique identifier of the category
     * @returns {Promise<Object|undefined>} Category object if found, undefined otherwise
     * @property {number} id - Category's unique identifier
     * @property {string} nome - Category name
     * @property {string|null} descricao - Category description
     * @property {number|null} parent_id - ID of parent category (for hierarchical structure)
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM category WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    /**
     * Retrieves all categories from the database
     * Categories are returned in alphabetical order by name
     * @returns {Promise<Array<Object>>} Array of all category objects
     * @property {number} id - Category's unique identifier
     * @property {string} nome - Category name
     * @property {string|null} descricao - Category description
     * @property {number|null} parent_id - ID of parent category (for hierarchical structure)
     */
    static async findAll() {
        const [rows] = await pool.execute(
            'SELECT * FROM category ORDER BY nome ASC'
        );
        return rows;
    }

    /**
     * Retrieves top categories sorted by number of associated books
     * Used for navigation display to show most popular categories
     * @param {number} limit - Maximum number of categories to return (default: 6)
     * @returns {Promise<Array<Object>>} Array of top categories with book counts
     * @property {number} id - Category's unique identifier
     * @property {string} nome - Category name
     * @property {string|null} descricao - Category description
     * @property {number|null} parent_id - ID of parent category
     * @property {number} book_count - Number of books in this category
     */
    static async findTopByBookCount(limit = 6) {
        const [rows] = await pool.execute(
            `SELECT c.id, c.nome, c.descricao, c.parent_id, COUNT(bc.book_id) as book_count
             FROM category c
             LEFT JOIN book_category bc ON c.id = bc.category_id
             GROUP BY c.id, c.nome, c.descricao, c.parent_id
             ORDER BY book_count DESC, c.nome ASC
             LIMIT ?`,
            [limit]
        );
        return rows;
    }

    /**
     * Creates a new category in the database
     * Supports creating both top-level and child categories via parent_id
     * @param {Object} categoryData - The category data to create
     * @param {string} categoryData.nome - The category name (required)
     * @param {string} [categoryData.descricao] - The category description (optional)
     * @param {number} [categoryData.parent_id] - The parent category ID for hierarchical structure (optional)
     * @returns {Promise<number>} The ID of the newly created category
     */
    static async create(categoryData) {
        const { nome, descricao, parent_id } = categoryData;
        const [result] = await pool.execute(
            'INSERT INTO category (nome, descricao, parent_id) VALUES (?, ?, ?)',
            [nome, descricao || null, parent_id || null]
        );
        return result.insertId;
    }

    /**
     * Updates an existing category's information
     * @param {number} id - The ID of the category to update
     * @param {Object} categoryData - The updated category data
     * @param {string} categoryData.nome - The category name
     * @param {string} [categoryData.descricao] - The category description (optional)
     * @param {number} [categoryData.parent_id] - The parent category ID (optional, null for top-level)
     * @returns {Promise<void>}
     */
    static async update(id, categoryData) {
        const { nome, descricao, parent_id } = categoryData;
        await pool.execute(
            'UPDATE category SET nome = ?, descricao = ?, parent_id = ? WHERE id = ?',
            [nome, descricao || null, parent_id || null, id]
        );
    }

    /**
     * Deletes a category from the database
     * Note: This may fail if the category is referenced by existing books or child categories
     * @param {number} id - The ID of the category to delete
     * @returns {Promise<void>}
     * @throws {Error} If the category is referenced by books or has child categories (foreign key constraint)
     */
    static async delete(id) {
        await pool.execute(
            'DELETE FROM category WHERE id = ?',
            [id]
        );
    }
}

module.exports = Category;
