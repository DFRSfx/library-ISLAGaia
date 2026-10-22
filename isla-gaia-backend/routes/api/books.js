const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const Book = require('../../models/Book');
const pool = require('../../config/database');
const { authenticateToken, requireLibrarian } = require('../../middleware/auth');
const { logAudit } = require('../../utils/auditLog');
const { IMAGE_SIZES, WEBP_QUALITY } = require('../../constants/imageSizes');
const r2Storage = require('../../services/r2Storage');
const router = express.Router();

/**
 * Helper function to save base64 images to disk with responsive sizes
 * Generates master image and responsive versions for different use cases:
 * - Master: Original high-res for ultimate quality
 * - Thumbnail (200×288): Search results, minimal bandwidth
 * - Detail (800×1152): Detail page, good for zooming
 * Naming: {bookId}-{photoNumber}.webp (master), -{size} suffix for responsive versions
 */
/**
 * Extracts the master image URL by removing responsive variant suffixes
 * Converts: "/uploads/books/8/8-1-thumb.webp" → "/uploads/books/8/8-1.webp"
 * Converts: "/uploads/books/8/8-1-detail.webp" → "/uploads/books/8/8-1.webp"
 * Also removes full URLs and keeps only the path part
 */
function extractMasterImageUrl(url) {
    if (!url || typeof url !== 'string') return url;

    // Remove full URL prefix (e.g., http://localhost:3000) and keep only the path
    let path = url;
    if (url.includes('://')) {
        const urlObj = new URL(url);
        path = urlObj.pathname;
    }

    // Remove -thumb and -detail suffixes before .webp
    path = path.replace(/-thumb\.webp$/, '.webp')
              .replace(/-detail\.webp$/, '.webp');

    return path;
}

/**
 * Converts base64 images to optimized WebP format with responsive variants
 * Creates 3 versions: master (original), thumbnail (200x288), detail (800x1152)
 * @param {number} bookId - The book ID for file naming
 * @param {Array|string} imagemData - Base64 image data or existing URLs
 * @returns {Promise<Array>} Array of master image URLs
 */
async function convertBase64ToWebPVariants(bookId, imagemData) {
    if (!imagemData) return [];

    try {
        let images = [];

        if (typeof imagemData === 'string') {
            images = JSON.parse(imagemData);
        } else if (Array.isArray(imagemData)) {
            images = imagemData;
        }

        if (!Array.isArray(images)) return [];

        // Identify which image slots are being replaced with new base64 data
        const newImageIndices = [];
        for (let i = 0; i < images.length; i++) {
            const imageData = images[i];
            if (typeof imageData === 'string' && imageData.includes('data:image')) {
                newImageIndices.push(i);
            }
        }

        // Delete old R2 objects for slots being replaced
        if (r2Storage.isR2Configured() && newImageIndices.length > 0) {
            const r2KeysToDelete = [];
            for (let imageIndex of newImageIndices) {
                const slotNumber = imageIndex + 1;
                r2KeysToDelete.push(
                    `uploads/books/${bookId}/${bookId}-${slotNumber}.webp`,
                    `uploads/books/${bookId}/${bookId}-${slotNumber}-thumb.webp`,
                    `uploads/books/${bookId}/${bookId}-${slotNumber}-detail.webp`
                );
            }
            await r2Storage.deleteObjects(r2KeysToDelete);
        }

        // Only delete old local files when not running on Vercel
        const bookDir = path.join(__dirname, '../../public/uploads/books', String(bookId));
        if (!process.env.VERCEL) {
            try {
                if (!fs.existsSync(bookDir)) {
                    fs.mkdirSync(bookDir, { recursive: true });
                }
                const files = fs.readdirSync(bookDir);
                files.forEach(file => {
                    for (let imageIndex of newImageIndices) {
                        const slotNumber = imageIndex + 1;
                        if (file.startsWith(`${bookId}-${slotNumber}.webp`) ||
                            file.startsWith(`${bookId}-${slotNumber}-thumb`) ||
                            file.startsWith(`${bookId}-${slotNumber}-detail`)) {
                            fs.unlinkSync(path.join(bookDir, file));
                            break;
                        }
                    }
                });
            } catch (error) {
                console.warn('Could not clean up old local images:', error.message);
            }
        }

        const imageUrls = [];
        for (let i = 0; i < images.length; i++) {
            const imageData = images[i];
            if (!imageData) continue;

            if (typeof imageData === 'string' && imageData.includes('data:image')) {
                try {
                    const base64String = imageData.split(',')[1] || imageData;
                    const buffer = Buffer.from(base64String, 'base64');

                    const filename = `${bookId}-${i + 1}.webp`;
                    const masterBuffer = await sharp(buffer)
                        .webp({ quality: WEBP_QUALITY.HIGH })
                        .toBuffer();

                    const thumbConfig = IMAGE_SIZES.BOOK_COVER.THUMBNAIL;
                    const thumbFilename = `${bookId}-${i + 1}${thumbConfig.suffix}.webp`;
                    const thumbBuffer = await sharp(buffer)
                        .resize(thumbConfig.width, thumbConfig.height, {
                            fit: thumbConfig.fit,
                            position: thumbConfig.position
                        })
                        .webp({ quality: WEBP_QUALITY.MEDIUM })
                        .toBuffer();

                    const detailConfig = IMAGE_SIZES.BOOK_COVER.DETAIL;
                    const detailFilename = `${bookId}-${i + 1}${detailConfig.suffix}.webp`;
                    const detailBuffer = await sharp(buffer)
                        .resize(detailConfig.width, detailConfig.height, {
                            fit: detailConfig.fit,
                            position: detailConfig.position
                        })
                        .webp({ quality: WEBP_QUALITY.HIGH })
                        .toBuffer();

                    if (r2Storage.isR2Configured()) {
                        await Promise.all([
                            r2Storage.uploadBuffer({
                                key: `uploads/books/${bookId}/${filename}`,
                                buffer: masterBuffer,
                                contentType: 'image/webp'
                            }),
                            r2Storage.uploadBuffer({
                                key: `uploads/books/${bookId}/${thumbFilename}`,
                                buffer: thumbBuffer,
                                contentType: 'image/webp'
                            }),
                            r2Storage.uploadBuffer({
                                key: `uploads/books/${bookId}/${detailFilename}`,
                                buffer: detailBuffer,
                                contentType: 'image/webp'
                            })
                        ]);
                    }

                    if (!process.env.VERCEL) {
                        try {
                            if (!fs.existsSync(bookDir)) {
                                fs.mkdirSync(bookDir, { recursive: true });
                            }
                            fs.writeFileSync(path.join(bookDir, filename), masterBuffer);
                            fs.writeFileSync(path.join(bookDir, thumbFilename), thumbBuffer);
                            fs.writeFileSync(path.join(bookDir, detailFilename), detailBuffer);
                        } catch (diskErr) {
                            console.warn('Could not write image to local disk:', diskErr.message);
                        }
                    }

                    imageUrls.push(`/uploads/books/${bookId}/${filename}`);
                } catch (error) {
                    console.error(`Error saving image ${i} for book ${bookId}:`, error.message);
                }
            } else if (typeof imageData === 'string') {
                imageUrls.push(imageData);
            }
        }

        return imageUrls;
    } catch (error) {
        console.error('Error processing images:', error);
        return [];
    }
}

