const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Category = require('../../models/Category');
const { authenticateToken, requireLibrarian } = require('../../middleware/auth');
const router = express.Router();

/**
 * GET /api/categories - List all categories with automatic translation
 *
 * @route GET /api/categories
 * @access Public
 * @param {Object} req - Express request object
 * @param {string} req.userLanguage - User's preferred language from middleware (pt, en, etc.)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Array of categories with translations and original names
 * @returns {Object} 500 - Internal server error
 * @description Retrieves all categories from the database.
 * Automatically translates category names and descriptions to the user's preferred language.
 * Always includes 'nome_original' field containing the original Portuguese name for URL routing.
 * This ensures consistent routing regardless of display language.
 * Translation is performed on 'nome' (name) and 'descricao' (description) fields.
 *
 * @example
 * // Request: GET /api/categories (with Accept-Language: en)
 * // Response:
 * [
 *   {
 *     "id": 1,
 *     "nome": "Science Fiction", // Translated
 *     "descricao": "Books about future and space", // Translated
 *     "nome_original": "Ficção Científica", // Original Portuguese
 *     "parent_id": null
 *   },
 *   {
 *     "id": 2,
 *     "nome": "History",
 *     "descricao": "Historical books",
 *     "nome_original": "História",
 *     "parent_id": null
 *   }
 * ]
 */
