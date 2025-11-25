const express = require('express');
const router = express.Router();
const Favorite = require('../models/Favorite');
const { authenticateToken } = require('../middleware/auth');

/**
 * @route GET /api/favorites
 * @desc Retrieves all favorite books for the authenticated user
 * @access Private (requires authentication)
 *
 * @middleware authenticateToken - Validates JWT and attaches user to req.user
 *
 * @returns {Object} 200 - List of user's favorite books
 * @returns {Array} return.favorites - Array of favorite book objects with full book details
 *
 * @returns {Object} 401 - Unauthorized (invalid/missing token)
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro ao obter favoritos"
 *
 * @sideEffects
 * - Queries database for user's favorites with JOIN to books table
 * - Returns complete book information for each favorite
 * - Logs errors to console
 *
 * @security
 * - User can only see their own favorites
 * - userId extracted from validated JWT token
 *
 * @example
 * GET /api/favorites
 * Headers: { "Authorization": "Bearer eyJhbGciOiJ..." }
 * Response: {
 *   "favorites": [
 *     {
 *       "id": 1,
 *       "book_id": 123,
 *       "titulo": "Clean Code",
 *       "autores": ["Robert C. Martin"],
 *       "ano": 2008,
 *       "imagem": "/uploads/cleancode.jpg",
 *       "created_at": "2024-01-15T10:30:00.000Z"
 *     }
 *   ]
 * }
 */
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const favorites = await Favorite.findByUserId(userId);
        res.json({ favorites });
    } catch (error) {
        console.error('Error fetching favorites:', error);
        res.status(500).json({ error: 'Erro ao obter favoritos' });
    }
});

/**
 * @route POST /api/favorites
 * @desc Adds a book to the authenticated user's favorites list
 * @access Private (requires authentication)
 *
 * @middleware authenticateToken - Validates JWT and attaches user to req.user
 *
 * @param {Object} req.body - Request payload
 * @param {number} req.body.bookId - ID of the book to add to favorites
 *
 * @returns {Object} 201 - Favorite added successfully
 * @returns {string} return.message - "Favorito adicionado com sucesso"
 * @returns {number} return.favoriteId - ID of the created favorite record
 *
 * @returns {Object} 400 - Missing bookId
 * @returns {string} return.error - "bookId é obrigatório"
 *
 * @returns {Object} 401 - Unauthorized (invalid/missing token)
 *
 * @returns {Object} 409 - Book already in favorites
 * @returns {string} return.error - "Livro já está nos favoritos"
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro ao adicionar favorito"
 *
 * @sideEffects
 * - Inserts new record in favorites table
 * - Checks for duplicate favorites (userId + bookId unique constraint)
 * - Logs errors to console
 *
 * @security
 * - User can only add favorites to their own account
 * - userId extracted from validated JWT token (not from request body)
 * - Prevents duplicate favorites via database constraint
 *
 * @remarks
 * The database ensures uniqueness of (user_id, book_id) pairs.
 * If book is already favorited, returns 409 Conflict.
 *
 * @example
 * POST /api/favorites
 * Headers: { "Authorization": "Bearer eyJhbGciOiJ..." }
 * Body: { "bookId": 123 }
 * Response: {
 *   "message": "Favorito adicionado com sucesso",
 *   "favoriteId": 456
 * }
 */
router.post('/', authenticateToken, async (req, res) => {
    const startTime = Date.now();
    
    try {
        const userId = req.user.id;
        const { bookId } = req.body;
        

        if (!bookId) {
            return res.status(400).json({ error: 'bookId é obrigatório' });
        }

        const favoriteId = await Favorite.create(userId, bookId);
        

        if (favoriteId === null) {
            return res.status(409).json({ error: 'Livro já está nos favoritos' });
        }

        res.status(201).json({
            message: 'Favorito adicionado com sucesso',
            favoriteId
        });
        
    } catch (error) {
        console.error('Error adding favorite:', error);
        res.status(500).json({ error: 'Erro ao adicionar favorito' });
    }
});

/**
 * @route DELETE /api/favorites/:bookId
 * @desc Removes a book from the authenticated user's favorites list
 * @access Private (requires authentication)
 *
 * @middleware authenticateToken - Validates JWT and attaches user to req.user
 *
 * @param {string} req.params.bookId - ID of the book to remove from favorites
 *
 * @returns {Object} 200 - Favorite removed successfully
 * @returns {string} return.message - "Favorito removido com sucesso"
 *
 * @returns {Object} 401 - Unauthorized (invalid/missing token)
 *
 * @returns {Object} 404 - Favorite not found
 * @returns {string} return.error - "Favorito não encontrado"
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro ao remover favorito"
 *
 * @sideEffects
 * - Deletes record from favorites table
 * - Only deletes if both userId and bookId match
 * - Logs errors to console
 *
 * @security
 * - User can only remove their own favorites
 * - userId extracted from validated JWT token
 * - Cannot remove another user's favorites (SQL WHERE clause enforces this)
 *
 * @remarks
 * Returns 404 if:
 * - Book was never in favorites
 * - Favorite was already removed
 * - BookId doesn't exist
 * - Favorite belongs to another user
 *
 * @example
 * DELETE /api/favorites/123
 * Headers: { "Authorization": "Bearer eyJhbGciOiJ..." }
 * Response: {
 *   "message": "Favorito removido com sucesso"
 * }
 */
router.delete('/:bookId', authenticateToken, async (req, res) => {
    const startTime = Date.now();
    
    try {
        const userId = req.user.id;
        const { bookId } = req.params;
        

        const deleted = await Favorite.delete(userId, bookId);
        

        if (!deleted) {
            return res.status(404).json({ error: 'Favorito não encontrado' });
        }

        res.json({ message: 'Favorito removido com sucesso' });
        
    } catch (error) {
        console.error('Error removing favorite:', error);
        res.status(500).json({ error: 'Erro ao remover favorito' });
    }
});

/**
 * @route GET /api/favorites/check/:bookId
 * @desc Checks if a specific book is in the authenticated user's favorites
 * @access Private (requires authentication)
 *
 * @middleware authenticateToken - Validates JWT and attaches user to req.user
 *
 * @param {string} req.params.bookId - ID of the book to check
 *
 * @returns {Object} 200 - Check completed successfully
 * @returns {boolean} return.isFavorite - true if book is in favorites, false otherwise
 *
 * @returns {Object} 401 - Unauthorized (invalid/missing token)
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro ao verificar favorito"
 *
 * @sideEffects
 * - Queries database to check if favorite exists
 * - Logs errors to console
 *
 * @security
 * - User can only check their own favorites status
 * - userId extracted from validated JWT token
 *
 * @remarks
 * This endpoint is useful for:
 * - Displaying favorite button state in UI (filled/unfilled heart icon)
 * - Checking if book is favorited before showing book details
 * - Preventing unnecessary POST requests when book is already favorited
 *
 * Returns false if:
 * - Book is not in favorites
 * - BookId doesn't exist
 * - No error is thrown for non-existent books
 *
 * @example
 * GET /api/favorites/check/123
 * Headers: { "Authorization": "Bearer eyJhbGciOiJ..." }
 * Response: {
 *   "isFavorite": true
 * }
 */
router.get('/check/:bookId', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { bookId } = req.params;

        const isFavorite = await Favorite.isFavorite(userId, bookId);

        res.json({ isFavorite });
    } catch (error) {
        console.error('Error checking favorite:', error);
        res.status(500).json({ error: 'Erro ao verificar favorito' });
    }
});

module.exports = router;
