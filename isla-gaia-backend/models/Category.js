const pool = require('../config/database');
const translationService = require('../services/translationService');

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
    static async findAll(language = 'pt') {
        if (language === 'pt') {
            const [rows] = await pool.execute(
                'SELECT *, nome AS nome_original FROM category ORDER BY nome ASC'
            );
            return rows;
        }

        const [rows] = await pool.execute(
            `SELECT c.id,
                    COALESCE(ct.translated_name, c.nome) AS nome,
                    c.nome AS nome_original,
                    COALESCE(ct.translated_description, c.descricao) AS descricao,
                    c.parent_id
             FROM category c
             LEFT JOIN category_translations ct ON c.id = ct.category_id
                  AND ct.language_code = ?
             ORDER BY c.nome ASC`,
            [language]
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
    static async findTopByBookCount(limit = 6, language = 'pt') {
        if (language === 'pt') {
            const [rows] = await pool.execute(
                `SELECT c.id, c.nome, c.nome AS nome_original, c.descricao, c.parent_id, COUNT(bc.book_id) AS book_count
                 FROM category c
                 LEFT JOIN book_category bc ON c.id = bc.category_id
                 GROUP BY c.id, c.nome, c.descricao, c.parent_id
                 ORDER BY book_count DESC, c.nome ASC
                 LIMIT ?`,
                [limit]
            );
            return rows;
        }

        const [rows] = await pool.execute(
            `SELECT c.id,
                    COALESCE(MAX(ct.translated_name), c.nome) AS nome,
                    c.nome AS nome_original,
                    c.descricao, c.parent_id,
                    COUNT(bc.book_id) AS book_count
             FROM category c
             LEFT JOIN category_translations ct ON c.id = ct.category_id
                  AND ct.language_code = ?
             LEFT JOIN book_category bc ON c.id = bc.category_id
             GROUP BY c.id, c.nome, c.descricao, c.parent_id
             ORDER BY book_count DESC, c.nome ASC
             LIMIT ?`,
            [language, limit]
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
     * Creates a new category and automatically translates nome + descricao into EN, FR, ES.
     * One row per language is inserted into category_translations with translated_name
     * and translated_description columns.
     * All DB inserts are wrapped in a transaction so a partial failure rolls everything back.
     * Translations happen before the transaction to avoid holding the connection open
     * during external API calls.
     *
     * @param {Object} categoryData
     * @param {string} categoryData.nome - Category name in Portuguese (required)
     * @param {string} [categoryData.descricao] - Description in Portuguese (optional)
     * @param {number} [categoryData.parent_id] - Parent category ID (optional)
     * @param {Object} [categoryData.translations] - Optional manual overrides per language
     *   e.g. { en: { translated_name: '...', translated_description: '...' }, ... }
     *   Empty string = auto-translate
     * @returns {Promise<number>} The new category's insertId
     */
    static async createWithTranslations(categoryData) {
        const { nome, descricao, parent_id, translations = {} } = categoryData;
        const langs = ['en', 'fr', 'es'];

        // Resolve translated_name and translated_description before opening the transaction
        // to avoid holding a DB connection open during external API calls.
        const translationRows = {};
        await Promise.all(
            langs.map(async (lang) => {
                const manualName = translations[lang]?.translated_name?.trim();
                const translatedName = manualName
                    ? manualName
                    : await translationService.translate(nome, lang, 'pt');

                let translatedDescription = null;
                if (descricao) {
                    const manualDesc = translations[lang]?.translated_description?.trim();
                    translatedDescription = manualDesc
                        ? manualDesc
                        : await translationService.translate(descricao, lang, 'pt');
                }

                translationRows[lang] = { translatedName, translatedDescription };
            })
        );

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [result] = await connection.execute(
                'INSERT INTO category (nome, descricao, parent_id) VALUES (?, ?, ?)',
                [nome, descricao || null, parent_id || null]
            );
            const categoryId = result.insertId;

            // One row per language with both translated_name and translated_description
            await Promise.all(
                langs.map((lang) =>
                    connection.execute(
                        `INSERT INTO category_translations (category_id, language_code, translated_name, translated_description)
                         VALUES (?, ?, ?, ?)`,
                        [categoryId, lang, translationRows[lang].translatedName, translationRows[lang].translatedDescription]
                    )
                )
            );

            await connection.commit();
            return categoryId;
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    }

    /**
     * Returns all stored translations for a category.
     * @param {number} categoryId
     * @returns {Promise<Array<{language_code: string, translated_name: string, translated_description: string|null}>>}
     */
    static async findTranslations(categoryId) {
        const [rows] = await pool.execute(
            'SELECT language_code, translated_name, translated_description FROM category_translations WHERE category_id = ? ORDER BY language_code',
            [categoryId]
        );
        return rows;
    }

    /**
     * Inserts or updates the translation row for a given (category, language) pair.
     * Uses INSERT ... ON DUPLICATE KEY UPDATE to handle both insert and update atomically.
     * @param {number} categoryId
     * @param {string} languageCode - 'en' | 'fr' | 'es'
     * @param {string} translatedName
     * @param {string|null} [translatedDescription]
     */
    static async upsertTranslation(categoryId, languageCode, translatedName, translatedDescription = null) {
        await pool.execute(
            `INSERT INTO category_translations (category_id, language_code, translated_name, translated_description)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               translated_name = VALUES(translated_name),
               translated_description = VALUES(translated_description)`,
            [categoryId, languageCode, translatedName, translatedDescription]
        );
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
