const pool = require('../config/database');
const { getRedisClient } = require('../config/redis');

/**
 * TokenBlacklist model for managing revoked JWT tokens
 * Uses Redis for fast in-memory blacklist checks
 * Falls back to database for audit trail and recovery
 *
 * Redis Key Format: token:blacklist:{tokenHash}
 * Expires: Automatically via Redis TTL (matches token expiration)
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
            // Add to Redis with TTL (time until token expires)
            const ttl = Math.max(1, Math.floor((expiresAt - new Date()) / 1000));
            const redisClient = await getRedisClient();
            const redisKey = `token:blacklist:${jti}`;

            await redisClient.setEx(
                redisKey,
                ttl,
                JSON.stringify({ userId, tokenType, reason, blacklistedAt: new Date().toISOString() })
            );

            // Log to database for audit trail (ignore duplicates)
            try {
                await pool.execute(
                    `INSERT IGNORE INTO token_blacklist (jti, user_id, token_type, expires_at, reason)
                     VALUES (?, ?, ?, ?, ?)`,
                    [jti, userId, tokenType, expiresAt, reason]
                );
            } catch (dbError) {
                console.warn('Failed to log token blacklist to database (non-critical):', dbError);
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
            const redisClient = await getRedisClient();
            const redisKey = `token:blacklist:${jti}`;
            const exists = await redisClient.exists(redisKey);
            return exists === 1;
        } catch (error) {
            console.error('Redis check failed, falling back to conservative approach:', error);
            // On Redis failure, assume token is blacklisted (conservative/secure approach)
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
            const redisClient = await getRedisClient();
            // Create a marker in Redis for all user tokens
            const redisKey = `token:blacklist:user:${userId}`;
            const ttl = 7 * 24 * 60 * 60; // 7 days

            await redisClient.setEx(
                redisKey,
                ttl,
                JSON.stringify({ reason, blacklistedAt: new Date().toISOString() })
            );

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
