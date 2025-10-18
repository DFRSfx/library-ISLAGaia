const express = require('express');
const router = express.Router();
const Favorite = require('../models/Favorite');
const { authenticateToken } = require('../middleware/auth');

// Obter todos os favoritos do utilizador autenticado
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

// Adicionar um livro aos favoritos
router.post('/', authenticateToken, async (req, res) => {
    const startTime = Date.now();
    console.log('[ADD FAVORITE] Started');
    try {
        const userId = req.user.id;
        const { bookId } = req.body;
        console.log('[ADD FAVORITE] Auth OK, userId:', userId, 'bookId:', bookId, `[${Date.now() - startTime}ms]`);

        if (!bookId) {
            return res.status(400).json({ error: 'bookId é obrigatório' });
        }

        const favoriteId = await Favorite.create(userId, bookId);
        console.log('[ADD FAVORITE] DB insert done', `[${Date.now() - startTime}ms]`);

        if (favoriteId === null) {
            return res.status(409).json({ error: 'Livro já está nos favoritos' });
        }

        res.status(201).json({
            message: 'Favorito adicionado com sucesso',
            favoriteId
        });
        console.log('[ADD FAVORITE] Response sent', `[${Date.now() - startTime}ms]`);
    } catch (error) {
        console.error('Error adding favorite:', error);
        res.status(500).json({ error: 'Erro ao adicionar favorito' });
    }
});

// Remover um livro dos favoritos
router.delete('/:bookId', authenticateToken, async (req, res) => {
    const startTime = Date.now();
    console.log('[REMOVE FAVORITE] Started');
    try {
        const userId = req.user.id;
        const { bookId } = req.params;
        console.log('[REMOVE FAVORITE] Auth OK, userId:', userId, 'bookId:', bookId, `[${Date.now() - startTime}ms]`);

        const deleted = await Favorite.delete(userId, bookId);
        console.log('[REMOVE FAVORITE] DB delete done', `[${Date.now() - startTime}ms]`);

        if (!deleted) {
            return res.status(404).json({ error: 'Favorito não encontrado' });
        }

        res.json({ message: 'Favorito removido com sucesso' });
        console.log('[REMOVE FAVORITE] Response sent', `[${Date.now() - startTime}ms]`);
    } catch (error) {
        console.error('Error removing favorite:', error);
        res.status(500).json({ error: 'Erro ao remover favorito' });
    }
});

// Verificar se um livro é favorito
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
