const pool = require('../config/database');

/**
 * TokenBlacklist model for managing revoked JWT tokens
 * Handles token revocation for logout, password changes, and other security events
 * Prevents reuse of revoked tokens
 */
class TokenBlacklist {
    /**
     * Adds a token to the blacklist
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @param {number} userId - User ID who owns the token
     * @param {string} tokenType - Type of token ('access' or 'refresh')
     * @param {Date} expiresAt - Token expiration time
     * @param {string} [reason='logout'] - Reason for blacklisting
     * @returns {Promise<number>} The ID of the inserted blacklist record
     */
    static async blacklistToken(jti, userId, tokenType, expiresAt, reason = 'logout') {
        const [result] = await pool.execute(
            `INSERT INTO token_blacklist (jti, user_id, token_type, expires_at, reason)
             VALUES (?, ?, ?, ?, ?)`,
            [jti, userId, tokenType, expiresAt, reason]
        );
        return result.insertId;
    }

    /**
     * Checks if a token is blacklisted
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @returns {Promise<boolean>} True if token is blacklisted, false otherwise
     */
    static async isBlacklisted(jti) {
        const [rows] = await pool.execute(
            `SELECT id FROM token_blacklist WHERE jti = ?`,
            [jti]
        );
        return rows.length > 0;
    }

    /**
     * Checks if a token is blacklisted and still within its expiration window
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @param {Date} expiresAt - Token expiration time
     * @returns {Promise<boolean>} True if token is blacklisted, false otherwise
     */
    static async isBlacklistedAndValid(jti, expiresAt) {
        const [rows] = await pool.execute(
            `SELECT id FROM token_blacklist
             WHERE jti = ? AND expires_at >= NOW()`,
            [jti]
        );
        return rows.length > 0;
    }

    /**
     * Removes all expired tokens from the blacklist
     * Should be run periodically to clean up database
     * @returns {Promise<number>} Number of records deleted
     */
    static async cleanupExpiredTokens() {
        const [result] = await pool.execute(
            `DELETE FROM token_blacklist WHERE expires_at < NOW()`
        );
        return result.affectedRows;
    }

    /**
     * Blacklists all tokens for a specific user
     * Useful for password reset, account suspension, or security events
     * @param {number} userId - User ID to blacklist all tokens for
     * @param {string} [reason='security-event'] - Reason for blacklisting all tokens
     * @returns {Promise<number>} Number of tokens blacklisted
     */
    static async blacklistAllUserTokens(userId, reason = 'security-event') {
        // This is a simplified approach - in production, you might want to only blacklist active tokens
        const [result] = await pool.execute(
            `INSERT INTO token_blacklist (jti, user_id, token_type, expires_at, reason)
             SELECT CONCAT('all-', user_id, '-', UNIX_TIMESTAMP()), user_id, 'all', DATE_ADD(NOW(), INTERVAL 7 DAY), ?
             FROM users WHERE id = ?`,
            [reason, userId]
        );
        return result.affectedRows;
    }

    /**
     * Gets all blacklisted tokens for a user
     * @param {number} userId - User ID to get blacklisted tokens for
     * @returns {Promise<Array<Object>>} Array of blacklisted token records
     */
    static async getBlacklistedTokensByUser(userId) {
        const [rows] = await pool.execute(
            `SELECT * FROM token_blacklist
             WHERE user_id = ? AND expires_at >= NOW()
             ORDER BY blacklisted_at DESC`,
            [userId]
        );
        return rows;
    }
}

module.exports = TokenBlacklist;
