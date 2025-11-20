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
const FineService = require('./services/fineService');
const { languageMiddleware } = require('./middleware/languageMiddleware');

const app = express();

// Trust proxy for rate limiting (when behind Apache/Nginx)
app.set('trust proxy', 1);

// Middleware de segurança
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(compression());

// CORS configurado para aceitar múltiplas origens
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://biblioteca-islagaia.pt',
    'http://biblioteca-islagaia.pt',
    'https://www.biblioteca-islagaia.pt',
    'http://www.biblioteca-islagaia.pt',
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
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

// Parser de body
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Cookie parser
app.use(cookieParser());

// Language detection middleware
app.use(languageMiddleware);

// Rate limiting geral - Aumentado para desenvolvimento
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: process.env.NODE_ENV === 'production' ? 100 : 1000, // 1000 em dev, 100 em prod
    message: 'Demasiados pedidos. Tente novamente mais tarde.',
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);

// Rate limiting mais restrito para catálogo (proteção anti-scraping)
const catalogLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: process.env.NODE_ENV === 'production' ? 50 : 500, // 500 em dev, 50 em prod
    message: 'Demasiados pedidos ao catálogo. Tente novamente mais tarde.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
        // Permitir mais requests para utilizadores autenticados
        return req.headers.authorization && req.headers.authorization.startsWith('Bearer ');
    }
});
app.use('/api/books', catalogLimiter);

// Rotas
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

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Endpoint não encontrado' });
});

// Error handler
app.use((error, req, res, next) => {
    console.error('Erro:', error);
    res.status(error.status || 500).json({
        error: error.message || 'Erro interno do servidor'
    });
});

// Tarefas agendadas
setInterval(() => {
    FineService.processOverdueLoans();
}, 24 * 60 * 60 * 1000); // Executar diariamente

setInterval(() => {
    FineService.sendDueReminders();
}, 12 * 60 * 60 * 1000); // Executar de 12 em 12 horas

module.exports = app;
