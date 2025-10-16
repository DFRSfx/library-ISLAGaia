const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Category = require('../models/Category');
const { authenticateToken, requireLibrarian } = require('../middleware/auth');
const router = express.Router();

// Listar todas as categorias (público)
router.get('/', async (req, res) => {
    try {
        const categories = await Category.findAll();
        res.json(categories);
    } catch (error) {
        console.error('Erro ao buscar categorias:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Obter categoria por ID (público)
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

        res.json(category);
    } catch (error) {
        console.error('Erro ao buscar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Criar nova categoria (requer autenticação)
router.post('/', authenticateToken, [
    body('nome').notEmpty().isLength({ max: 255 }),
    body('descricao').optional().isString(),
    body('parent_id').optional().isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const categoryId = await Category.create(req.body);

        res.status(201).json({
            message: 'Categoria criada com sucesso',
            id: categoryId
        });
    } catch (error) {
        console.error('Erro ao criar categoria:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Atualizar categoria (bibliotecário)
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

// Deletar categoria (bibliotecário)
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
