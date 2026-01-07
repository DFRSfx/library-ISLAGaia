const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const Book = require('../models/Book');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const translationService = require('../services/translationService');
const { logAudit } = require('../utils/auditLog');
const router = express.Router();

/**
 * GET /api/books - List books with filters, search, and pagination
 *
 * @route GET /api/books
 * @access Public (with rate limiting)
 * @param {Object} req - Express request object
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=20] - Number of results per page (1-100)
 * @param {string} [req.query.search] - Search term for title, author, ISBN, etc.
 * @param {string} [req.query.type] - Filter by resource type (book, article, thesis, ebook)
 * @param {string} [req.query.tipo] - Alternative parameter for type (Portuguese)
 * @param {string} [req.query.language] - Filter by language (portuguese, english, spanish, french)
 * @param {string} [req.query.idioma] - Alternative parameter for language (Portuguese)
 * @param {string} [req.query.year] - Filter by year or year range (e.g., "2020" or "2020-2024")
 * @param {string} [req.query.ano] - Alternative parameter for year (Portuguese)
 * @param {string} [req.query.availability] - Filter by availability (available, borrowed, reserved, digital_only)
 * @param {string} [req.query.disponibilidade_status] - Alternative parameter for availability (Portuguese)
 * @param {number} [req.query.area] - Filter by area/category ID
 * @param {number} [req.query.category_id] - Alternative parameter for category ID
 * @param {string} req.userLanguage - User's preferred language from middleware (pt, en, etc.)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Paginated list of books with translation applied
 * @returns {Object} 400 - Validation errors
 * @returns {Object} 500 - Internal server error
 * @description Retrieves a paginated list of books with advanced filtering and search capabilities.
 * Supports filtering by type, language, year (including ranges), availability, and category.
 * Automatically translates book titles, subtitles, descriptions, and categories to user's language.
 * Publisher and author names remain in original language.
 * Supports both English and Portuguese parameter names for flexibility.
 *
 * @example
 * // Request: GET /api/books?search=Harry&type=book&year=2020-2024&page=1&limit=10
 * // Response:
 * {
 *   "data": [
 *     {
 *       "id": 1, "titulo": "Harry Potter", "tipo": "book",
 *       "disponibilidade_status": "disponivel", "ano": 2021
 *     }
 *   ],
 *   "pagination": { "page": 1, "limit": 10, "total": 1 }
 * }
 */
router.get('/', [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().isString(),
    query('type').optional().isIn(['book', 'article', 'thesis', 'ebook']),
    query('tipo').optional().isIn(['book', 'article', 'thesis', 'ebook']),
    query('language').optional().isString(),
    query('idioma').optional().isString(),
    query('year').optional().isString(),
    query('ano').optional().isString(),
    query('availability').optional().isIn(['available', 'borrowed', 'reserved', 'digital_only']),
    query('disponibilidade_status').optional().isIn(['disponivel', 'emprestado', 'reservado']),
    query('area').optional().isInt(),
    query('category_id').optional().isInt(),
    query('is_novidade').optional().custom((value) => {
        if (typeof value === 'string' && (value === 'true' || value === 'false')) {
            return true;
        }
        if (typeof value === 'boolean') {
            return true;
        }
        throw new Error('is_novidade must be a boolean');
    })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        // Map frontend parameters to backend parameters
        const filters = {};
        if (req.query.search) filters.search = req.query.search;

        // Type mapping (frontend sends lowercase, backend stores lowercase too)
        if (req.query.type || req.query.tipo) {
            filters.tipo = req.query.type || req.query.tipo;
        }

        // Language mapping
        const languageMap = {
            'portuguese': 'portuguese',
            'english': 'english',
            'spanish': 'spanish',
            'french': 'french'
        };
        if (req.query.language) {
            filters.idioma = languageMap[req.query.language] || req.query.language;
        } else if (req.query.idioma) {
            filters.idioma = req.query.idioma;
        }

        // Year mapping - support year ranges (e.g., "2020-2024")
        if (req.query.year) {
            const yearParam = req.query.year;
            if (yearParam.includes('-')) {
                const [startYear, endYear] = yearParam.split('-').map(y => parseInt(y));
                filters.ano_min = startYear;
                filters.ano_max = endYear;
            } else {
                filters.ano = parseInt(yearParam);
            }
        } else if (req.query.ano) {
            const yearParam = req.query.ano;
            if (yearParam.includes('-')) {
                const [startYear, endYear] = yearParam.split('-').map(y => parseInt(y));
                filters.ano_min = startYear;
                filters.ano_max = endYear;
            } else {
                filters.ano = parseInt(yearParam);
            }
        }

        // Availability mapping
        const availabilityMap = {
            'available': 'disponivel',
            'borrowed': 'emprestado',
            'reserved': 'reservado',
            'digital_only': 'digital_only'
        };
        if (req.query.availability) {
            filters.disponibilidade_status = availabilityMap[req.query.availability] || req.query.availability;
        } else if (req.query.disponibilidade_status) {
            filters.disponibilidade_status = req.query.disponibilidade_status;
        }

        // Area/Category mapping
        if (req.query.area) {
            filters.area = req.query.area;
        } else if (req.query.category_id) {
            filters.category_id = req.query.category_id;
        }

        // Novidade filter
        if (req.query.is_novidade !== undefined) {
            filters.is_novidade = req.query.is_novidade === 'true' || req.query.is_novidade === true;
        }

        const books = await Book.search(filters, limit, offset);

        // Get user's language from middleware
        const targetLang = req.userLanguage;

        // Translate books if language is not Portuguese (default)
        // Only translate: title, subtitle, description, categories
        // Keep original: publisher (editora), authors (autores)
        let translatedBooks = books;
        if (targetLang !== 'pt') {
            translatedBooks = await translationService.translateObjects(
                books,
                ['titulo', 'subtitulo', 'resumo', 'categorias'],
                targetLang,
                'pt'
            );
        }

        res.json({
            data: translatedBooks,
            pagination: {
                page,
                limit,
                total: translatedBooks.length
            }
        });
    } catch (error) {
        console.error('Erro ao buscar livros:', error);
        res.status(500).json({ error: 'Erro interno do servidor', message: error.message });
    }
});

