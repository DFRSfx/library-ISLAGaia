const pool = require('../config/database');
const crypto = require('crypto');

/**
 * PasswordReset model for managing secure password reset functionality
 * Implements token generation, validation, rate limiting, and security best practices
 * Uses SHA-256 hashing for token storage and includes IP-based rate limiting
 */
class PasswordReset {
    /**
     * Generates a secure SHA-256 hash of a token
     * Tokens are hashed before storage to prevent exposure if database is compromised
     * @param {string} token - The plain text token to hash
     * @returns {string} The SHA-256 hash of the token in hexadecimal format
     */
    static hashToken(token) {
        return crypto.createHash('sha256').update(token).digest('hex');
    }

    /**
     * Creates a new password reset token for a user
     * Generates a cryptographically secure random token (32 bytes)
     * Invalidates all previous tokens for the user
     * @param {number} userId - The ID of the user requesting password reset
     * @param {number} [expiryMinutes=15] - Token validity duration in minutes (default: 15)
     * @returns {Promise<Object>} Token information object
     * @property {string} token - The plain text token (send this via email, not stored)
     * @property {number} tokenId - Database ID of the token record
     * @property {Date} expiresAt - Token expiration timestamp
     */
    static async createToken(userId, expiryMinutes = 15) {
        // Gerar token aleatório seguro (32 bytes = 64 caracteres hex)
        const token = crypto.randomBytes(32).toString('hex');
        const tokenHash = this.hashToken(token);

        // Calcular data de expiração
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + expiryMinutes);

        // Invalidar tokens antigos do mesmo utilizador
        await pool.execute(
            'UPDATE password_reset_tokens SET is_used = TRUE WHERE user_id = ? AND is_used = FALSE',
            [userId]
        );

        // Inserir novo token
        const [result] = await pool.execute(
            'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
            [userId, tokenHash, expiresAt]
        );

        return {
            token, // Retornar token original (será enviado por email)
            tokenId: result.insertId,
            expiresAt
        };
    }

    /**
     * Validates a password reset token
     * Checks if token exists, is not used, and has not expired
     * Returns user information if valid
     * @param {string} token - The plain text token to validate
     * @returns {Promise<Object|null>} User and token information if valid, null if invalid/expired
     * @property {number} user_id - ID of the user
     * @property {string} email - User's email address
     * @property {string} nome - User's name
     * @property {boolean} is_used - Whether token has been used
     * @property {Date} expires_at - Token expiration timestamp
     */
    static async validateToken(token) {
        const tokenHash = this.hashToken(token);

        const [rows] = await pool.execute(`
            SELECT prt.*, u.id as user_id, u.email, u.nome
            FROM password_reset_tokens prt
            INNER JOIN users u ON prt.user_id = u.id
            WHERE prt.token_hash = ?
            AND prt.is_used = FALSE
            AND prt.expires_at > NOW()
        `, [tokenHash]);

        return rows[0] || null;
    }

    /**
     * Marks a token as used after successful password reset
     * Prevents token reuse for security
     * @param {string} token - The plain text token to mark as used
     * @returns {Promise<void>}
     */
    static async markAsUsed(token) {
        const tokenHash = this.hashToken(token);

        await pool.execute(
            'UPDATE password_reset_tokens SET is_used = TRUE WHERE token_hash = ?',
            [tokenHash]
        );
    }

    /**
     * Increments the attempt counter for a token
     * Used to track failed attempts for security monitoring
     * @param {string} token - The plain text token
     * @returns {Promise<void>}
     */
    static async incrementAttempts(token) {
        const tokenHash = this.hashToken(token);

        await pool.execute(
            'UPDATE password_reset_tokens SET attempts = attempts + 1 WHERE token_hash = ?',
            [tokenHash]
        );
    }

    /**
     * Checks rate limit for password reset requests
     * Limits requests by IP address and email combination
     * Blocks after 3 attempts for 30 minutes to prevent abuse
     * Automatically cleans up expired blocks
     * @param {string} ipAddress - The requester's IP address
     * @param {string} email - The email address for password reset
     * @returns {Promise<Object>} Rate limit status object
     * @property {boolean} allowed - Whether the request is allowed
     * @property {boolean} [blocked] - Whether the IP/email is currently blocked
     * @property {number} [remainingAttempts] - Number of remaining attempts before block
     * @property {number} [minutesLeft] - Minutes until block expires
     * @property {string} [message] - Human-readable message about the block
     */
    static async checkRateLimit(ipAddress, email) {
        // Limpar bloqueios expirados
        await pool.execute(
            'DELETE FROM password_reset_attempts WHERE blocked_until < NOW()'
        );

        const [rows] = await pool.execute(
            'SELECT * FROM password_reset_attempts WHERE ip_address = ? AND email = ?',
            [ipAddress, email]
        );

        if (rows.length === 0) {
            // Primeira tentativa
            await pool.execute(
                'INSERT INTO password_reset_attempts (ip_address, email, attempt_count) VALUES (?, ?, 1)',
                [ipAddress, email]
            );
            return { allowed: true, remainingAttempts: 2 };
        }

        const attempt = rows[0];

        // Verificar se está bloqueado
        if (attempt.blocked_until && new Date(attempt.blocked_until) > new Date()) {
            const minutesLeft = Math.ceil((new Date(attempt.blocked_until) - new Date()) / 60000);
            return {
                allowed: false,
                blocked: true,
                minutesLeft,
                message: `Muitas tentativas. Tente novamente em ${minutesLeft} minutos.`
            };
        }

        // Verificar número de tentativas
        if (attempt.attempt_count >= 3) {
            // Bloquear por 30 minutos
            const blockedUntil = new Date();
            blockedUntil.setMinutes(blockedUntil.getMinutes() + 30);

            await pool.execute(
                'UPDATE password_reset_attempts SET blocked_until = ?, attempt_count = attempt_count + 1 WHERE ip_address = ? AND email = ?',
                [blockedUntil, ipAddress, email]
            );

            return {
                allowed: false,
                blocked: true,
                minutesLeft: 30,
                message: 'Muitas tentativas. Tente novamente em 30 minutos.'
            };
        }

        // Incrementar contador
        await pool.execute(
            'UPDATE password_reset_attempts SET attempt_count = attempt_count + 1 WHERE ip_address = ? AND email = ?',
            [ipAddress, email]
        );

        return {
            allowed: true,
            remainingAttempts: 3 - attempt.attempt_count - 1
        };
    }

    /**
     * Resets the rate limit counter after successful password reset
     * Removes the attempt record to allow future requests
     * @param {string} ipAddress - The requester's IP address
     * @param {string} email - The email address
     * @returns {Promise<void>}
     */
    static async resetRateLimit(ipAddress, email) {
        await pool.execute(
            'DELETE FROM password_reset_attempts WHERE ip_address = ? AND email = ?',
            [ipAddress, email]
        );
    }

    /**
     * Cleans up expired and used tokens from the database
     * Should be run periodically as maintenance (e.g., daily via cron job)
     * Removes tokens that are expired or have been used
     * @returns {Promise<number>} Number of tokens deleted
     */
    static async cleanupExpiredTokens() {
        const [result] = await pool.execute(
            'DELETE FROM password_reset_tokens WHERE expires_at < NOW() OR is_used = TRUE'
        );
        return result.affectedRows;
    }
}

module.exports = PasswordReset;
