/**
 * Application Configuration Module
 * 
 * Main Express application configuration for the ISLA GAIA Library Management System
 * Configures middleware, security, CORS, rate limiting, routes, and scheduled tasks
 * 
 * Features:
 * - Security headers with Helmet
 * - CORS with multi-origin support (including Vercel unified domain and preview deployments)
 * - Cloudflare R2 image redirects and caching
 * - Rate limiting for general API and catalog endpoints
 * - Request body parsing with size limits
 * - Internationalization support
 * - Serverless adaptation for Vercel with Cron endpoints
 * 
 * @module app
 */

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const authRoutes = require('./routes/api/auth');
const bookRoutes = require('./routes/api/books');
const loanRoutes = require('./routes/api/loans');
const reservationRoutes = require('./routes/api/reservations');
const userRoutes = require('./routes/api/users');
const reportRoutes = require('./routes/api/reports');
const adminRoutes = require('./routes/admin');
const categoryRoutes = require('./routes/api/categories');
const authorRoutes = require('./routes/api/authors');
const favoriteRoutes = require('./routes/api/favorites');
const languageRoutes = require('./routes/api/language');
const courseRequirementsRoutes = require('./routes/api/course-requirements');
const secretaryRoutes = require('./routes/api/secretary');
const settingsRoutes = require('./routes/api/settings');
const renewalRequestsRoutes = require('./routes/api/renewalRequests');
const settingsCache = require('./services/settingsCache');
const FineService = require('./services/fineService');
const notificationScheduler = require('./services/notificationScheduler');
const { languageMiddleware } = require('./middleware/languageMiddleware');

/**
 * Express application instance
 * @type {express.Application}
 */
const app = express();

/**
 * Trust proxy configuration
 * Enables proper client IP detection when behind reverse proxy (Vercel / Apache / Nginx)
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
 * Includes Vercel custom domain, localhost for development, and configured URLs
 * @type {string[]}
 */
const allowedOrigins = [
    'https://bibliotecaislagaia.dariosoares.dev',
    'http://localhost:5173',
    'http://localhost:3000',
    process.env.BACKEND_URL,
    process.env.FRONTEND_URL
].filter(Boolean);

/**
 * CORS (Cross-Origin Resource Sharing) configuration
 * Implements environment-aware origin validation:
 * - Allows requests without origin (same-origin requests, health checks, curl)
 * - Allows Vercel preview deployments (*.vercel.app)
 * - Whitelists configured production domains
 */
app.use(cors({
    origin: function (origin, callback) {
        const isProduction = process.env.NODE_ENV === 'production';

        // Requests sem origin (ex: same-origin fetch, curl, health checks internos)
        if (!origin) {
            return callback(null, true);
        }

        // Permitir preview deployments apenas do próprio projeto na Vercel
        if (/^https:\/\/library-isla-?gaia[a-z0-9-]*\.vercel\.app$/i.test(origin)) {
            return callback(null, true);
        }

        // Verificar se a origem está na lista de permitidas
        if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        // Em desenvolvimento, permitir mas avisar
        if (!isProduction) {
            console.warn(`⚠️  CORS: Origem não configurada - ${origin}`);
            return callback(null, true);
        }

        // Em produção, bloquear origens desconhecidas
        console.warn(`🚫 CORS: Origem bloqueada - ${origin}`);
        return callback(new Error('Origem não permitida pelo CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
}));

/**
 * Request body parser middleware
 * Global limit kept small (1MB) to prevent memory-exhaustion DoS;
 * higher limit (20MB) is scoped exclusively to image-upload endpoints.
 */
const uploadBodyParser = express.json({ limit: '20mb' });
app.use('/api/books', uploadBodyParser);
app.use('/api/users/profile-image', uploadBodyParser);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

/**
 * Cookie parser middleware
 * Enables reading and writing cookies (used for language preferences)
 */
app.use(cookieParser());

/**
 * Static file serving middleware with CORS headers
 * Serves uploaded images, documents, and other static files
 * Available at: http://host/uploads/*
 * Automatically redirects to Cloudflare R2 public URL when configured!
 */
app.use('/uploads', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Cache-Control', 'public, max-age=31536000');

    // Se R2_PUBLIC_URL estiver configurado, redirecionar para o Cloudflare R2
    if (process.env.R2_PUBLIC_URL) {
        const r2Base = process.env.R2_PUBLIC_URL.replace(/\/+$/, '');
        const cleanSubPath = req.url.replace(/^\/+/, '');
        return res.redirect(301, `${r2Base}/uploads/${cleanSubPath}`);
    }

    next();
}, express.static(path.join(__dirname, 'public/uploads')));

/**
 * Language detection and internationalization middleware
 */
app.use(languageMiddleware);

/**
 * General rate limiter for all API endpoints
 */
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : (process.env.NODE_ENV === 'production' ? 200 : 1000),
    message: 'Demasiados pedidos. Tente novamente mais tarde.',
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);

/**
 * Catalog-specific rate limiter
 */
const catalogLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.CATALOG_RATE_LIMIT_MAX ? parseInt(process.env.CATALOG_RATE_LIMIT_MAX) : (process.env.NODE_ENV === 'production' ? 120 : 500),
    message: 'Demasiados pedidos ao catálogo. Tente novamente mais tarde.',
    standardHeaders: true,
    legacyHeaders: false
});
app.use('/api/books', catalogLimiter);

