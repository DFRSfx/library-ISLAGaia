const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const emailService = require('../services/emailService');
const { validatePasswordMiddleware } = require('../middleware/passwordValidator');

/**
 * Extracts the client's IP address from various request headers and fallbacks.
 * Prioritizes proxy headers like X-Forwarded-For for accurate tracking behind load balancers.
 *
 * @function getClientIp
 * @param {Object} req - Express request object
 * @returns {string} Client IP address or 'unknown' if unable to determine
 *
 * @remarks
 * Priority order:
 * 1. X-Forwarded-For header (first IP in comma-separated list)
 * 2. X-Real-IP header
 * 3. req.connection.remoteAddress
 * 4. req.socket.remoteAddress
 * 5. 'unknown' as fallback
 *
 * Used for rate limiting and security auditing.
 */
const getClientIp = (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0].trim() ||
        req.headers['x-real-ip'] ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        'unknown';
};

/**
 * @route POST /api/password-reset/forgot-password
 * @desc Initiates password reset process by sending reset link via email
 * @access Public
 *
 * @param {Object} req.body - Request payload
 * @param {string} req.body.email - User's email address (validated, normalized)
 * @param {string} [req.body.language='pt'] - Language for email content (pt, en, es, fr)
 *
 * @returns {Object} 200 - Request processed successfully (neutral response)
 * @returns {boolean} return.success - Always true (prevents email enumeration)
 * @returns {string} return.message - Neutral message (doesn't reveal if email exists)
 *
 * @returns {Object} 400 - Invalid email format
 * @returns {boolean} return.success - false
 * @returns {string} return.message - "Email inválido"
 *
 * @returns {Object} 429 - Rate limit exceeded
 * @returns {boolean} return.success - false
 * @returns {string} return.message - Rate limit error message
 *
 * @returns {Object} 500 - Internal server error
 * @returns {boolean} return.success - false
 * @returns {string} return.message - "Erro ao processar pedido. Tente novamente mais tarde."
 *
 * @sideEffects
 * - Validates email format and normalizes it
 * - Checks rate limiting per IP and email
 * - Queries database for user by email
 * - If user exists:
 *   - Generates cryptographically secure reset token
 *   - Stores token in database with 15-minute expiration
 *   - Sends password reset email asynchronously (non-blocking)
 * - Logs all actions to console
 * - Always returns after random delay (50-150ms) to prevent timing attacks
 *
 * @security
 * - Rate limiting prevents abuse (max requests per IP/email in time window)
 * - Always returns neutral response (doesn't reveal if email exists)
 * - Random delay prevents timing attack (can't determine if email exists by response time)
 * - Email sending is async (doesn't block response)
 * - Token expires in 15 minutes
 * - Token is single-use only
 * - Gmail dot removal disabled in normalization (user+tag@gmail.com preserved)
 *
 * @remarks
 * Security-first approach:
 * - NEVER reveals whether an email exists in the system
 * - Rate limiting prevents brute force attempts
 * - Token generation uses crypto.randomBytes for security
 * - Email sending failures are logged but don't affect response
 * - Response timing is intentionally randomized
 *
 * @example
 * POST /api/password-reset/forgot-password
 * Body: {
 *   "email": "user@islagaia.pt",
 *   "language": "pt"
 * }
 * Response: {
 *   "success": true,
 *   "message": "Se existir uma conta associada a este email, enviaremos um link para redefinir a sua palavra-passe."
 * }
 */
