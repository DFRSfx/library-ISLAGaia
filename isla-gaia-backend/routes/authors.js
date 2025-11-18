const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Author = require('../models/Author');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const translationService = require('../services/translationService');
const router = express.Router();

// Listar todos os autores (público)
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

// Obter autor por ID (público)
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

// Criar novo autor (requer autenticação)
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

// Atualizar autor (bibliotecário)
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

// Deletar autor (bibliotecário)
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