/**
 * Authentication endpoints rate limiter
 */
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.AUTH_RATE_LIMIT_MAX ? parseInt(process.env.AUTH_RATE_LIMIT_MAX) : (process.env.NODE_ENV === 'production' ? 20 : 50),
    message: 'Demasiadas tentativas de autenticação. Tente novamente em 15 minutos.',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.ip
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
 * @route GET /api/health
 */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        serverless: Boolean(process.env.VERCEL)
    });
});

/**
 * Vercel Cron endpoint: Execute daily scheduled maintenance tasks
 * Securely triggered by Vercel Cron using CRON_SECRET
 * @route GET /api/cron/daily-tasks
 */
app.get('/api/cron/daily-tasks', async (req, res) => {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.authorization || '';
    const expected = cronSecret ? `Bearer ${cronSecret}` : '';

    const authorized =
        cronSecret &&
        authHeader.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected));

    if (!authorized) {
        return res.status(401).json({ error: 'Não autorizado' });
    }

    try {
        console.log('⏰ Executando tarefas diárias via cron...');
        await FineService.processOverdueLoans();
        await FineService.sendDueReminders();
        const Reservation = require('./models/Reservation');
        await Reservation.expireOldReservations();

        res.json({
            success: true,
            message: 'Tarefas diárias executadas com sucesso',
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        console.error('Erro ao executar cron diário:', err);
        res.status(500).json({ error: 'Erro ao executar tarefas diárias' });
    }
});

/**
 * 404 Not Found handler
 * Catches all unmatched routes and returns a 404 error
 */
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Endpoint não encontrado' });
});

/**
 * Global error handler middleware
 */
app.use((error, req, res, next) => {
    console.error('Erro:', error);
    const status = error.status || 500;
    const isProduction = process.env.NODE_ENV === 'production';
    res.status(status).json({
        error: isProduction && status >= 500 ? 'Erro interno do servidor' : (error.message || 'Erro interno do servidor')
    });
});

/**
 * Initialize Settings Cache
 * Loads all global settings into memory on startup for fast access
 */
settingsCache.init().catch(err => {
    console.error('[ERROR] Failed to initialize settings cache:', err);
    if (!process.env.VERCEL) {
        process.exit(1);
    }
});

/**
 * Initialize Notification Scheduler and Standalone Scheduled Tasks
 * In Vercel serverless environment, long-running timers freeze and do not run.
 * Instead, they run only in standalone server mode. On Vercel, use /api/cron/daily-tasks.
 */
if (!process.env.VERCEL) {
    notificationScheduler.initializeSchedules();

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

            setInterval(() => {
                console.log(`🔄 Executando: ${taskName}`);
                task();
            }, 24 * 60 * 60 * 1000);
        }, timeUntilFirst);

        console.log(`📅 ${taskName} agendado para ${scheduled.toLocaleString('pt-PT')}`);
    };

    scheduleDailyTask(3, 0, () => FineService.processOverdueLoans(), 'Processamento de Multas');
    scheduleDailyTask(9, 0, () => FineService.sendDueReminders(), 'Lembretes de Devolução (48h + 24h)');
    scheduleDailyTask(4, 0, async () => {
        const Reservation = require('./models/Reservation');
        await Reservation.expireOldReservations();
        console.log('\nReservas antigas expiradas');
    }, 'Expiração de Reservas');
}

module.exports = app;