router.get('/', async (req, res) => {
    try {
        const language = req.userLanguage || 'pt';
        const categories = await Category.findAll(language);

        // Cache per-user since response varies by language cookie
        res.set('Cache-Control', 'private, max-age=3600');

        res.json(categories);
    } catch (error) {
        console.error('❌ [CATEGORIES] Erro ao buscar categorias:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/categories/top - Get top categories sorted by number of books
 *
 * @route GET /api/categories/top
 * @access Public
 * @param {Object} req - Express request object
 * @param {number} [req.query.limit] - Maximum number of categories to return (default: 6, max: 50)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Array of top categories with book count
 * @returns {Object} 500 - Internal server error
 * @description Retrieves the top categories by number of associated books.
 * Used primarily for navigation display to show the most popular categories.
 * Each category includes a book_count field indicating how many books are in that category.
 * Results are sorted by book count in descending order, with ties broken alphabetically.
 * Supports optional limit parameter to customize number of results.
 *
 * @example
 * // Request: GET /api/categories/top?limit=6
 * // Response:
 * [
 *   {
 *     "id": 7,
 *     "nome": "Gestão",
 *     "descricao": null,
 *     "parent_id": null,
 *     "book_count": 45
 *   },
 *   {
 *     "id": 6,
 *     "nome": "Direito",
 *     "descricao": null,
 *     "parent_id": null,
 *     "book_count": 38
 *   }
 * ]
 */
router.get('/top', async (req, res) => {
    try {
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 5, 1), 50);
        const language = req.userLanguage || 'pt';
        const categories = await Category.findTopByBookCount(limit, language);

        // Cache per-user since response varies by language cookie
        res.set('Cache-Control', 'private, max-age=3600');

        res.json(categories);
    } catch (error) {
        console.error('❌ [CATEGORIES] Erro ao buscar categorias principais:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/categories/:id - Retrieve a specific category by ID
 *
 * @route GET /api/categories/:id
 * @access Public
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Category ID
 * @param {string} req.userLanguage - User's preferred language from middleware (pt, en, etc.)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Category object with translation applied
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 404 - Category not found
 * @returns {Object} 500 - Internal server error
 * @description Retrieves detailed information about a specific category by its ID.
 * Automatically translates category name and description to the user's preferred language.
 * Translation is performed on 'nome' (name) and 'descricao' (description) fields.
 * Returns all category metadata including parent_id for hierarchical categories.
 *
 * @example
 * // Request: GET /api/categories/1 (with Accept-Language: en)
 * // Response:
 * {
 *   "id": 1,
 *   "nome": "Science Fiction", // Translated
 *   "descricao": "Books about future and space", // Translated
 *   "parent_id": null
 * }
 */
router.get('/:id', [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }

        // Add nome_original for URL routing (always the original Portuguese name)
        const categoryWithOriginal = {
            ...category,
            nome_original: category.nome  // Original name (Portuguese) used for URL routing
        };

        // Return category without translation - frontend handles i18n
        res.json(categoryWithOriginal);
    } catch (error) {
        console.error('Erro ao buscar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/categories - Create a new category
 *
 * @route POST /api/categories
 * @access Authenticated users
 * @param {Object} req - Express request object
 * @param {string} req.body.nome - Category name (required, max 255 characters)
 * @param {string} [req.body.descricao] - Category description (optional)
 * @param {number} [req.body.parent_id] - Parent category ID for hierarchical categories (optional)
 * @param {Object} res - Express response object
 * @returns {Object} 201 - Category created successfully with new category ID
 * @returns {Object} 400 - Validation errors (missing/invalid fields)
 * @returns {Object} 500 - Internal server error
 * @description Creates a new category in the library system.
 * Requires authentication but does not require librarian privileges.
 * Category name is required and must not exceed 255 characters.
 * Description is optional and can be any length.
 * Supports hierarchical categories through the parent_id field.
 * If parent_id is provided, creates a subcategory under the specified parent.
 *
 * @example
 * // Request body:
 * {
 *   "nome": "Science Fiction",
 *   "descricao": "Books exploring futuristic and scientific concepts",
 *   "parent_id": null
 * }
 * // Response:
 * {
 *   "message": "Categoria criada com sucesso",
 *   "id": 15
 * }
 */
router.post('/', authenticateToken, requireLibrarian, [
    body('nome').notEmpty().isLength({ max: 255 }),
    body('descricao').optional().isString(),
    body('parent_id').optional().isInt(),
    body('translations').optional().isObject()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const categoryId = await Category.createWithTranslations(req.body);

        res.status(201).json({
            message: 'Categoria criada com sucesso',
            id: categoryId
        });
    } catch (error) {
        console.error('Erro ao criar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/categories/:id - Update an existing category
 *
 * @route PUT /api/categories/:id
 * @access Librarian only
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Category ID to update
 * @param {string} req.body.nome - Updated category name (required, max 255 characters)
 * @param {string} [req.body.descricao] - Updated category description (optional)
 * @param {number} [req.body.parent_id] - Updated parent category ID (optional)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Category updated successfully
 * @returns {Object} 400 - Validation errors (invalid ID format or missing/invalid fields)
 * @returns {Object} 403 - Forbidden (user is not a librarian)
 * @returns {Object} 500 - Internal server error
 * @description Updates an existing category's information.
 * Requires authentication and librarian privileges.
 * Category name is required and must not exceed 255 characters.
 * Description and parent_id are optional.
 * Updating parent_id allows reorganizing category hierarchies.
 * Care should be taken to avoid circular parent-child relationships.
 *
 * @example
 * // Request to PUT /api/categories/15
 * {
 *   "nome": "Sci-Fi & Fantasy",
 *   "descricao": "Updated description for science fiction and fantasy books",
 *   "parent_id": 3
 * }
 * // Response:
 * {
 *   "message": "Categoria atualizada com sucesso"
 * }
 */
router.put('/:id', authenticateToken, requireLibrarian, [
    param('id').isInt(),
    body('nome').notEmpty().isLength({ max: 255 }),
    body('descricao').optional().isString(),
    body('parent_id').optional().isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await Category.update(req.params.id, req.body);

        res.json({ message: 'Categoria atualizada com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/categories/:id/translations - Retrieve stored translations for a category
 *
 * @route GET /api/categories/:id/translations
 * @access Public
 * @returns {Object} 200 - { en: { descricao: '...' }, fr: { ... }, es: { ... } }
 * @returns {Object} 404 - Category not found
 */
router.get('/:id/translations', [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }

        const rows = await Category.findTranslations(req.params.id);

        // Shape into { en: { translated_name: '...', translated_description: '...' }, ... }
        const result = {};
        for (const row of rows) {
            result[row.language_code] = {
                translated_name: row.translated_name,
                translated_description: row.translated_description
            };
        }

        res.json(result);
    } catch (error) {
        console.error('Erro ao buscar traduções da categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/categories/:id/translations - Update/insert translations for a category
 *
 * @route PUT /api/categories/:id/translations
 * @access Librarian only
 * @body {Object} translations - e.g. { en: { translated_name: '...', translated_description: '...' }, ... }
 * @returns {Object} 200 - Translations updated successfully
 */
router.put('/:id/translations', authenticateToken, requireLibrarian, [
    param('id').isInt(),
    body('translations').isObject()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ error: 'Categoria não encontrada' });
        }

        const { translations } = req.body;
        const supported = ['en', 'fr', 'es'];

        await Promise.all(
            supported
                .filter((lang) => translations[lang] && typeof translations[lang] === 'object')
                .filter((lang) => typeof translations[lang].translated_name === 'string')
                .map((lang) =>
                    Category.upsertTranslation(
                        req.params.id,
                        lang,
                        translations[lang].translated_name,
                        translations[lang].translated_description || null
                    )
                )
        );

        res.json({ message: 'Traduções atualizadas com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar traduções da categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * DELETE /api/categories/:id - Delete a category
 *
 * @route DELETE /api/categories/:id
 * @access Librarian only
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Category ID to delete
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Category deleted successfully
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 403 - Forbidden (user is not a librarian)
 * @returns {Object} 500 - Internal server error
 * @description Permanently deletes a category from the database.
 * Requires authentication and librarian privileges.
 * Note: This operation may fail if:
 * - The category has child categories (subcategories)
 * - The category is associated with existing books
 * Consider implementing cascade delete or preventing deletion of categories with dependencies.
 * Alternatively, implement soft delete to preserve data integrity.
 *
 * @example
 * // Request: DELETE /api/categories/15
 * // Response:
 * {
 *   "message": "Categoria deletada com sucesso"
 * }
 */
router.delete('/:id', authenticateToken, requireLibrarian, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await Category.delete(req.params.id);

        res.json({ message: 'Categoria deletada com sucesso' });
    } catch (error) {
        console.error('Erro ao deletar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
