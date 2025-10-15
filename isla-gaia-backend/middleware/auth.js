const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token de acesso necessário' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Verificar se o utilizador ainda existe e está ativo
        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({ error: 'Utilizador não encontrado' });
        }

        if (user.estado !== 'activo') {
            return res.status(401).json({ error: 'Conta suspensa' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Token inválido ou expirado' });
    }
};

const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Não autenticado' });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        next();
    };
};

const requireAdmin = requireRole('ADMIN');
const requireLibrarian = requireRole('ADMIN', 'LIBRARIAN');

module.exports = {
    authenticateToken,
    requireRole,
    requireAdmin,
    requireLibrarian
};
