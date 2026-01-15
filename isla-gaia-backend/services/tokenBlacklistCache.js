const NodeCache = require('node-cache');

/**
 * Token Blacklist Cache using NodeCache (in-memory)
 * Replaces Redis dependency for token revocation management
 *
 * Features:
 * - Automatic TTL-based expiration (matches token expiration)
 * - O(1) lookup performance
 * - No external server dependency
 */
class TokenBlacklistCache {
    constructor() {
        // Use a very long check period (1 hour) since tokens auto-expire via TTL
        this.cache = new NodeCache({ stdTTL: 0, checkperiod: 3600 });
        this.cache.on('del', (key) => {
            console.log('[TokenBlacklistCache] Token expired and removed:', key);
        });
    }

    /**
     * Adds a token to the blacklist with TTL
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @param {number} ttl - Time to live in seconds (until token expires)
     * @param {Object} metadata - Token metadata (userId, tokenType, reason, etc.)
     */
    blacklist(jti, ttl, metadata = {}) {
        try {
            const ttlInSeconds = Math.max(1, ttl);
            this.cache.set(jti, metadata, ttlInSeconds);
            console.log(`[TokenBlacklistCache] Token blacklisted for ${ttlInSeconds}s:`, jti);
        } catch (error) {
            console.error('Failed to blacklist token in cache:', error);
            throw error;
        }
    }

    /**
     * Checks if a token is blacklisted
     * @param {string} jti - Token ID (JWT ID) or token hash
     * @returns {boolean} True if token is blacklisted, false otherwise
     */
    isBlacklisted(jti) {
        try {
            const exists = this.cache.has(jti);
            return exists;
        } catch (error) {
            console.error('Cache check failed:', error);
            // On cache failure, assume token is blacklisted (conservative/secure)
            return true;
        }
    }

    /**
     * Gets token metadata if it's blacklisted
     * @param {string} jti - Token ID
     * @returns {Object|null} Token metadata or null if not blacklisted
     */
    getBlacklistedToken(jti) {
        try {
            return this.cache.get(jti) || null;
        } catch (error) {
            console.error('Cache get failed:', error);
            return null;
        }
    }

    /**
     * Removes a token from blacklist
     * @param {string} jti - Token ID
     */
    removeToken(jti) {
        try {
            this.cache.del(jti);
            console.log('[TokenBlacklistCache] Token removed:', jti);
        } catch (error) {
            console.error('Failed to remove token from cache:', error);
        }
    }

    /**
     * Blacklists all tokens for a user
     * @param {number} userId - User ID
     * @param {Object} metadata - Blacklist metadata
     */
    blacklistUserTokens(userId, metadata = {}) {
        try {
            const key = `user-all-${userId}`;
            const ttl = 7 * 24 * 60 * 60; // 7 days
            this.cache.set(key, metadata, ttl);
            console.log('[TokenBlacklistCache] All tokens blacklisted for user:', userId);
        } catch (error) {
            console.error('Failed to blacklist user tokens:', error);
            throw error;
        }
    }

    /**
     * Gets cache statistics
     * @returns {Object} Cache stats
     */
    getStats() {
        return this.cache.getStats();
    }

    /**
     * Clears entire cache
     */
    clear() {
        try {
            const count = this.cache.keys().length;
            this.cache.flushAll();
            console.log(`[TokenBlacklistCache] Cleared ${count} tokens from cache`);
        } catch (error) {
            console.error('Failed to clear cache:', error);
        }
    }
}

// Singleton instance
const tokenBlacklistCache = new TokenBlacklistCache();

module.exports = tokenBlacklistCache;
