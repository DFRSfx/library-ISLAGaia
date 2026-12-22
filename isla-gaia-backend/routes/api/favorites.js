const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const pool = require('../../config/database');
const Favorite = require('../../models/Favorite');
const { authenticateToken } = require('../../middleware/auth');

// ─── Citation format helpers ──────────────────────────────────────────────────

function parseAuthors(autoresStr) {
    if (!autoresStr) return [];
    return autoresStr.split('|').map(a => a.trim()).filter(Boolean);
}

function formatAuthorAPA(fullName) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    const lastName = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map(p => p[0].toUpperCase() + '.').join(' ');
    return `${lastName}, ${initials}`;
}

function formatAuthorsAPA(authors) {
    const f = authors.map(formatAuthorAPA);
    if (f.length === 1) return f[0];
    if (f.length === 2) return `${f[0]}, & ${f[1]}`;
    return `${f.slice(0, -1).join(', ')}, & ${f[f.length - 1]}`;
}

function generateAPA(book) {
    const authors = parseAuthors(book.autores);
    const authStr = authors.length > 0 ? formatAuthorsAPA(authors) : 'Autor desconhecido';
    // APA: if authStr already ends with "." (from initials), don't add another
    const authorPart = authStr.endsWith('.') ? authStr : `${authStr}.`;
    const year = book.ano || 'n.d.';
    const publisher = book.editora ? ` ${book.editora}.` : '';
    return `${authorPart} (${year}). ${book.titulo || 'Sem título'}.${publisher}`;
}


function generateRIS(book) {
    const authors = parseAuthors(book.autores);
    let ris = 'TY  - BOOK\n';
    authors.forEach(a => { ris += `AU  - ${a}\n`; });
    ris += `TI  - ${book.titulo || ''}\n`;
    if (book.ano) ris += `PY  - ${book.ano}\n`;
    if (book.editora) ris += `PB  - ${book.editora}\n`;
    if (book.isbn) ris += `SN  - ${book.isbn}\n`;
    ris += 'ER  -';
    return ris;
}

function generateBibTeX(book) {
    const authors = parseAuthors(book.autores);
    const firstAuthor = authors[0] || '';
    const lastNameRaw = firstAuthor.split(/\s+/).pop() || firstAuthor;
    const lastName = lastNameRaw.toLowerCase().replace(/[^a-z]/gi, '');
    const year = book.ano || '';
    const key = `${lastName}${year}`;
    const fields = [];
    if (authors.length > 0) fields.push(`  author    = {${authors.join(' and ')}}`);
    fields.push(`  title     = {${(book.titulo || '').replace(/[{}]/g, '')}}`);
    if (year) fields.push(`  year      = {${year}}`);
    if (book.editora) fields.push(`  publisher = {${book.editora}}`);
    if (book.isbn) fields.push(`  isbn      = {${book.isbn}}`);
    return `@book{${key},\n${fields.join(',\n')}\n}`;
}

function generateABNT(book) {
    const authors = parseAuthors(book.autores);
    const authStr = authors.length > 0
        ? authors.map(a => {
            const parts = a.trim().split(/\s+/);
            const lastName = parts[parts.length - 1].toUpperCase();
            const firstNames = parts.slice(0, -1).join(' ');
            return firstNames ? `${lastName}, ${firstNames}` : lastName;
        }).join('; ')
        : 'AUTOR DESCONHECIDO';
    const publisher = book.editora ? `${book.editora}, ` : '';
    return `${authStr}. ${book.titulo || 'Sem título'}. ${publisher}${book.ano || 'n.d.'}.`;
}

function generateMLA(book) {
    const authors = parseAuthors(book.autores);
    const firstAuthor = authors[0] || 'Autor Desconhecido';
    const year = book.ano || 'n.d.';
    const publisher = book.editora ? `${book.editora}, ` : '';
    return `${firstAuthor}. ${book.titulo || 'Sem título'}. ${publisher}${year}.`;
}

