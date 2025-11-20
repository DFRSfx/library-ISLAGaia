const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// Login
router.post('/login', [
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').notEmpty()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        const user = await User.findByEmail(email);

        if (!user) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        if (user.estado !== 'activo') {
            return res.status(401).json({ error: 'Conta suspensa' });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        // Gerar JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
        );

        // Gerar refresh token
        const refreshToken = jwt.sign(
            { userId: user.id },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
        );

        res.json({
            token,
            refreshToken,
            user: {
                id: user.id,
                nome: user.nome,
                email: user.email,
                role: user.role,
                profile_img: user.profile_img
            }
        });
    } catch (error) {
        console.error('Erro no login:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = req.user; // Set by authenticateToken middleware

        res.json({
            id: user.id,
            nome: user.nome,
            email: user.email,
            role: user.role,
            numero_interno: user.numero_interno,
            departamento_id: user.departamento_id,
            estado: user.estado,
            profile_img: user.profile_img
        });
    } catch (error) {
        console.error('Erro ao buscar perfil:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Logout
router.post('/logout', (req, res) => {
    // No caso de JWT, o logout é feito no cliente removendo o token
    res.json({ message: 'Logout realizado com sucesso' });
});

// Refresh token
router.post('/refresh', [
    body('refreshToken').notEmpty()
], async (req, res) => {
    try {
        const { refreshToken } = req.body;

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        const user = await User.findById(decoded.userId);

        if (!user || user.estado !== 'activo') {
            return res.status(401).json({ error: 'Utilizador não encontrado ou inativo' });
        }

        const newToken = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
        );

        res.json({ token: newToken });
    } catch (error) {
        return res.status(403).json({ error: 'Refresh token inválido' });
    }
});

module.exports = router;
