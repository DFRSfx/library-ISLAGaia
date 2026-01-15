/**
 * Application Configuration Module
 * 
 * Main Express application configuration for the ISLA GAIA Library Management System
 * Configures middleware, security, CORS, rate limiting, routes, and scheduled tasks
 * 
 * Features:
 * - Security headers with Helmet
 * - CORS with multi-origin support
 * - Rate limiting for general API and catalog endpoints
 * - Request body parsing with size limits
 * - Internationalization support
 * - Scheduled tasks for overdue loans and reminders
 * 
 * @module app
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const bookRoutes = require('./routes/books');
const loanRoutes = require('./routes/loans');
const reservationRoutes = require('./routes/reservations');
const userRoutes = require('./routes/users');
const reportRoutes = require('./routes/reports');
const adminRoutes = require('./routes/admin');
const passwordResetRoutes = require('./routes/password-reset');
const categoryRoutes = require('./routes/categories');
const authorRoutes = require('./routes/authors');
const favoriteRoutes = require('./routes/favorites');
const languageRoutes = require('./routes/language');
const courseRequirementsRoutes = require('./routes/course-requirements');
const secretaryRoutes = require('./routes/secretary');
const settingsRoutes = require('./routes/settings');
const renewalRequestsRoutes = require('./routes/renewalRequests');
const settingsCache = require('./services/settingsCache');
const FineService = require('./services/fineService');
const notificationScheduler = require('./services/notificationScheduler');
const { languageMiddleware } = require('./middleware/languageMiddleware');
const { initializeRedis } = require('./config/redis');

/**
 * Express application instance
 * @type {express.Application}
 */
const app = express();

/**
 * Trust proxy configuration
 * Enables proper client IP detection when behind reverse proxy (Apache/Nginx)
 * Required for accurate rate limiting and logging
 */
app.set('trust proxy', 1);

/**
 * Security middleware configuration
 * Helmet adds various HTTP headers to protect against common vulnerabilities
 * crossOriginResourcePolicy allows cross-origin resource sharing for images/files
 */
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

/**
 * Response compression middleware
 * Compresses response bodies for all requests to reduce bandwidth usage
 */
app.use(compression());

/**
 * List of allowed origins for CORS
 * Includes localhost for development and production domains
 * Environment variable FRONTEND_URL can be used to add additional origins
 * @type {string[]}
 */
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3008',
    'https://biblioteca-islagaia.pt',
    'http://biblioteca-islagaia.pt',
    'https://www.biblioteca-islagaia.pt',
    'http://www.biblioteca-islagaia.pt',
    process.env.FRONTEND_URL
].filter(Boolean);

/**
 * CORS (Cross-Origin Resource Sharing) configuration
 * Implements environment-aware origin validation:
 * - Development: Allows all origins with warnings for non-configured ones
 * - Production: Strict whitelist enforcement, blocks unauthorized origins
 * 
 * Configuration:
 * - credentials: true - Allows cookies and authentication headers
 * - methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
 * - allowedHeaders: Content-Type, Authorization
 */