function generateChicago(book) {
    const authors = parseAuthors(book.autores);
    const authStr = authors.length > 0 ? formatAuthorsAPA(authors) : 'Autor Desconhecido';
    const authorPart = authStr.endsWith('.') ? authStr : `${authStr}.`;
    const year = book.ano || 'n.d.';
    const publisher = book.editora ? ` ${book.editora}.` : '';
    return `${authorPart} ${year}. ${book.titulo || 'Sem título'}.${publisher}`;
}

function generateCSV(books) {
    const esc = (v) => {
        let str = String(v ?? '');
        if (/^[=+\-@\t\r]/.test(str)) {
            str = `'${str}`;
        }
        return `"${str.replace(/"/g, '""')}"`;
    };
    const header = 'author,title,year,publisher,isbn';
    const rows = books.map(b => {
        const authStr = parseAuthors(b.autores).join('; ');
        return [esc(authStr), esc(b.titulo), b.ano || '', esc(b.editora), esc(b.isbn)].join(',');
    });
    return [header, ...rows].join('\n');
}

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

/**
 * @route POST /api/favorites/export
 * @desc Exports citations for selected favorite books in the requested format
 * @access Private
 */
router.post('/export', authenticateToken, [
    body('book_ids').isArray({ min: 1, max: 500 }),
    body('book_ids.*').isInt({ min: 1 }),
    body('format').isIn(['apa', 'abnt', 'mla', 'chicago', 'ris', 'bibtex', 'csv'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.user.id;
        const { format } = req.body;
        const book_ids = [...new Set(req.body.book_ids.map(Number))];

        // Verify all requested books are actually in the user's favorites
        const placeholders = book_ids.map(() => '?').join(',');
        const [favCheck] = await pool.execute(
            `SELECT book_id FROM favorites WHERE user_id = ? AND book_id IN (${placeholders})`,
            [userId, ...book_ids]
        );
        if (favCheck.length !== book_ids.length) {
            return res.status(403).json({ error: 'Um ou mais recursos não pertencem aos seus favoritos' });
        }

        // Fetch full book data with authors (pipe-separated to avoid comma collision)
        const [books] = await pool.execute(
            `SELECT b.id, b.titulo, b.ano, b.editora, b.isbn,
                    GROUP_CONCAT(a.nome ORDER BY a.nome SEPARATOR '|') as autores
             FROM books b
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE b.id IN (${placeholders})
             GROUP BY b.id, b.titulo, b.ano, b.editora, b.isbn`,
            [...book_ids]
        );

        let content, contentType, extension;

        switch (format) {
            case 'apa':
                content = books.map(generateAPA).join('\n\n');
                contentType = 'text/plain';
                extension = 'txt';
                break;
            case 'abnt':
                content = books.map(generateABNT).join('\n\n');
                contentType = 'text/plain';
                extension = 'txt';
                break;
            case 'mla':
                content = books.map(generateMLA).join('\n\n');
                contentType = 'text/plain';
                extension = 'txt';
                break;
            case 'chicago':
                content = books.map(generateChicago).join('\n\n');
                contentType = 'text/plain';
                extension = 'txt';
                break;
            case 'ris':
                content = books.map(generateRIS).join('\n\n');
                contentType = 'application/x-research-info-systems';
                extension = 'ris';
                break;
            case 'bibtex':
                content = books.map(generateBibTeX).join('\n\n');
                contentType = 'application/x-bibtex';
                extension = 'bib';
                break;
            case 'csv':
                content = generateCSV(books);
                contentType = 'text/csv';
                extension = 'csv';
                break;
        }

        const filename = `referencias_${new Date().toISOString().split('T')[0]}.${extension}`;
        res.setHeader('Content-Type', `${contentType}; charset=utf-8`);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(content);
    } catch (error) {
        console.error('Error exporting citations:', error);
        res.status(500).json({ error: 'Erro ao exportar citações' });
    }
});

module.exports = router;