router.post('/forgot-password',
    [
        body('email')
            .isEmail()
            .normalizeEmail({ gmail_remove_dots: false })
            .withMessage('Email inválido')
    ],
    async (req, res) => {
        try {
            // Validar entrada
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    message: 'Email inválido'
                });
            }

            const { email, language = 'pt' } = req.body;
            const clientIp = getClientIp(req);

            // Verificar rate limiting
            const rateLimitCheck = await PasswordReset.checkRateLimit(clientIp, email);

            if (!rateLimitCheck.allowed) {
                return res.status(429).json({
                    success: false,
                    message: rateLimitCheck.message
                });
            }

            // SEMPRE retornar mensagem neutra, independentemente se o email existe
            const neutralMessage = 'Se existir uma conta associada a este email, enviaremos um link para redefinir a sua palavra-passe.';

            // Buscar utilizador
            const user = await User.findByEmail(email);

            // Se o utilizador existir, criar token e enviar email
            if (user) {
                console.log(`🔍 DEBUG: Utilizador encontrado:`, {
                    id: user.id,
                    email: email,
                    nome: user.nome
                });

                // Gerar token de reset
                const { token, expiresAt } = await PasswordReset.createToken(user.id, 15);
                console.log(`🔍 DEBUG: Token gerado:`, {
                    tokenLength: token.length,
                    expiresAt: expiresAt
                });

                // Enviar email (não aguardar para não revelar se o email existe)
                console.log(`📧 DEBUG: Iniciando envio de email para ${email} no idioma ${language}...`);
                emailService.sendPasswordResetEmail(email, token, user.nome, language)
                    .then((result) => {
                        console.log('✅ DEBUG: Email enviado com sucesso:', result);
                    })
                    .catch(err => {
                        console.error('❌ DEBUG: Erro ao enviar email de reset:', err);
                        console.error('❌ DEBUG: Detalhes do erro:', {
                            message: err.message,
                            code: err.code,
                            command: err.command
                        });
                    });

                console.log(`✅ Token de reset criado para ${email}, expira em ${expiresAt}`);
            } else {
                console.log(`⚠️ Tentativa de reset para email não existente: ${email}`);
            }

            // Sempre retornar resposta neutra após um pequeno delay (prevenir timing attack)
            setTimeout(() => {
                res.status(200).json({
                    success: true,
                    message: neutralMessage
                });
            }, Math.random() * 100 + 50); // 50-150ms de delay aleatório

        } catch (error) {
            console.error('Erro no forgot-password:', error);
            res.status(500).json({
                success: false,
                message: 'Erro ao processar pedido. Tente novamente mais tarde.'
            });
        }
    }
);

/**
 * @route GET /api/password-reset/validate-token/:token
 * @desc Validates if a password reset token is valid and not expired
 * @access Public
 *
 * @param {string} req.params.token - Password reset token (min 32 characters)
 *
 * @returns {Object} 200 - Token is valid
 * @returns {boolean} return.success - true
 * @returns {string} return.message - "Token válido"
 * @returns {Object} return.data - Token data
 * @returns {string} return.data.email - Associated email address
 * @returns {string} return.data.expiresAt - Token expiration timestamp
 *
 * @returns {Object} 400 - Token invalid, expired, or already used
 * @returns {boolean} return.success - false
 * @returns {string} return.message - "Token inválido" or "Token inválido ou expirado"
 *
 * @returns {Object} 500 - Internal server error
 * @returns {boolean} return.success - false
 * @returns {string} return.message - "Erro ao validar token"
 *
 * @sideEffects
 * - Validates token length (minimum 32 characters)
 * - Queries database to check token validity
 * - Checks token expiration time
 * - Checks if token has already been used
 * - Logs errors to console
 *
 * @security
 * - Token must be at least 32 characters (prevents trivial tokens)
 * - Token expiration enforced (default 15 minutes from creation)
 * - Single-use tokens (already used tokens are rejected)
 * - Does not reveal specific reason for invalidity (prevents token enumeration)
 *
 * @remarks
 * Used by frontend to validate token before showing password reset form.
 * Prevents users from attempting password reset with invalid/expired tokens.
 * Returns email address for display purposes (so user knows which account is being reset).
 *
 * @example
 * GET /api/password-reset/validate-token/abc123def456ghi789jkl012mno345pqr
 * Response: {
 *   "success": true,
 *   "message": "Token válido",
 *   "data": {
 *     "email": "user@islagaia.pt",
 *     "expiresAt": "2024-01-15T14:30:00.000Z"
 *   }
 * }
 */
router.get('/validate-token/:token', async (req, res) => {
    try {
        const { token } = req.params;

        if (!token || token.length < 32) {
            return res.status(400).json({
                success: false,
                message: 'Token inválido'
            });
        }

        // Validar token
        const tokenData = await PasswordReset.validateToken(token);

        if (!tokenData) {
            return res.status(400).json({
                success: false,
                message: 'Token inválido ou expirado'
            });
        }

        // Token válido
        res.status(200).json({
            success: true,
            message: 'Token válido',
            data: {
                email: tokenData.email,
                expiresAt: tokenData.expires_at
            }
        });

    } catch (error) {
        console.error('Erro na validação do token:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao validar token'
        });
    }
});