app.use(cors({
    /**
     * Dynamic origin validation function
     * @param {string} origin - The origin of the incoming request
     * @param {Function} callback - Callback function(error, allow)
     */
    origin: function (origin, callback) {
        const isProduction = process.env.NODE_ENV === 'production';

        // Em desenvolvimento, permitir requests sem origin
        if (!origin && !isProduction) {
            return callback(null, true);
        }

        // Em produção, bloquear requests sem origin
        if (!origin && isProduction) {
            return callback(new Error('Origem não especificada'));
        }

        // Verificar se a origem está na lista de permitidas
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            // Em desenvolvimento, permitir mas avisar
            if (!isProduction) {
                console.warn(`⚠️  CORS: Origem não configurada - ${origin}`);
                callback(null, true);
            } else {
                // Em produção, bloquear
                console.warn(`🚫 CORS: Origem bloqueada - ${origin}`);
                callback(new Error('Origem não permitida pelo CORS'));
            }
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

/**
 * Request body parser middleware
 * Parses JSON and URL-encoded bodies with 10MB size limit for file uploads
 */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

/**
 * Cookie parser middleware
 * Enables reading and writing cookies (used for language preferences)
 */
app.use(cookieParser());

/**
 * Static file serving middleware with CORS headers
 * Serves uploaded images, documents, and other static files
 * Available at: http://host/uploads/*
 * CORS headers allow frontend to fetch images from backend
 */
app.use('/uploads', (req, res, next) => {
    // Set CORS headers to allow frontend to load images
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Cache-Control', 'public, max-age=31536000'); // Cache images for 1 year
    next();
}, express.static('public/uploads'));

/**
 * Language detection and internationalization middleware
 * Detects user's preferred language from cookies or Accept-Language header
 * Attaches validated language to req.userLanguage for use in controllers
 */
app.use(languageMiddleware);

/**
 * General rate limiter for all API endpoints
 * Prevents abuse and DDoS attacks with per-IP request limiting
 * 
 * Limits:
 * - Development: 1000 requests per 15 minutes
 * - Production: 100 requests per 15 minutes
 * 
 * @type {Function}
 */
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: process.env.NODE_ENV === 'production' ? 100 : 1000, // 1000 em dev, 100 em prod
    message: 'Demasiados pedidos. Tente novamente mais tarde.',
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);

/**
 * Catalog-specific rate limiter
 * More restrictive limits to prevent web scraping and catalog abuse
 * Authenticated users (with valid Bearer token) bypass these limits
 *
 * Limits:
 * - Development: 500 requests per 15 minutes
 * - Production: 50 requests per 15 minutes
 * - Authenticated users: No limit (skip function returns true)
 *
 * @type {Function}
 */
const catalogLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: process.env.NODE_ENV === 'production' ? 50 : 500, // 500 em dev, 50 em prod
    message: 'Demasiados pedidos ao catálogo. Tente novamente mais tarde.',
    standardHeaders: true,
    legacyHeaders: false,
    /**
     * Skip rate limiting for authenticated requests
     * @param {Object} req - Express request object
     * @returns {boolean} True if request should skip rate limiting
     */
    skip: (req) => {
        // Permitir mais requests para utilizadores autenticados
        return req.headers.authorization && req.headers.authorization.startsWith('Bearer ');
    }
});
app.use('/api/books', catalogLimiter);

/**
 * Authentication endpoints rate limiter
 * Strict limits to prevent brute force attacks on login and token refresh
 *
 * Limits:
 * - Development: 30 requests per 15 minutes per IP
 * - Production: 10 requests per 15 minutes per IP
 *
 * Protects against:
 * - Brute force password attacks
 * - Token refresh abuse
 *
 * @type {Function}
 */
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 10 : 30, // 30 em dev, 10 em prod
    message: 'Demasiadas tentativas de autenticação. Tente novamente em 15 minutos.',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req, res) => {
        // Use IP address for rate limiting key
        return req.ip;
    }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/refresh', authLimiter);

/**
 * API Routes Registration
 * All application routes are mounted under /api prefix
 */
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/password-reset', passwordResetRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/authors', authorRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/language', languageRoutes);
app.use('/api/course-requirements', courseRequirementsRoutes);
app.use('/api/secretary', secretaryRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/renewal-requests', renewalRequestsRoutes);

/**
 * Health check endpoint
 * Provides application status, timestamp, and uptime information
 * Used for monitoring and load balancer health checks
 * 
 * @route GET /api/health
 * @returns {Object} Health status object
 * @returns {string} returns.status - Application status (always "OK" if responding)
 * @returns {string} returns.timestamp - Current ISO timestamp
 * @returns {number} returns.uptime - Process uptime in seconds
 */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

/**
 * 404 Not Found handler
 * Catches all unmatched routes and returns a 404 error
 * Should be registered after all valid routes
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} JSON error response with 404 status
 */
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Endpoint não encontrado' });
});

