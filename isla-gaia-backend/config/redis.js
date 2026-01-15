const redis = require('redis');

let redisClient = null;

/**
 * Initialize Redis client connection
 * Connects to Redis server and sets up error/disconnection handlers
 * @returns {Promise<Object>} Redis client instance
 */
async function initializeRedis() {
    if (redisClient && redisClient.isOpen) {
        return redisClient;
    }

    try {
        redisClient = redis.createClient({
            host: process.env.REDIS_HOST || 'localhost',
            port: process.env.REDIS_PORT || 6379,
            password: process.env.REDIS_PASSWORD || undefined,
            db: process.env.REDIS_DB || 0,
            socket: {
                reconnectStrategy: (retries) => {
                    if (retries > 10) {
                        console.error('Redis reconnection failed after 10 attempts');
                        return new Error('Redis reconnection failed');
                    }
                    return Math.min(retries * 50, 500);
                }
            }
        });

        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        redisClient.on('connect', () => {
            console.log('✅ Redis connected');
        });

        redisClient.on('disconnect', () => {
            console.log('⚠️  Redis disconnected');
        });

        await redisClient.connect();
        return redisClient;
    } catch (error) {
        console.error('Failed to initialize Redis:', error);
        throw error;
    }
}

/**
 * Get Redis client instance
 * Returns existing client or initializes new one if not connected
 * @returns {Promise<Object>} Redis client instance
 */
async function getRedisClient() {
    if (!redisClient || !redisClient.isOpen) {
        return await initializeRedis();
    }
    return redisClient;
}

/**
 * Close Redis connection
 * Call this when shutting down the application
 * @returns {Promise<void>}
 */
async function closeRedis() {
    if (redisClient && redisClient.isOpen) {
        await redisClient.quit();
        redisClient = null;
        console.log('Redis connection closed');
    }
}

module.exports = {
    initializeRedis,
    getRedisClient,
    closeRedis
};
