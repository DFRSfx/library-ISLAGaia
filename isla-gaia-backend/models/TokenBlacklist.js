const pool = require('../config/database');
const tokenBlacklistCache = require('../services/tokenBlacklistCache');

/**
 * TokenBlacklist model for managing revoked JWT tokens
 * Uses in-memory NodeCache for fast blacklist checks
 * Falls back to database for audit trail and recovery
 *
 * Automatic TTL-based expiration (matches token expiration)
 * No external Redis server required
 */
class TokenBlacklist {
    /**
     * Adds a token to the blacklist in Redis and logs to database for audit trail
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @param {number} userId - User ID who owns the token
     * @param {string} tokenType - Type of token ('access' or 'refresh')
     * @param {Date} expiresAt - Token expiration time
     * @param {string} [reason='logout'] - Reason for blacklisting
     * @returns {Promise<void>}
     */
    static async blacklistToken(jti, userId, tokenType, expiresAt, reason = 'logout') {
        try {
            // Add to cache with TTL (time until token expires)
            const ttl = Math.max(1, Math.floor((expiresAt - new Date()) / 1000));
            const metadata = { userId, tokenType, reason, blacklistedAt: new Date().toISOString() };

            tokenBlacklistCache.blacklist(jti, ttl, metadata);

            // Log to database (source of truth across serverless instances)
            try {
                if (pool.isPostgres) {
                    await pool.execute(
                        `INSERT INTO token_blacklist (jti, user_id, token_type, expires_at, reason)
                         VALUES (?, ?, ?, ?, ?)
                         ON CONFLICT (jti) DO NOTHING`,
                        [jti, userId, tokenType, expiresAt, reason]
                    );
                } else {
                    await pool.execute(
                        `INSERT IGNORE INTO token_blacklist (jti, user_id, token_type, expires_at, reason)
                         VALUES (?, ?, ?, ?, ?)`,
                        [jti, userId, tokenType, expiresAt, reason]
                    );
                }
            } catch (dbError) {
                console.warn('Failed to log token blacklist to database:', dbError.message);
            }
        } catch (error) {
            console.error('Failed to blacklist token:', error);
            throw error;
        }
    }

    /**
     * Checks if a token is blacklisted (fast Redis check)
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @returns {Promise<boolean>} True if token is blacklisted, false otherwise
     */
    static async isBlacklisted(jti) {
        try {
            if (tokenBlacklistCache.isBlacklisted(jti)) {
                return true;
            }

            // Fallback to database so revocation works across serverless instances and cold starts
            const [rows] = await pool.execute(
                `SELECT expires_at FROM token_blacklist WHERE jti = ? AND expires_at >= NOW() LIMIT 1`,
                [jti]
            );
            if (rows.length > 0) {
                const ttl = Math.max(1, Math.floor((new Date(rows[0].expires_at) - new Date()) / 1000));
                tokenBlacklistCache.blacklist(jti, ttl, { source: 'db' });
                return true;
            }
            return false;
        } catch (error) {
            console.error('Blacklist check failed, failing closed:', error.message);
            return true;
        }
    }

    /**
     * Checks if all tokens issued for a user before a revocation event are invalidated
     * @param {number} userId - User ID
     * @param {number} tokenIatSeconds - Token issued-at (iat) unix timestamp in seconds
     * @returns {Promise<boolean>}
     */
    static async isUserBlacklisted(userId, tokenIatSeconds) {
        try {
            const cacheKey = `user-all-${userId}`;
            const cached = tokenBlacklistCache.getBlacklistedToken(cacheKey);
            if (cached?.blacklistedAt && tokenIatSeconds) {
                if (tokenIatSeconds * 1000 <= new Date(cached.blacklistedAt).getTime()) {
                    return true;
                }
            }

            const [rows] = await pool.execute(
                `SELECT blacklisted_at FROM token_blacklist
                 WHERE user_id = ? AND token_type = 'all' AND expires_at >= NOW()
                 ORDER BY blacklisted_at DESC LIMIT 1`,
                [userId]
            );
            if (rows.length > 0 && tokenIatSeconds) {
                return tokenIatSeconds * 1000 <= new Date(rows[0].blacklisted_at).getTime();
            }
            return false;
        } catch (error) {
            console.error('User blacklist check failed, failing closed:', error.message);
            return true;
        }
    }

    /**
     * Checks if a token is blacklisted (same as isBlacklisted for Redis-based approach)
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @returns {Promise<boolean>} True if token is blacklisted, false otherwise
     */
    static async isBlacklistedAndValid(jti) {
        // With Redis TTL, if key exists it's still valid
        return await TokenBlacklist.isBlacklisted(jti);
    }

    /**
     * Clears all expired tokens from Redis and database
     * Redis handles expiration automatically, but this can be called for database cleanup
     * @returns {Promise<number>} Number of records deleted from database
     */
    static async cleanupExpiredTokens() {
        try {
            // Database cleanup only (Redis handles its own expiration)
            const [result] = await pool.execute(
                `DELETE FROM token_blacklist WHERE expires_at < NOW()`
            );
            return result.affectedRows;
        } catch (error) {
            console.error('Failed to cleanup expired tokens:', error);
            return 0;
        }
    }

    /**
     * Blacklists all tokens for a specific user
     * Useful for password reset, account suspension, or security events
     * @param {number} userId - User ID to blacklist all tokens for
     * @param {string} [reason='security-event'] - Reason for blacklisting all tokens
     * @returns {Promise<void>}
     */
    static async blacklistAllUserTokens(userId, reason = 'security-event') {
        try {
            // Create a marker in cache for all user tokens
            const metadata = { reason, blacklistedAt: new Date().toISOString() };
            tokenBlacklistCache.blacklistUserTokens(userId, metadata);

            // Log to database
            try {
                await pool.execute(
                    `INSERT INTO token_blacklist (jti, user_id, token_type, expires_at, reason)
                     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY), ?)`,
                    [`user-all-${userId}-${Date.now()}`, userId, 'all', reason]
                );
            } catch (dbError) {
                console.warn('Failed to log user token blacklist to database:', dbError);
            }
        } catch (error) {
            console.error('Failed to blacklist all user tokens:', error);
            throw error;
        }
    }

    /**
     * Gets all blacklisted tokens for a user from database (audit trail)
     * @param {number} userId - User ID to get blacklisted tokens for
     * @returns {Promise<Array<Object>>} Array of blacklisted token records
     */
    static async getBlacklistedTokensByUser(userId) {
        try {
            const [rows] = await pool.execute(
                `SELECT * FROM token_blacklist
                 WHERE user_id = ? AND expires_at >= NOW()
                 ORDER BY blacklisted_at DESC`,
                [userId]
            );
            return rows;
        } catch (error) {
            console.error('Failed to get blacklisted tokens for user:', error);
            return [];
        }
    }
}

module.exports = TokenBlacklist;