/**
 * Global error handler middleware
 * Catches and handles all errors thrown in the application
 * Logs errors to console and returns appropriate error response
 * 
 * @param {Error} error - The error object
 * @param {number} [error.status] - HTTP status code (default: 500)
 * @param {string} [error.message] - Error message (default: "Erro interno do servidor")
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} JSON error response
 */
app.use((error, req, res, next) => {
    console.error('Erro:', error);
    res.status(error.status || 500).json({
        error: error.message || 'Erro interno do servidor'
    });
});

/**
 * Initialize Redis Cache
 * Connects to Redis for token blacklist, translations, and other caching needs
 */
initializeRedis().catch(err => {
    console.warn('[WARN] Failed to initialize Redis (some features will be degraded):', err);
    // Don't exit here - app can still work with database-only blacklist, but slower
});

/**
 * Initialize Settings Cache
 * Loads all global settings into memory on startup for fast access
 * Cache is automatically refreshed when settings are updated
 */
settingsCache.init().catch(err => {
    console.error('[ERROR] Failed to initialize settings cache:', err);
    process.exit(1); // Exit if cache fails to initialize
});

/**
 * Initialize Notification Scheduler
 * Sets up cron jobs for automated notifications:
 * - Loan deadline reminders (configurable days before due date)
 * - Expired reservation notifications
 */
notificationScheduler.initializeSchedules();

/**
 * Helper function to schedule daily tasks at specific times
 * Ensures tasks run at consistent times rather than every N hours
 * @param {number} hour - Hour of day (0-23)
 * @param {number} minute - Minute of hour (0-59)
 * @param {Function} task - Async function to execute
 * @param {string} taskName - Description for logging
 */
const scheduleDailyTask = (hour, minute, task, taskName) => {
    const now = new Date();
    const scheduled = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0);

    if (now > scheduled) {
        scheduled.setDate(scheduled.getDate() + 1);
    }

    const timeUntilFirst = scheduled.getTime() - now.getTime();

    setTimeout(() => {
        console.log(`🚀 Executando: ${taskName}`);
        task();

        // Schedule daily execution
        setInterval(() => {
            console.log(`🔄 Executando: ${taskName}`);
            task();
        }, 24 * 60 * 60 * 1000);
    }, timeUntilFirst);

    console.log(`📅 ${taskName} agendado para ${scheduled.toLocaleString('pt-PT')}`);
};

/**
 * Scheduled task: Process overdue loans and generate fines
 * Runs daily at 3:00 AM to check for overdue loans
 * Creates fine records for users with books returned after due date
 *
 * @see {@link FineService.processOverdueLoans}
 */
scheduleDailyTask(3, 0, () => FineService.processOverdueLoans(), 'Processamento de Multas');

/**
 * Scheduled task: Send due date reminder notifications
 * Runs daily at 9:00 AM to notify users of upcoming due dates (48h + 24h reminders)
 * Helps users avoid late returns and fines
 *
 * @see {@link FineService.sendDueReminders}
 */
scheduleDailyTask(9, 0, () => FineService.sendDueReminders(), 'Lembretes de Devolução (48h + 24h)');

/**
 * Scheduled task: Expire old reservations
 * Runs daily at 4:00 AM to expire reservations not picked up within 48 hours
 * Cleans up the reservation queue for better user experience
 */
scheduleDailyTask(4, 0, async () => {
    const Reservation = require('./models/Reservation');
    await Reservation.expireOldReservations();
    console.log('✅ Reservas antigas expiradas');
}, 'Expiração de Reservas');

/**
 * Exported Express application
 * Import this module in server.js to start the HTTP server
 * 
 * @module app
 * @type {express.Application}
 */
module.exports = app;