/**
 * GET /api/books/catalog - Lightweight catalog endpoint for initial page load
 *
 * @route GET /api/books/catalog
 * @access Public (with rate limiting)
 * @description Returns book data for catalog display with summary for search results.
 * Includes: resumo for display in search results (truncated by frontend)
 * Optimized for fast page load with smart image optimization (thumbnail URLs)
 *
 * @returns {Object} 200 - Paginated lightweight book list
 */
router.get('/catalog', [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        // Query includes resumo for search results display (truncated by frontend with line-clamp-3)
        const query = `SELECT b.id, b.tipo, b.titulo, b.subtitulo, b.resumo, b.isbn, b.ano,
                     b.edicao, b.idioma, b.editora,
                     (SELECT COUNT(*) FROM copy c2 WHERE c2.book_id = b.id AND c2.ativo = 1
                      AND c2.id NOT IN (SELECT l.copy_id FROM loan l WHERE l.estado IN ('activo','atrasado'))
                     ) as stock,
                     b.disponibilidade_status, b.is_novidade,
                     b.imagens,
                     GROUP_CONCAT(DISTINCT a.nome) as autores,
                     GROUP_CONCAT(DISTINCT c.nome) as categorias
                     FROM books b
                     LEFT JOIN book_author ba ON b.id = ba.book_id
                     LEFT JOIN authors a ON ba.author_id = a.id
                     LEFT JOIN book_category bc ON b.id = bc.book_id
                     LEFT JOIN category c ON bc.category_id = c.id
                     GROUP BY b.id ORDER BY b.created_at DESC LIMIT ? OFFSET ?`;
        const params = [limit, offset];

        const [rows] = await pool.execute(query, params);

        // Convert to thumbnail URLs for images (reduces bandwidth ~85%)
        const catalogBooks = rows.map(b => ({
            ...b,
            imagens: Book.toThumbnailUrls(Book.parseAndFormatImages(b.imagens))
        }));

        // Cache catalog for 5 minutes (300 seconds) to reduce load on slow networks
        res.set('Cache-Control', 'public, max-age=300');

        res.json({
            data: catalogBooks,
            pagination: { page, limit, total: catalogBooks.length }
        });
    } catch (error) {
        console.error('Erro ao buscar catálogo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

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

        // Get total count first (mais eficiente)
        const total = await Book.searchCount(filters);

        // Early return se não houver resultados
        if (total === 0) {
            return res.json({
                data: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    totalPages: 0
                }
            });
        }

        const books = await Book.search(filters, limit, offset);

        // Return books without translation - frontend handles i18n
        res.json({
            data: books,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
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

        // Return book without translation - frontend handles i18n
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

        // Process images if provided (convert base64 to WebP URLs)
        if (bookData.imagens) {
            try {
                const imageUrls = await convertBase64ToWebPVariants(bookId, bookData.imagens);
                if (imageUrls.length > 0) {
                    // Normalize URLs to remove any -thumb or -detail suffixes
                    const normalizedUrls = imageUrls.map(url => extractMasterImageUrl(url));
                    await Book.update(bookId, { imagens: normalizedUrls });
                }
            } catch (error) {
                console.error('Error processing images for new book:', error);
                // Don't fail book creation if image processing fails
            }
        }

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
    body('authors').optional().isArray(),
    body('authors.*').optional().isInt(),
    body('categories').optional().isArray(),
    body('categories.*').optional().isInt(),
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

        // Normalize boolean fields for accurate comparison
        if (previousBook.is_novidade !== undefined && previousBook.is_novidade !== null) {
            previousBook.is_novidade = Boolean(previousBook.is_novidade);
        }
        if (bookData.is_novidade !== undefined && bookData.is_novidade !== null) {
            bookData.is_novidade = Boolean(bookData.is_novidade);
        }

        // Normalize previous book images for accurate comparison
        if (previousBook.imagens) {
            let previousImages = previousBook.imagens;
            if (typeof previousImages === 'string') {
                try {
                    previousImages = JSON.parse(previousImages);
                } catch (e) {
                    previousImages = [previousImages];
                }
            }
            if (Array.isArray(previousImages)) {
                previousBook.imagens = previousImages.map(img =>
                    typeof img === 'string' ? extractMasterImageUrl(img) : img
                );
            }
        }

        // Process images if provided (convert base64 to WebP and return URLs)
        if (bookData.imagens) {
            try {
                // Parse images to check for base64 data
                let imagesToProcess = bookData.imagens;
                if (typeof imagesToProcess === 'string') {
                    imagesToProcess = JSON.parse(imagesToProcess);
                }

                // Separate base64 images from existing URLs
                const processedImages = [];
                const base64Images = [];

                if (Array.isArray(imagesToProcess)) {
                    imagesToProcess.forEach((img, index) => {
                        if (typeof img === 'string' && img.includes('data:image')) {
                            base64Images.push({ img, index });
                        } else if (typeof img === 'string') {
                            // Normalize existing URLs (remove -thumb, -detail suffixes and full URL prefix)
                            processedImages[index] = extractMasterImageUrl(img);
                        }
                    });
                }

                // Only call convertBase64ToWebPVariants if there are base64 images
                if (base64Images.length > 0) {
                    const imageUrls = await convertBase64ToWebPVariants(bookId, imagesToProcess);
                    // Merge processed images with kept URLs
                    imageUrls.forEach((url, index) => {
                        processedImages[index] = url;
                    });
                }

                // Store the final processed images (mix of new and existing)
                if (processedImages.length > 0) {
                    bookData.imagens = processedImages;
                } else if (Array.isArray(imagesToProcess) && imagesToProcess.length > 0) {
                    // If all images are existing URLs with no base64, normalize and keep them
                    bookData.imagens = imagesToProcess.map(img =>
                        typeof img === 'string' ? extractMasterImageUrl(img) : img
                    );
                }
            } catch (error) {
                console.error('Error processing images:', error);
                return res.status(400).json({ error: 'Erro ao processar imagens' });
            }
        }

        // Buscar autores e categorias atuais
        const db = require('../../config/database');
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
            // For arrays (like imagens), compare JSON strings for proper equality
            let currentValue = bookData[key];
            let previousValue = previousBook[key];

            if (Array.isArray(currentValue) && Array.isArray(previousValue)) {
                // Compare arrays as JSON strings
                if (JSON.stringify(currentValue) !== JSON.stringify(previousValue)) {
                    changes[key] = {
                        from: previousValue,
                        to: currentValue
                    };
                }
            } else if (currentValue !== previousValue) {
                changes[key] = {
                    from: previousValue,
                    to: currentValue
                };
            }
        });

        // Update book data
        await Book.update(bookId, bookData);

        // Check if stock was increased and notify users with pending reservations
        if (bookData.stock !== undefined && bookData.stock > previousBook.stock) {
            try {
                const Reservation = require('../../models/Reservation');
                const emailService = require('../../services/emailService');
                const pool = require('../../config/database');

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
