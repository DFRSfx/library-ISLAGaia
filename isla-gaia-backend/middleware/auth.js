const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authentication middleware to verify JWT tokens
 * Validates the token, checks user existence and account status
 * Attaches the authenticated user object to req.user for downstream use
 * @param {Object} req - Express request object
 * @param {Object} req.headers - Request headers
 * @param {string} req.headers.authorization - Authorization header with Bearer token
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void}
 * @throws {401} If token is missing, user not found, or account is suspended
 * @throws {403} If token is invalid or expired
 */
const authenticateToken = async (req, res, next) => {
    // Try to get token from:
    // 1. HTTP-only cookie (new way)
    // 2. Authorization header (legacy, for backward compatibility and tools like Postman)
    let token = req.cookies?.authToken;

    if (!token) {
        const authHeader = req.headers['authorization'];
        token = authHeader && authHeader.split(' ')[1];
    }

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

/**
 * Higher-order middleware factory for role-based access control
 * Creates a middleware that checks if the authenticated user has one of the specified roles
 * Must be used after authenticateToken middleware
 * @param {...string} roles - Variable number of allowed role names (e.g., 'ADMIN', 'LIBRARIAN', 'STUDENT')
 * @returns {Function} Express middleware function that enforces role requirements
 * @example
 * // Allow only admins
 * router.get('/admin-only', authenticateToken, requireRole('ADMIN'), handler);
 * 
 * // Allow admins or librarians
 * router.get('/staff-only', authenticateToken, requireRole('ADMIN', 'LIBRARIAN'), handler);
 */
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

/**
 * Middleware that requires ADMIN role
 * Convenience wrapper around requireRole('ADMIN')
 * @type {Function}
 * @see requireRole
 */
const requireAdmin = requireRole('ADMIN');

/**
 * Middleware that requires ADMIN or LIBRARIAN role
 * Convenience wrapper around requireRole('ADMIN', 'LIBRARIAN')
 * Used for library staff operations
 * @type {Function}
 * @see requireRole
 */
const requireLibrarian = requireRole('ADMIN', 'LIBRARIAN');

module.exports = {
    authenticateToken,
    requireRole,
    requireAdmin,
    requireLibrarian
};
