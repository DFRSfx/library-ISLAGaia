const express = require('express');
const { param, body, validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const Loan = require('../../models/Loan');
const Fine = require('../../models/Fine');
const User = require('../../models/User');
const Reservation = require('../../models/Reservation');
const pool = require('../../config/database');
const { authenticateToken } = require('../../middleware/auth');
const { convertImagePathToUrlFromRequest } = require('../../utils/imageUrlHelper');
const { LOAN_STATUS, RESERVATION_STATUS } = require('../../constants/status');
const { UPLOAD_LIMITS } = require('../../constants/timing');
const r2Storage = require('../../services/r2Storage');
const router = express.Router();

/**
 * Retrieves statistics for the authenticated user
 * Returns counts for active loans, pending reservations, favorites, completed loans, and account age
 * @route GET /users/stats
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @returns {200} User statistics including activeLoans, pendingReservations, favorites, downloads, and memberSince
 * @returns {500} Internal server error
 */
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Contar empréstimos ativos
        const activeLoans = await Loan.countActiveByUserId(userId);

        // Contar reservas pendentes
        const [reservationsCount] = await pool.execute(
            `SELECT COUNT(*) as count FROM reservation WHERE user_id = ? AND estado = '${RESERVATION_STATUS.PENDING}'`,
            [userId]
        );

        // Contar favoritos
        const [favoritesCount] = await pool.execute(
            `SELECT COUNT(*) as count FROM favorites WHERE user_id = ?`,
            [userId]
        );

        // Contar histórico de empréstimos (devolvidos)
        const [historyCount] = await pool.execute(
            `SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado = '${LOAN_STATUS.RETURNED}'`,
            [userId]
        );

        // Data de registo do utilizador
        const [user] = await pool.execute(
            'SELECT created_at FROM users WHERE id = ?',
            [userId]
        );

        const memberSince = user[0]?.created_at
            ? new Date(user[0].created_at).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })
            : 'Recentemente';

        res.json({
            activeLoans,
            pendingReservations: reservationsCount[0].count,
            favorites: favoritesCount[0].count,
            downloads: historyCount[0].count,
            memberSince
        });
    } catch (error) {
        console.error('Erro ao buscar estatísticas do utilizador:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Retrieves borrowing history for the authenticated user
 * Returns completed loans with book details, ordered by return date (newest first)
 * @route GET /users/history
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @returns {200} Array of loan history items with book details
 * @returns {500} Internal server error
 */
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const [history] = await pool.execute(
            `SELECT l.id, l.data_inicio, l.data_prevista_devolucao, l.data_devolucao,
                    l.renovacoes, l.estado,
                    b.id as book_id, b.titulo, b.subtitulo, b.tipo, b.isbn,
                    c.codigo_copia,
                    GROUP_CONCAT(DISTINCT a.nome) as autores
             FROM loan l
             JOIN copy c ON l.copy_id = c.id
             JOIN books b ON c.book_id = b.id
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             WHERE l.user_id = ? AND l.estado = '${LOAN_STATUS.RETURNED}'
             GROUP BY l.id
             ORDER BY l.data_devolucao DESC`,
            [userId]
        );

        res.json(history);
    } catch (error) {
        console.error('Erro ao buscar histórico do utilizador:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Retrieves all fines for the authenticated user
 * Returns pending and paid fines with book details and calculates total pending amount
 * @route GET /users/fines
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @returns {200} Object containing fines array and total pending amount
 * @returns {500} Internal server error
 */
router.get('/fines', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const fines = await Fine.findByUserId(userId);
        const total = await Fine.calculateTotalByUserId(userId);

        res.json({
            fines,
            total
        });
    } catch (error) {
        console.error('Erro ao buscar multas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Uploads or updates the user's profile image
 * Accepts base64 encoded images with a maximum size of 5MB
 * Converts to optimized WebP and saves to Cloudflare R2 and/or /uploads/profiles/{userid}/profile.webp
 * Stores the file path in the database
 * @route POST /users/profile-image
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {string} req.body.image - Base64 encoded image string (must start with 'data:image/')
 * @returns {200} Success message with the profile image path
 * @returns {400} Validation error or invalid image format/size
 * @returns {500} Internal server error
 */
router.post('/profile-image', authenticateToken, [
    body('image').notEmpty().withMessage('Imagem é obrigatória')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.user.id;
        const { image } = req.body;

        // Validar formato base64 (allowlist explícita — bloqueia SVG e outros formatos)
        if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image)) {
            return res.status(400).json({ error: 'Formato de imagem inválido. Use JPEG, PNG ou WebP.' });
        }

        // Verificar tamanho (máximo definido em constants)
        const sizeInBytes = (image.length * 3) / 4;
        if (sizeInBytes > UPLOAD_LIMITS.MAX_PROFILE_IMAGE_SIZE_BYTES) {
            return res.status(400).json({
                error: `Imagem muito grande. Máximo ${UPLOAD_LIMITS.MAX_PROFILE_IMAGE_SIZE_MB}MB`
            });
        }

        // Extrair dados base64
        const base64String = image.split(',')[1] || image;
        const buffer = Buffer.from(base64String, 'base64');

        // Remover imagem antiga se existir
        try {
            const [user] = await pool.execute(
                'SELECT profile_img FROM users WHERE id = ?',
                [userId]
            );

            if (user[0]?.profile_img) {
                // Se R2 estiver configurado, remover do R2
                if (r2Storage.isR2Configured()) {
                    await r2Storage.deleteObject(user[0].profile_img);
                }
                // Remover do disco se existir (com proteção contra path traversal)
                const publicRoot = path.resolve(__dirname, '../../public/uploads/profiles');
                const oldImagePath = path.resolve(__dirname, '../../public', user[0].profile_img.replace(/^\/+/, ''));
                if (oldImagePath.startsWith(publicRoot + path.sep) && fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
        } catch (err) {
            console.warn('Não foi possível remover imagem antiga:', err.message);
        }

        // Otimizar imagem em WebP com Sharp em memória (com limite de pixels contra decompression bombs)
        const filename = 'profile.webp';
        const webpBuffer = await sharp(buffer, { limitInputPixels: 25_000_000 })
            .resize(500, 500, { fit: 'cover', position: 'center' })
            .webp({ quality: 75, effort: 6 })
            .toBuffer();

        const imagePath = `/uploads/profiles/${userId}/${filename}`;
        const storageKey = `uploads/profiles/${userId}/${filename}`;

        // 1. Se Cloudflare R2 estiver configurado, envia para o R2 bucket
        if (r2Storage.isR2Configured()) {
            await r2Storage.uploadBuffer(webpBuffer, storageKey, 'image/webp');
        }

        // 2. Se não estiver em ambiente read-only (ex: desenvolvimento local), guarda também em disco
        if (!process.env.VERCEL) {
            try {
                const profileDir = path.join(__dirname, '../../public/uploads/profiles', userId.toString());
                if (!fs.existsSync(profileDir)) {
                    fs.mkdirSync(profileDir, { recursive: true });
                }
                const filepath = path.join(profileDir, filename);
                fs.writeFileSync(filepath, webpBuffer);
            } catch (err) {
                console.warn('Aviso ao guardar em disco local:', err.message);
            }
        }

        // Guardar caminho do arquivo na BD
        await pool.execute(
            'UPDATE users SET profile_img = ? WHERE id = ?',
            [imagePath, userId]
        );

        // Converter path para URL completa para resposta
        const imageUrl = convertImagePathToUrlFromRequest(imagePath, req);

        res.json({
            message: 'Imagem de perfil atualizada com sucesso',
            profile_img: imageUrl
        });
    } catch (error) {
        console.error('Erro ao fazer upload da imagem:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Deletes the user's profile image
 * Removes the physical file from disk/R2 and sets profile_img to NULL in database
 * @route DELETE /users/profile-image
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @returns {200} Success message confirming image removal
 * @returns {500} Internal server error
 */
router.delete('/profile-image', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Obter caminho da imagem atual
        const [user] = await pool.execute(
            'SELECT profile_img FROM users WHERE id = ?',
            [userId]
        );

        if (user[0]?.profile_img) {
            // Remover do R2 se configurado
            if (r2Storage.isR2Configured()) {
                await r2Storage.deleteObject(user[0].profile_img);
            }

            // Remover arquivo físico do disco se existir
            try {
                const publicRoot = path.resolve(__dirname, '../../public/uploads/profiles');
                const imagePath = path.resolve(__dirname, '../../public', user[0].profile_img.replace(/^\/+/, ''));
                if (imagePath.startsWith(publicRoot + path.sep) && fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }

                // Tentar remover diretório se estiver vazio
                const profileDir = path.join(__dirname, '../../public/uploads/profiles', userId.toString());
                if (fs.existsSync(profileDir) && fs.readdirSync(profileDir).length === 0) {
                    fs.rmdirSync(profileDir);
                }
            } catch (err) {
                console.warn('Erro ao remover arquivo físico local:', err.message);
            }
        }

        // Remover referência na base de dados
        await pool.execute(
            'UPDATE users SET profile_img = NULL WHERE id = ?',
            [userId]
        );

        res.json({ message: 'Imagem de perfil removida com sucesso' });
    } catch (error) {
        console.error('Erro ao remover imagem:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