/**
 * GET /api/books/:id - Retrieve detailed information about a specific book
 *
 * @route GET /api/books/:id
 * @access Public (with rate limiting)
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Book ID
 * @param {string} req.userLanguage - User's preferred language from middleware (pt, en, etc.)
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Detailed book information with translation applied
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 404 - Book not found
 * @returns {Object} 500 - Internal server error
 * @description Retrieves comprehensive details about a specific book by its ID.
 * Automatically translates book title, subtitle, description, and categories to user's language.
 * Publisher and author names remain in original language.
 * Returns all book metadata including ISBN, year, edition, pages, images, stock, and availability.
 *
 * @example
 * // Request: GET /api/books/123
 * // Response:
 * {
 *   "id": 123, "titulo": "Book Title", "subtitulo": "Subtitle",
 *   "resumo": "Description", "isbn": "978-1234567890", "ano": 2020,
 *   "idioma": "portuguese", "editora": "Publisher Name",
 *   "autores": ["Author Name"], "categorias": ["Category"],
 *   "stock": 5, "disponibilidade_status": "disponivel",
 *   "imagens": ["image1.jpg"]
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

        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        // Get user's language from middleware
        const targetLang = req.userLanguage;

        // Translate book if language is not Portuguese (default)
        // Only translate: title, subtitle, description, categories
        // Keep original: publisher (editora), authors (autores)
        if (targetLang !== 'pt') {
            const translatedBook = await translationService.translateObject(
                book,
                ['titulo', 'subtitulo', 'resumo', 'categorias'],
                targetLang,
                'pt'
            );
            return res.json(translatedBook);
        }

        res.json(book);
    } catch (error) {
        console.error('Erro ao buscar livro:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/books - Create a new book resource
 *
 * @route POST /api/books
 * @access Librarian only
 * @param {Object} req - Express request object
 * @param {string} req.body.tipo - Resource type (book, article, thesis, ebook) - required
 * @param {string} req.body.titulo - Book title (max 512 characters) - required
 * @param {string} [req.body.subtitulo] - Book subtitle (max 255 characters)
 * @param {string} [req.body.resumo] - Book description/summary
 * @param {string} [req.body.isbn] - ISBN number (max 50 characters)
 * @param {number} [req.body.ano] - Publication year
 * @param {string} [req.body.edicao] - Edition information (max 50 characters)
 * @param {string} [req.body.idioma] - Language (max 50 characters)
 * @param {number} [req.body.paginas] - Number of pages
 * @param {string} [req.body.editora] - Publisher name (max 255 characters)
 * @param {number[]} [req.body.authors] - Array of author IDs to associate with the book
 * @param {number[]} [req.body.categories] - Array of category IDs to associate with the book
 * @param {Object} res - Express response object
 * @returns {Object} 201 - Book created successfully with new book ID
 * @returns {Object} 400 - Validation errors (missing required fields or invalid data)
 * @returns {Object} 403 - Forbidden (user is not a librarian)
 * @returns {Object} 500 - Internal server error
 * @description Creates a new book resource in the library system.
 * Requires librarian authentication and privileges.
 * After creating the book record, associates it with specified authors and categories.
 * Creates an audit log entry with book creation details.
 * The book is created with default stock of 0 and availability status 'disponivel'.
 *
 * @example
 * // Request body:
 * {
 *   "tipo": "book",
 *   "titulo": "The Great Gatsby",
 *   "subtitulo": "A Novel",
 *   "resumo": "A classic American novel",
 *   "isbn": "978-0743273565",
 *   "ano": 1925,
 *   "edicao": "First Edition",
 *   "idioma": "english",
 *   "paginas": 180,
 *   "editora": "Scribner",
 *   "authors": [1, 2],
 *   "categories": [5, 8]
 * }
 * // Response:
 * { "message": "Livro criado com sucesso", "id": 456 }
 */
