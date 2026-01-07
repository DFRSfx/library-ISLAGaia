const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Author = require('../models/Author');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const translationService = require('../services/translationService');
const router = express.Router();

/**
 * GET /api/authors - List all authors with optional search
 *
 * @route GET /api/authors
 * @access Public
 * @param {Object} req - Express request object
 * @param {string} [req.query.search] - Optional search term to filter authors by name
 * @param {string} req.userLanguage - User's preferred language from middleware (pt, en, etc.)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Array of authors
 * @returns {Object} 400 - Validation errors
 * @returns {Object} 500 - Internal server error
 * @description Retrieves a list of all authors or searches authors by name.
 * If a search term is provided, filters authors whose names contain the search term.
 * Automatically translates author biographies to the user's preferred language if not Portuguese.
 * Translation is performed on the 'bio' field using the translation service.
 *
 * @example
 * // Request: GET /api/authors?search=Rowling
 * // Response:
 * [
 *   {
 *     "id": 1,
 *     "nome": "J.K. Rowling",
 *     "bio": "British author, best known for the Harry Potter series"
 *   }
 * ]
 */
router.get('/', [
    query('search').optional().isString()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        let authors;
        if (req.query.search) {
            authors = await Author.search(req.query.search);
        } else {
            authors = await Author.findAll();
        }

        // Get user's language from middleware
        const targetLang = req.userLanguage;

        // Translate authors if language is not Portuguese (default)
        if (targetLang !== 'pt') {
            const translatedAuthors = await translationService.translateObjects(
                authors,
                ['bio'],
                targetLang,
                'pt'
            );
            return res.json(translatedAuthors);
        }

        res.json(authors);
    } catch (error) {
        console.error('Erro ao buscar autores:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/authors/:id - Retrieve a specific author by ID
 *
 * @route GET /api/authors/:id
 * @access Public
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Author ID
 * @param {string} req.userLanguage - User's preferred language from middleware (pt, en, etc.)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Author object
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 404 - Author not found
 * @returns {Object} 500 - Internal server error
 * @description Retrieves detailed information about a specific author by their ID.
 * Automatically translates the author biography to the user's preferred language if not Portuguese.
 * Translation is performed on the 'bio' field using the translation service.
 *
 * @example
 * // Request: GET /api/authors/1
 * // Response:
 * {
 *   "id": 1,
 *   "nome": "J.K. Rowling",
 *   "bio": "British author, best known for the Harry Potter series"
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

        const author = await Author.findById(req.params.id);

        if (!author) {
            return res.status(404).json({ error: 'Autor não encontrado' });
        }

        // Get user's language from middleware
        const targetLang = req.userLanguage;

        // Translate author if language is not Portuguese (default)
        if (targetLang !== 'pt') {
            const translatedAuthor = await translationService.translateObject(
                author,
                ['bio'],
                targetLang,
                'pt'
            );
            return res.json(translatedAuthor);
        }

        res.json(author);
    } catch (error) {
        console.error('Erro ao buscar autor:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/authors - Create a new author
 *
 * @route POST /api/authors
 * @access Authenticated users
 * @param {Object} req - Express request object
 * @param {string} req.body.nome - Author name (required, max 255 characters)
 * @param {string} [req.body.bio] - Author biography (optional)
 * @param {Object} res - Express response object
 * @returns {Object} 201 - Author created successfully with new author ID
 * @returns {Object} 400 - Validation errors (missing/invalid fields)
 * @returns {Object} 500 - Internal server error
 * @description Creates a new author record in the database.
 * Requires authentication but does not require librarian privileges.
 * Author name is required and must not exceed 255 characters.
 * Biography is optional and can be any length.
 *
 * @example
 * // Request body:
 * {
 *   "nome": "George Orwell",
 *   "bio": "English novelist and essayist, known for 1984 and Animal Farm"
 * }
 * // Response:
 * {
 *   "message": "Autor criado com sucesso",
 *   "id": 42
 * }
 */
router.post('/', authenticateToken, [
    body('nome').notEmpty().isLength({ max: 255 }),
    body('bio').optional().isString()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const authorId = await Author.create(req.body);

        res.status(201).json({
            message: 'Autor criado com sucesso',
            id: authorId
        });
    } catch (error) {
        console.error('Erro ao criar autor:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/authors/:id - Update an existing author
 *
 * @route PUT /api/authors/:id
 * @access Librarian only
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Author ID to update
 * @param {string} req.body.nome - Updated author name (required, max 255 characters)
 * @param {string} [req.body.bio] - Updated author biography (optional)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Author updated successfully
 * @returns {Object} 400 - Validation errors (invalid ID format or missing/invalid fields)
 * @returns {Object} 403 - Forbidden (user is not a librarian)
 * @returns {Object} 500 - Internal server error
 * @description Updates an existing author's information.
 * Requires authentication and librarian privileges.
 * Author name is required and must not exceed 255 characters.
 * Biography is optional and can be updated or left unchanged.
 *
 * @example
 * // Request to PUT /api/authors/42
 * {
 *   "nome": "George Orwell",
 *   "bio": "Updated biography with more recent information"
 * }
 * // Response:
 * {
 *   "message": "Autor atualizado com sucesso"
 * }
 */
router.put('/:id', authenticateToken, requireLibrarian, [
    param('id').isInt(),
    body('nome').notEmpty().isLength({ max: 255 }),
    body('bio').optional().isString()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await Author.update(req.params.id, req.body);

        res.json({ message: 'Autor atualizado com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar autor:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * DELETE /api/authors/:id - Delete an author
 *
 * @route DELETE /api/authors/:id
 * @access Librarian only
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Author ID to delete
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Author deleted successfully
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 403 - Forbidden (user is not a librarian)
 * @returns {Object} 500 - Internal server error
 * @description Permanently deletes an author from the database.
 * Requires authentication and librarian privileges.
 * Note: This operation may fail if the author is associated with existing books.
 * Consider implementing cascade delete or preventing deletion of authors with associated books.
 *
 * @example
 * // Request: DELETE /api/authors/42
 * // Response:
 * {
 *   "message": "Autor deletado com sucesso"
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

        await Author.delete(req.params.id);

        res.json({ message: 'Autor deletado com sucesso' });
    } catch (error) {
        console.error('Erro ao deletar autor:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
