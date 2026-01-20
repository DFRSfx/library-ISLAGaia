const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const { authenticateToken } = require('../middleware/auth');
const { convertImagePathToUrlFromRequest } = require('../utils/imageUrlHelper');
const emailService = require('../services/emailService');
const { logAudit } = require('../utils/auditLog');
const router = express.Router();

/**
 * @route POST /api/auth/login
 * @desc Authenticates a user and returns JWT tokens
 * @access Public
 *
 * @param {Object} req.body - Login credentials
 * @param {string} req.body.email - User's email address (validated as email, normalized)
 * @param {string} req.body.password - User's password (plaintext, will be compared with bcrypt hash)
 *
 * @returns {Object} 200 - Authentication successful
 * @returns {string} return.token - JWT access token (expires in 15 minutes by default)
 * @returns {string} return.refreshToken - JWT refresh token (expires in 7 days by default)
 * @returns {Object} return.user - User profile information
 * @returns {number} return.user.id - User ID
 * @returns {string} return.user.nome - User's full name
 * @returns {string} return.user.email - User's email
 * @returns {string} return.user.role - User's role (STUDENT, PROFESSOR, LIBRARIAN, ADMIN)
 * @returns {string|null} return.user.profile_img - URL to profile image
 *
 * @returns {Object} 400 - Validation errors
 * @returns {Array} return.errors - Array of validation error objects
 *
 * @returns {Object} 401 - Authentication failed
 * @returns {string} return.error - "Credenciais inválidas" or "Conta suspensa"
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro interno do servidor"
 *
 * @sideEffects
 * - Queries database for user by email
 * - Compares password with bcrypt
 * - Generates two JWT tokens (access + refresh)
 * - Logs error to console on failure
 *
 * @security
 * - Email is normalized (lowercase, trimmed)
 * - Password is compared using bcrypt (timing-safe)
 * - Account status checked before authentication
 * - JWT tokens signed with secret keys from environment
 *
 * @example
 * POST /api/auth/login
 * Body: {
 *   "email": "student@islagaia.pt",
 *   "password": "mypassword123"
 * }
 * Response: {
 *   "token": "eyJhbGciOiJIUzI1NiIs...",
 *   "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
 *   "user": {
 *     "id": 123,
 *     "nome": "João Silva",
 *     "email": "student@islagaia.pt",
 *     "role": "STUDENT",
 *     "profile_img": "/uploads/profile123.jpg"
 *   }
 * }
 */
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


        // Log the login action
        await logAudit(user.id, 'LOGIN', 'USER', user.id);

        // Set JWT tokens as HTTP-only cookies
        // Access token cookie (15 minutes default)
        res.cookie('authToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: (process.env.JWT_EXPIRES_IN_MS || 15 * 60 * 1000) // 15 minutes
        });

        // Refresh token cookie (7 days default)
        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: (process.env.JWT_REFRESH_EXPIRES_IN_MS || 7 * 24 * 60 * 60 * 1000) // 7 days
        });

        res.json({
            user: {
                id: user.id,
                nome: user.nome,
                email: user.email,
                role: user.role,
                profile_img: convertImagePathToUrlFromRequest(user.profile_img, req)
            }
        });
    } catch (error) {
        console.error('Erro no login:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * @route GET /api/auth/profile
 * @desc Retrieves the authenticated user's profile information
 * @access Private (requires valid JWT token)
 *
 * @middleware authenticateToken - Validates JWT and attaches user to req.user
 *
 * @returns {Object} 200 - User profile data
 * @returns {number} return.id - User ID
 * @returns {string} return.nome - User's full name
 * @returns {string} return.email - User's email address
 * @returns {string} return.role - User's role (STUDENT, PROFESSOR, LIBRARIAN, ADMIN)
 * @returns {string|null} return.numero_interno - Internal student/employee number
 * @returns {number|null} return.departamento_id - Department ID (for professors/staff)
 * @returns {string} return.estado - Account status (activo, suspenso)
 * @returns {string|null} return.profile_img - URL to profile image
 *
 * @returns {Object} 401 - Unauthorized (invalid/missing token)
 * @returns {string} return.error - Error message from authenticateToken middleware
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro interno do servidor"
 *
 * @sideEffects
 * - Logs error to console on failure
 * - User data is already loaded by authenticateToken middleware
 *
 * @security
 * - Requires valid JWT token in Authorization header
 * - Token must not be expired
 * - User must exist and be active
 *
 * @example
 * GET /api/auth/profile
 * Headers: {
 *   "Authorization": "Bearer eyJhbGciOiJIUzI1NiIs..."
 * }
 * Response: {
 *   "id": 123,
 *   "nome": "João Silva",
 *   "email": "student@islagaia.pt",
 *   "role": "STUDENT",
 *   "numero_interno": "2024001",
 *   "departamento_id": null,
 *   "estado": "activo",
 *   "profile_img": "/uploads/profile123.jpg"
 * }
 */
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
            profile_img: convertImagePathToUrlFromRequest(user.profile_img, req)
        });
    } catch (error) {
        console.error('Erro ao buscar perfil:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * @route POST /api/auth/logout
 * @desc Logs out a user and invalidates their tokens
 * @access Public
 *
 * @returns {Object} 200 - Logout successful
 * @returns {string} return.message - "Logout realizado com sucesso"
 *
 * @sideEffects
 * - Clears authentication cookies
 * - Blacklists current access and refresh tokens (if present)
 * - Tokens cannot be reused after logout
 *
 * @security
 * - Implements server-side token revocation
 * - Blacklisted tokens are immediately invalidated
 * - Prevents token replay attacks after logout
 *
 * @example
 * POST /api/auth/logout
 * Response: {
 *   "message": "Logout realizado com sucesso"
 * }
 */
router.post('/logout', async (req, res) => {
    try {
        // Get tokens from cookies to blacklist them
        const accessToken = req.cookies?.authToken;
        const refreshToken = req.cookies?.refreshToken;

        // Blacklist tokens if they exist
        if (accessToken || refreshToken) {
            try {
                const tokenExp = 15 * 60; // 15 minutes default
                const refreshExp = 7 * 24 * 60 * 60; // 7 days default

                if (accessToken) {
                    const decoded = jwt.decode(accessToken);
                    if (decoded) {
                        const expiresAt = new Date(decoded.exp * 1000);
                        await TokenBlacklist.blacklistToken(
                            crypto.createHash('sha256').update(accessToken).digest('hex'),
                            decoded.userId,
                            'access',
                            expiresAt,
                            'logout'
                        );
                    }
                }

                if (refreshToken) {
                    const decoded = jwt.decode(refreshToken);
                    if (decoded) {
                        const expiresAt = new Date(decoded.exp * 1000);
                        await TokenBlacklist.blacklistToken(
                            crypto.createHash('sha256').update(refreshToken).digest('hex'),
                            decoded.userId,
                            'refresh',
                            expiresAt,
                            'logout'
                        );
                    }
                }
            } catch (error) {
                console.error('Erro ao blacklist tokens:', error);
                // Continue with logout even if blacklist fails
            }
        }

        // Clear authentication cookies
        res.clearCookie('authToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });
        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });
        res.json({ message: 'Logout realizado com sucesso' });
    } catch (error) {
        console.error('Erro no logout:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * @route POST /api/auth/refresh
 * @desc Generates a new access token and refresh token using a valid refresh token
 * @access Public (requires valid refresh token in cookie)
 *
 * @returns {Object} 200 - New access token generated
 * @returns {string} return.message - "Token refreshed successfully"
 *
 * @returns {Object} 401 - User not found or inactive
 * @returns {string} return.error - "Utilizador não encontrado ou inativo"
 *
 * @returns {Object} 403 - Invalid or expired refresh token
 * @returns {string} return.error - "Refresh token inválido"
 *
 * @sideEffects
 * - Verifies refresh token with JWT_REFRESH_SECRET
 * - Checks if refresh token is blacklisted
 * - Queries database for user by ID
 * - Checks user account status
 * - Generates new access token with current user data
 * - Generates new refresh token (token rotation)
 * - Blacklists old refresh token
 *
 * @security
 * - Refresh token must be valid and not expired
 * - Refresh token must not be blacklisted
 * - User account must exist and be active (estado = 'activo')
 * - New token includes fresh user data (role may have changed)
 * - Implements refresh token rotation (old token invalidated)
 *
 * @remarks
 * Token refresh flow:
 * 1. Client detects access token is expired
 * 2. Client sends refresh token via cookie to this endpoint
 * 3. Server validates refresh token
 * 4. Server checks if refresh token is blacklisted
 * 5. Server checks user is still active
 * 6. Server issues new access token with updated user data
 * 7. Server issues new refresh token (old one is invalidated)
 * 8. Client receives both tokens in cookies
 *
 * @example
 * POST /api/auth/refresh
 * Response: {
 *   "message": "Token refreshed successfully"
 * }
 */
router.post('/refresh', async (req, res) => {
    try {
        // Only accept refresh token from cookies (HTTP-only)
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(403).json({ error: 'Refresh token inválido' });
        }

        // Check if refresh token is blacklisted
        const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
        const isBlacklisted = await TokenBlacklist.isBlacklistedAndValid(tokenHash);
        if (isBlacklisted) {
            return res.status(403).json({ error: 'Refresh token inválido' });
        }

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        const user = await User.findById(decoded.userId);

        if (!user || user.estado !== 'activo') {
            return res.status(401).json({ error: 'Utilizador não encontrado ou inativo' });
        }

        // Generate new access token
        const newAccessToken = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
        );

        // Generate new refresh token (token rotation)
        const newRefreshToken = jwt.sign(
            { userId: user.id },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
        );

        // Blacklist old refresh token
        try {
            const oldTokenExp = new Date(decoded.exp * 1000);
            await TokenBlacklist.blacklistToken(
                tokenHash,
                user.id,
                'refresh',
                oldTokenExp,
                'token-rotation'
            );
        } catch (error) {
            console.error('Erro ao blacklist token antigo:', error);
            // Continue even if blacklist fails
        }

        // Set new access token as HTTP-only cookie
        res.cookie('authToken', newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: (process.env.JWT_EXPIRES_IN_MS || 15 * 60 * 1000) // 15 minutes
        });

        // Set new refresh token as HTTP-only cookie
        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: (process.env.JWT_REFRESH_EXPIRES_IN_MS || 7 * 24 * 60 * 60 * 1000) // 7 days
        });

        res.json({ message: 'Token refreshed successfully' });
    } catch (error) {
        console.error('Erro ao refresh token:', error);
        return res.status(403).json({ error: 'Refresh token inválido' });
    }
});

module.exports = router;