router.post('/', authenticateToken, requireLibrarian, [
    body('tipo').isIn(['book', 'article', 'thesis', 'ebook']),
    body('titulo').notEmpty().isLength({ max: 512 }),
    body('subtitulo').optional().isLength({ max: 255 }),
    body('resumo').optional().isString(),
    body('isbn').optional().isLength({ max: 50 }),
    body('ano').optional().isInt(),
    body('edicao').optional().isLength({ max: 50 }),
    body('idioma').optional().isLength({ max: 50 }),
    body('paginas').optional().isInt(),
    body('editora').optional().isLength({ max: 255 }),
    body('authors').optional().isArray(),
    body('authors.*').optional().isInt(),
    body('categories').optional().isArray(),
    body('categories.*').optional().isInt(),
    body('condicao').optional().isIn(['novo', 'bom', 'aceitavel', 'danificado']),
    body('notas_condicao').optional().custom((value) => {
        if (value === null || value === '' || typeof value === 'string') {
            return true;
        }
        throw new Error('notas_condicao must be a string or null');
    }),
    body('is_novidade').optional().custom((value) => {
        if (typeof value === 'boolean' || typeof value === 'number') {
            return true;
        }
        throw new Error('is_novidade must be a boolean');
    })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { authors, categories, ...bookData } = req.body;
        const bookId = await Book.create(bookData);

        // Adicionar autores ao livro
        if (authors && authors.length > 0) {
            for (const authorId of authors) {
                await Book.addAuthor(bookId, authorId);
            }
        }

        // Adicionar categorias ao livro
        if (categories && categories.length > 0) {
            for (const categoryId of categories) {
                await Book.addCategory(bookId, categoryId);
            }
        }

        // Log de auditoria
        await logAudit(req.user.id, 'CREATE_BOOK', 'BOOK', bookId, {
            titulo: bookData.titulo,
            tipo: bookData.tipo,
            authors: authors,
            categories: categories
        });

        res.status(201).json({
            message: 'Livro criado com sucesso',
            id: bookId
        });
    } catch (error) {
        console.error('Erro ao criar livro:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/books/:id - Update an existing book resource
 *
 * @route PUT /api/books/:id
 * @access Librarian only
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Book ID to update
 * @param {string} [req.body.tipo] - Resource type (book, article, thesis, ebook)
 * @param {string} [req.body.titulo] - Book title (max 512 characters)
 * @param {string} [req.body.subtitulo] - Book subtitle (max 255 characters)
 * @param {string} [req.body.resumo] - Book description/summary
 * @param {string} [req.body.isbn] - ISBN number (max 50 characters)
 * @param {number} [req.body.ano] - Publication year
 * @param {string} [req.body.edicao] - Edition information (max 50 characters)
 * @param {string} [req.body.idioma] - Language (max 50 characters)
 * @param {number} [req.body.paginas] - Number of pages
 * @param {string} [req.body.editora] - Publisher name (max 255 characters)
 * @param {number[]} [req.body.authors] - Array of author IDs to replace existing authors
 * @param {number[]} [req.body.categories] - Array of category IDs to replace existing categories
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Book updated successfully
 * @returns {Object} 400 - Validation errors (invalid ID format or invalid data)
 * @returns {Object} 403 - Forbidden (user is not a librarian)
 * @returns {Object} 404 - Book not found
 * @returns {Object} 500 - Internal server error
 * @description Updates an existing book's information with comprehensive change tracking.
 * Requires librarian authentication and privileges.
 * Only updates fields that are provided in the request body.
 * If authors or categories arrays are provided, replaces all existing associations.
 * Retrieves previous book state before updating for audit logging.
 * Creates detailed audit log entry with all changes made (before/after values).
 * Tracks changes to book metadata, authors, and categories separately.
 *
 * @example
 * // Request to PUT /api/books/456
 * {
 *   "titulo": "The Great Gatsby - Updated",
 *   "ano": 2024,
 *   "authors": [1, 3, 5],
 *   "categories": [8, 10]
 * }
 * // Response:
 * { "message": "Livro atualizado com sucesso", "id": 456 }
 */
router.put('/:id', authenticateToken, requireLibrarian, [
    param('id').isInt(),
    body('tipo').optional().isIn(['book', 'article', 'thesis', 'ebook']),
    body('titulo').optional().isLength({ max: 512 }),
    body('subtitulo').optional().isLength({ max: 255 }),
    body('resumo').optional().isString(),
    body('isbn').optional().isLength({ max: 50 }),
    body('ano').optional().isInt(),
    body('edicao').optional().isLength({ max: 50 }),
    body('idioma').optional().isLength({ max: 50 }),
    body('paginas').optional().isInt(),
    body('editora').optional().isLength({ max: 255 }),
    body('stock').optional().isInt(),
    body('authors').optional().isArray(),
    body('authors.*').optional().isInt(),
    body('categories').optional().isArray(),
    body('categories.*').optional().isInt(),
    body('condicao').optional().isIn(['novo', 'bom', 'aceitavel', 'danificado']),
    body('notas_condicao').optional().custom((value) => {
        if (value === null || value === '' || typeof value === 'string') {
            return true;
        }
        throw new Error('notas_condicao must be a string or null');
    }),
    body('is_novidade').optional().custom((value) => {
        if (typeof value === 'boolean' || typeof value === 'number') {
            return true;
        }
        throw new Error('is_novidade must be a boolean');
    })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const bookId = parseInt(req.params.id);
        const { authors, categories, ...bookData } = req.body;

        // Buscar estado anterior do livro para log (incluindo autores e categorias)
        const previousBook = await Book.findById(bookId);
        if (!previousBook) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        // Buscar autores e categorias atuais
        const db = require('../config/database');
        const [previousAuthors] = await db.query(
            'SELECT author_id FROM book_author WHERE book_id = ? ORDER BY author_id',
            [bookId]
        );
        const previousAuthorIds = previousAuthors.map(a => a.author_id).sort((a, b) => a - b);

        const [previousCategories] = await db.query(
            'SELECT category_id FROM book_category WHERE book_id = ? ORDER BY category_id',
            [bookId]
        );
        const previousCategoryIds = previousCategories.map(c => c.category_id).sort((a, b) => a - b);

        // Preparar objeto de mudanças para o log
        const changes = {};
        Object.keys(bookData).forEach(key => {
            if (bookData[key] !== previousBook[key]) {
                changes[key] = {
                    from: previousBook[key],
                    to: bookData[key]
                };
            }
        });

        // Update book data
        await Book.update(bookId, bookData);

        // Check if stock was increased and notify users with pending reservations
        if (bookData.stock !== undefined && bookData.stock > previousBook.stock) {
            try {
                const Reservation = require('../models/Reservation');
                const emailService = require('../services/emailService');
                const pool = require('../config/database');

                const stockIncrease = bookData.stock - previousBook.stock;
                console.log(`Stock increased for book ${bookId} by ${stockIncrease}. Checking for pending reservations...`);

                // Get pending reservations in queue order
                const pendingReservations = await Reservation.getQueueByBook(bookId);

                if (pendingReservations.length > 0) {
                    console.log(`Found ${pendingReservations.length} pending reservations for book ${bookId}`);

                    // Notify users up to the number of copies added
                    let notificationsToSend = Math.min(stockIncrease, pendingReservations.length);

                    for (let i = 0; i < notificationsToSend; i++) {
                        const reservation = pendingReservations[i];

                        try {
                            // Check if already notified today
                            const [existingNotif] = await pool.execute(`
                                SELECT id FROM email_notification_log
                                WHERE reservation_id = ?
                                AND notification_type = 'reservation_available'
                                AND DATE(sent_at) = CURDATE()
                            `, [reservation.id]);

                            if (existingNotif.length === 0) {
                                // Mark reservation as available
                                await Reservation.markAsAvailable(reservation.id);

                                // Send email notification
                                await emailService.sendReservationAvailableEmail(
                                    reservation.email,
                                    reservation.user_nome,
                                    previousBook.titulo,
                                    reservation.language || 'pt'
                                );

                                // Log notification
                                await pool.execute(`
                                    INSERT INTO email_notification_log
                                    (reservation_id, user_id, notification_type, email, status, sent_at)
                                    VALUES (?, ?, 'reservation_available', ?, 'sent', NOW())
                                `, [reservation.id, reservation.user_id, reservation.email]);

                                console.log(`Notification sent to ${reservation.email} for book: ${previousBook.titulo}`);
                            }
                        } catch (error) {
                            console.error(`Error notifying user for reservation ${reservation.id}:`, error.message);
                        }
                    }
                }
            } catch (error) {
                console.error('Error processing stock increase notifications:', error.message);
                // Don't fail the book update if notifications fail
            }
        }

        // Update authors if provided and changed
        if (authors !== undefined) {
            const newAuthorIds = authors.sort((a, b) => a - b);
            const authorsChanged = JSON.stringify(previousAuthorIds) !== JSON.stringify(newAuthorIds);

            if (authorsChanged) {
                // Remove existing authors
                await Book.removeAuthors(bookId);
                // Add new authors
                if (authors.length > 0) {
                    for (const authorId of authors) {
                        await Book.addAuthor(bookId, authorId);
                    }
                }
                changes.authors = { updated: true, newAuthors: authors, previousAuthors: previousAuthorIds };
            }
        }

        // Update categories if provided and changed
        if (categories !== undefined) {
            const newCategoryIds = categories.sort((a, b) => a - b);
            const categoriesChanged = JSON.stringify(previousCategoryIds) !== JSON.stringify(newCategoryIds);

            if (categoriesChanged) {
                // Remove existing categories
                await Book.removeCategories(bookId);
                // Add new categories
                if (categories.length > 0) {
                    for (const categoryId of categories) {
                        await Book.addCategory(bookId, categoryId);
                    }
                }
                changes.categories = { updated: true, newCategories: categories, previousCategories: previousCategoryIds };
            }
        }

        // Log de auditoria
        await logAudit(req.user.id, 'UPDATE_BOOK', 'BOOK', bookId, {
            titulo: previousBook.titulo,
            changes: changes
        });

        res.json({
            message: 'Livro atualizado com sucesso',
            id: bookId
        });
    } catch (error) {
        console.error('Erro ao atualizar livro:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/books/:id/upload - Upload PDF file for a book (NOT YET IMPLEMENTED)
 *
 * @route POST /api/books/:id/upload
 * @access Librarian only
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Book ID to associate the PDF with
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Placeholder response indicating feature is not yet implemented
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 403 - Forbidden (user is not a librarian)
 * @returns {Object} 500 - Internal server error
 * @description Placeholder endpoint for future PDF upload functionality.
 * When implemented, this will handle:
 * - PDF file upload and validation
 * - MIME type verification (application/pdf)
 * - File size limits
 * - Antivirus scanning
 * - Secure file storage
 * - Database record update with file path
 * Currently returns a placeholder message indicating the feature is pending implementation.
 *
 * @todo Implement file upload handling
 * @todo Add MIME type validation
 * @todo Integrate antivirus scanning
 * @todo Set up secure file storage
 * @todo Update database with file metadata
 *
 * @example
 * // Request: POST /api/books/456/upload
 * // (with multipart/form-data file upload)
 * // Response:
 * { "message": "Upload de PDF implementado posteriormente" }
 */
router.post('/:id/upload', authenticateToken, requireLibrarian, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        // TODO: Implementar upload de ficheiro
        // Verificação de mime type, scan antivirus, etc.

        res.json({ message: 'Upload de PDF implementado posteriormente' });
    } catch (error) {
        console.error('Erro no upload:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
