const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const Book = require('../models/Book');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const translationService = require('../services/translationService');
const { logAudit } = require('../utils/auditLog');
const router = express.Router();

// Listagem de livros com filtros e pesquisa (PÚBLICO com rate limiting)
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
    query('category_id').optional().isInt()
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

// Detalhe de um livro (PÚBLICO com rate limiting)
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

// Criar livro (bibliotecário)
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
    body('categories.*').optional().isInt()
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

// Atualizar livro (bibliotecário)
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
    body('categories.*').optional().isInt()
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

// Upload de PDF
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
