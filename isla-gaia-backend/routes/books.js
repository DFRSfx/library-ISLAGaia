const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const Book = require('../models/Book');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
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
    query('year').optional().isInt(),
    query('ano').optional().isInt(),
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

        // Year mapping
        if (req.query.year) {
            filters.ano = req.query.year;
        } else if (req.query.ano) {
            filters.ano = req.query.ano;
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

        res.json({
            data: books,
            pagination: {
                page,
                limit,
                total: books.length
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
    body('editora').optional().isLength({ max: 255 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const bookId = await Book.create(req.body);

        res.status(201).json({
            message: 'Livro criado com sucesso',
            id: bookId
        });
    } catch (error) {
        console.error('Erro ao criar livro:', error);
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
