const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();

// Books routes for ISLA Gaia Library System

// Get all books with search and filtering
router.get('/', [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().isLength({ max: 255 }),
    query('category').optional().isInt(),
    query('type').optional().isIn(['book', 'article', 'thesis', 'ebook', 'multimedia', 'document']),
    query('language').optional().isIn(['portuguese', 'english', 'spanish', 'french', 'other']),
    query('availability').optional().isIn(['disponivel', 'emprestado', 'reservado', 'manutencao', 'perdido']),
    query('year').optional().isInt({ min: 1900, max: new Date().getFullYear() }),
    query('author').optional().isLength({ max: 255 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        let whereConditions = [];
        let queryParams = [];

        // Build WHERE clause based on filters
        if (req.query.search) {
            whereConditions.push('(MATCH(b.titulo, b.subtitulo, b.resumo) AGAINST(? IN NATURAL LANGUAGE MODE) OR EXISTS(SELECT 1 FROM book_author ba JOIN authors a ON ba.author_id = a.id WHERE ba.book_id = b.id AND MATCH(a.nome, a.bio) AGAINST(? IN NATURAL LANGUAGE MODE)))');
            queryParams.push(req.query.search, req.query.search);
        }

        if (req.query.category) {
            whereConditions.push('EXISTS(SELECT 1 FROM book_category bc WHERE bc.book_id = b.id AND bc.category_id = ?)');
            queryParams.push(req.query.category);
        }

        if (req.query.type) {
            whereConditions.push('b.tipo = ?');
            queryParams.push(req.query.type);
        }

        if (req.query.language) {
            whereConditions.push('b.idioma = ?');
            queryParams.push(req.query.language);
        }

        if (req.query.availability) {
            whereConditions.push('b.disponibilidade_status = ?');
            queryParams.push(req.query.availability);
        }

        if (req.query.year) {
            whereConditions.push('b.ano = ?');
            queryParams.push(req.query.year);
        }

        if (req.query.author) {
            whereConditions.push('EXISTS(SELECT 1 FROM book_author ba JOIN authors a ON ba.author_id = a.id WHERE ba.book_id = b.id AND a.nome LIKE ?)');
            queryParams.push(`%${req.query.author}%`);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get total count
        const countQuery = `
            SELECT COUNT(DISTINCT b.id) as total 
            FROM books b 
            ${whereClause}
        `;
        const [countResult] = await req.db.execute(countQuery, queryParams);
        const total = countResult[0].total;

        // Get books with authors and categories
        const booksQuery = `
            SELECT DISTINCT b.id, b.tipo, b.titulo, b.subtitulo, b.resumo, b.isbn, b.issn, b.doi,
                   b.ano, b.edicao, b.idioma, b.paginas, b.editora, b.local_publicacao,
                   b.disponibilidade_status, b.total_copies, b.available_copies, b.digital_only,
                   b.ficheiro_url, b.created_at,
                   GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
                   GROUP_CONCAT(DISTINCT c.nome SEPARATOR ', ') as categories
            FROM books b
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            LEFT JOIN book_category bc ON b.id = bc.book_id
            LEFT JOIN category c ON bc.category_id = c.id
            ${whereClause}
            GROUP BY b.id
            ORDER BY b.created_at DESC
            LIMIT ? OFFSET ?
        `;

        const [books] = await req.db.execute(booksQuery, [...queryParams, limit, offset]);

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
        console.error('Books fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get single book by ID
router.get('/:id', [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const [books] = await req.db.execute(
            `SELECT b.*, u.nome as created_by_name,
             GROUP_CONCAT(DISTINCT a.nome ORDER BY ba.ordem SEPARATOR ', ') as authors,
             GROUP_CONCAT(DISTINCT c.nome SEPARATOR ', ') as categories
             FROM books b
             LEFT JOIN users u ON b.created_by = u.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             LEFT JOIN book_category bc ON b.id = bc.book_id
             LEFT JOIN category c ON bc.category_id = c.id
             WHERE b.id = ?
             GROUP BY b.id`,
            [req.params.id]
        );

        if (books.length === 0) {
            return res.status(404).json({ error: 'Book not found' });
        }

        // Get available copies
        const [copies] = await req.db.execute(
            `SELECT id, codigo_exemplar, estado, localizacao_fisica, ativo
             FROM copy 
             WHERE book_id = ? AND ativo = TRUE
             ORDER BY codigo_exemplar`,
            [req.params.id]
        );

        const book = books[0];
        book.copies = copies;

        res.json(book);
    } catch (error) {
        console.error('Book fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create new book (librarian only)
router.post('/', (req, res, next) => {
    if (!['ADMIN', 'LIBRARIAN'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Librarian privileges required' });
    }
    next();
}, [
    body('tipo').isIn(['book', 'article', 'thesis', 'ebook', 'multimedia', 'document']),
    body('titulo').isLength({ min: 1, max: 512 }).trim(),
    body('subtitulo').optional().isLength({ max: 255 }).trim(),
    body('resumo').optional().isLength({ max: 5000 }).trim(),
    body('isbn').optional().isLength({ max: 50 }).trim(),
    body('issn').optional().isLength({ max: 50 }).trim(),
    body('doi').optional().isLength({ max: 255 }).trim(),
    body('ano').optional().isInt({ min: 1900, max: new Date().getFullYear() }),
    body('edicao').optional().isLength({ max: 50 }).trim(),
    body('idioma').isIn(['portuguese', 'english', 'spanish', 'french', 'other']),
    body('paginas').optional().isInt({ min: 1 }),
    body('editora').optional().isLength({ max: 255 }).trim(),
    body('local_publicacao').optional().isLength({ max: 255 }).trim(),
    body('digital_only').optional().isBoolean(),
    body('authors').isArray({ min: 1 }),
    body('categories').isArray({ min: 1 })
], async (req, res) => {
    const connection = await req.db.getConnection();
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        await connection.beginTransaction();

        const {
            tipo, titulo, subtitulo, resumo, isbn, issn, doi, ano, edicao,
            idioma, paginas, editora, local_publicacao, digital_only,
            authors, categories
        } = req.body;

        // Insert book
        const [bookResult] = await connection.execute(
            `INSERT INTO books (tipo, titulo, subtitulo, resumo, isbn, issn, doi, ano, edicao,
             idioma, paginas, editora, local_publicacao, digital_only, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [tipo, titulo, subtitulo, resumo, isbn, issn, doi, ano, edicao,
             idioma, paginas, editora, local_publicacao, digital_only || false, req.user.id]
        );

        const bookId = bookResult.insertId;

        // Insert or link authors
        for (let i = 0; i < authors.length; i++) {
            const authorName = authors[i].trim();
            
            // Check if author exists
            let [existingAuthors] = await connection.execute(
                'SELECT id FROM authors WHERE nome = ?',
                [authorName]
            );

            let authorId;
            if (existingAuthors.length === 0) {
                // Create new author
                const [authorResult] = await connection.execute(
                    'INSERT INTO authors (nome) VALUES (?)',
                    [authorName]
                );
                authorId = authorResult.insertId;
            } else {
                authorId = existingAuthors[0].id;
            }

            // Link book to author
            await connection.execute(
                'INSERT INTO book_author (book_id, author_id, ordem) VALUES (?, ?, ?)',
                [bookId, authorId, i + 1]
            );
        }

        // Link categories
        for (const categoryId of categories) {
            await connection.execute(
                'INSERT INTO book_category (book_id, category_id) VALUES (?, ?)',
                [bookId, categoryId]
            );
        }

        await connection.commit();

        // Log action
        await req.logAction(req.user.id, 'CREATE', 'books', bookId, null, { titulo, tipo }, req);

        res.status(201).json({
            message: 'Book created successfully',
            bookId: bookId
        });

    } catch (error) {
        await connection.rollback();
        console.error('Book creation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

// Update book (librarian only)
router.put('/:id', (req, res, next) => {
    if (!['ADMIN', 'LIBRARIAN'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Librarian privileges required' });
    }
    next();
}, [
    param('id').isInt(),
    body('tipo').optional().isIn(['book', 'article', 'thesis', 'ebook', 'multimedia', 'document']),
    body('titulo').optional().isLength({ min: 1, max: 512 }).trim(),
    body('subtitulo').optional().isLength({ max: 255 }).trim(),
    body('resumo').optional().isLength({ max: 5000 }).trim(),
    body('isbn').optional().isLength({ max: 50 }).trim(),
    body('issn').optional().isLength({ max: 50 }).trim(),
    body('doi').optional().isLength({ max: 255 }).trim(),
    body('ano').optional().isInt({ min: 1900, max: new Date().getFullYear() }),
    body('edicao').optional().isLength({ max: 50 }).trim(),
    body('idioma').optional().isIn(['portuguese', 'english', 'spanish', 'french', 'other']),
    body('paginas').optional().isInt({ min: 1 }),
    body('editora').optional().isLength({ max: 255 }).trim(),
    body('local_publicacao').optional().isLength({ max: 255 }).trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const bookId = req.params.id;

        // Check if book exists
        const [existingBooks] = await req.db.execute(
            'SELECT * FROM books WHERE id = ?',
            [bookId]
        );

        if (existingBooks.length === 0) {
            return res.status(404).json({ error: 'Book not found' });
        }

        const oldBook = existingBooks[0];
        const updateFields = [];
        const updateValues = [];

        // Build dynamic update query
        const allowedFields = [
            'tipo', 'titulo', 'subtitulo', 'resumo', 'isbn', 'issn', 'doi',
            'ano', 'edicao', 'idioma', 'paginas', 'editora', 'local_publicacao'
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updateFields.push(`${field} = ?`);
                updateValues.push(req.body[field]);
            }
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        updateValues.push(bookId);

        await req.db.execute(
            `UPDATE books SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            updateValues
        );

        // Log action
        await req.logAction(req.user.id, 'UPDATE', 'books', bookId, oldBook, req.body, req);

        res.json({ message: 'Book updated successfully' });

    } catch (error) {
        console.error('Book update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete book (admin only)
router.delete('/:id', (req, res, next) => {
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Admin privileges required' });
    }
    next();
}, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const bookId = req.params.id;

        // Check if book exists
        const [existingBooks] = await req.db.execute(
            'SELECT * FROM books WHERE id = ?',
            [bookId]
        );

        if (existingBooks.length === 0) {
            return res.status(404).json({ error: 'Book not found' });
        }

        // Check if book has active loans
        const [activeLoans] = await req.db.execute(
            'SELECT COUNT(*) as count FROM loan WHERE book_id = ? AND estado IN ("activo", "atrasado")',
            [bookId]
        );

        if (activeLoans[0].count > 0) {
            return res.status(400).json({ error: 'Cannot delete book with active loans' });
        }

        // Delete book (cascade will handle related records)
        await req.db.execute('DELETE FROM books WHERE id = ?', [bookId]);

        // Log action
        await req.logAction(req.user.id, 'DELETE', 'books', bookId, existingBooks[0], null, req);

        res.json({ message: 'Book deleted successfully' });

    } catch (error) {
        console.error('Book deletion error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;