/**
 * @route POST /api/password-reset/reset-password
 * @desc Resets user's password using a valid reset token
 * @access Public (requires valid token)
 *
 * @middleware validatePasswordMiddleware - Enforces strong password requirements
 *
 * @param {Object} req.body - Request payload
 * @param {string} req.body.token - Valid password reset token (min 32 characters)
 * @param {string} req.body.newPassword - New password (must meet strength requirements)
 * @param {string} req.body.confirmPassword - Password confirmation (must match newPassword)
 * @param {string} [req.body.language='pt'] - Language for confirmation email (pt, en, es, fr)
 *
 * @returns {Object} 200 - Password reset successful
 * @returns {boolean} return.success - true
 * @returns {string} return.message - "A sua palavra-passe foi redefinida com sucesso"
 *
 * @returns {Object} 400 - Validation errors or invalid token
 * @returns {boolean} return.success - false
 * @returns {string} return.message - Error description
 * @returns {Array} [return.errors] - Validation error details
 *
 * @returns {Object} 500 - Internal server error
 * @returns {boolean} return.success - false
 * @returns {string} return.message - "Erro ao redefinir senha. Tente novamente mais tarde."
 *
 * @sideEffects
 * - Validates all input fields (token, newPassword, confirmPassword)
 * - Validates password strength via middleware
 * - Checks token validity and expiration
 * - Increments failed attempts counter on invalid token
 * - Hashes new password with bcrypt (10 salt rounds)
 * - Updates user's password_hash in database
 * - Marks token as used (prevents reuse)
 * - Resets rate limit counters for IP/email
 * - Sends password change confirmation email (async, non-blocking)
 * - Logs success/errors to console
 *
 * @security
 * - Token must be valid, not expired, and not previously used
 * - Password must meet strength requirements (validated by middleware)
 * - Password hashed with bcrypt before storage (never stored as plaintext)
 * - Token marked as used immediately (single-use only)
 * - Failed attempts tracked per token
 * - Rate limits reset on successful password change
 * - Confirmation email sent for security awareness
 *
 * @remarks
 * Password strength requirements (enforced by validatePasswordMiddleware):
 * - Minimum length (typically 8+ characters)
 * - Mix of uppercase, lowercase, numbers, special characters
 * - Not a common/weak password
 *
 * The middleware handles validation and returns 400 with detailed errors if password is weak.
 *
 * After successful reset:
 * - User can immediately login with new password
 * - Old tokens for this user are NOT automatically invalidated
 * - User receives confirmation email (failure to send doesn't affect password reset)
 *
 * @example
 * POST /api/password-reset/reset-password
 * Body: {
 *   "token": "abc123def456ghi789jkl012mno345pqr",
 *   "newPassword": "NewSecure123!",
 *   "confirmPassword": "NewSecure123!",
 *   "language": "pt"
 * }
 * Response: {
 *   "success": true,
 *   "message": "A sua palavra-passe foi redefinida com sucesso"
 * }
 */
router.post('/reset-password',
    [
        body('token')
            .isLength({ min: 32 })
            .withMessage('Token inválido'),
        body('newPassword')
            .notEmpty()
            .withMessage('Nova senha é obrigatória'),
        body('confirmPassword')
            .notEmpty()
            .withMessage('Confirmação de senha é obrigatória')
    ],
    validatePasswordMiddleware, // Valida senha forte
    async (req, res) => {
        try {
            // Validar entrada
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    message: 'Dados inválidos',
                    errors: errors.array()
                });
            }

            const { token, newPassword, language = 'pt' } = req.body;

            // Validar token
            const tokenData = await PasswordReset.validateToken(token);

            if (!tokenData) {
                // Incrementar tentativa se o token existe (mas expirou ou foi usado)
                await PasswordReset.incrementAttempts(token).catch(() => { });

                return res.status(400).json({
                    success: false,
                    message: 'Token inválido ou expirado'
                });
            }

            // Hash da nova senha
            const saltRounds = 10;
            const passwordHash = await bcrypt.hash(newPassword, saltRounds);

            // Atualizar senha do utilizador
            await User.update(tokenData.user_id, {
                password_hash: passwordHash
            });

            // Marcar token como usado
            await PasswordReset.markAsUsed(token);

            // Resetar rate limit
            const clientIp = getClientIp(req);
            await PasswordReset.resetRateLimit(clientIp, tokenData.email);

            // Enviar email de confirmação (não aguardar)
            emailService.sendPasswordChangedNotification(tokenData.email, tokenData.nome, language)
                .catch(err => {
                    console.error('Erro ao enviar email de confirmação:', err);
                });

            console.log(`✅ Senha redefinida com sucesso para ${tokenData.email}`);

            res.status(200).json({
                success: true,
                message: 'A sua palavra-passe foi redefinida com sucesso'
            });

        } catch (error) {
            console.error('Erro ao redefinir senha:', error);
            res.status(500).json({
                success: false,
                message: 'Erro ao redefinir senha. Tente novamente mais tarde.'
            });
        }
    }
);

module.exports = router;
