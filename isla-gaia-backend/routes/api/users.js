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

        // Contar downloads (total histórico de empréstimos devolvidos)
        const [downloadsCount] = await pool.execute(
            `SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado = 'devolvido'`,
            [userId]
        );

        // Obter data de criação da conta
        const user = await User.findById(userId);

        res.json({
            activeLoans: activeLoans,
            pendingReservations: reservationsCount[0].count,
            favorites: favoritesCount[0].count,
            downloads: downloadsCount[0].count,
            memberSince: user.created_at
        });
    } catch (error) {
        console.error('Erro ao buscar estatísticas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Retrieves loan history for a specific user
 * Users can only access their own history unless they are admins or librarians
 * @route GET /users/:id/loans
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.params.id - The ID of the user whose loan history to retrieve
 * @returns {200} Array of all loans (active and completed) for the user
 * @returns {400} Validation error
 * @returns {403} Permission denied - user can only access their own history
 * @returns {500} Internal server error
 */
router.get('/:id/loans', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        // Verificar se o utilizador está a aceder ao seu próprio histórico
        if (req.user.id !== parseInt(req.params.id) && req.user.role !== 'ADMIN' && req.user.role !== 'LIBRARIAN') {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        const loans = await Loan.findByUserId(req.params.id);
        res.json(loans);
    } catch (error) {
        console.error('Erro ao buscar histórico:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * Retrieves pending fines for a specific user
 * Returns all fines and the total amount owed
 * Users can only access their own fines unless they are admins or librarians
 * @route GET /users/:id/fines
 * @middleware authenticateToken - Verifies JWT token and extracts user info
 * @param {number} req.params.id - The ID of the user whose fines to retrieve
 * @returns {200} Object containing array of fines (multas) and total amount owed
 * @returns {400} Validation error
 * @returns {403} Permission denied - user can only access their own fines
 * @returns {500} Internal server error
 */
router.get('/:id/fines', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        // Verificar se o utilizador está a aceder às suas próprias multas
        if (req.user.id !== parseInt(req.params.id) && req.user.role !== 'ADMIN' && req.user.role !== 'LIBRARIAN') {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        const fines = await Fine.findByUserId(req.params.id);
        const total = await Fine.getTotalByUserId(req.params.id);

        res.json({
            multas: fines,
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
 * Converts to optimized WebP and saves to /uploads/profiles/{userid}/profile.webp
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

        // Validar formato base64
        if (!image.startsWith('data:image/')) {
            return res.status(400).json({ error: 'Formato de imagem inválido' });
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

        // Criar diretório de perfil se não existir
        const profileDir = path.join(__dirname, '../../public/uploads/profiles', userId.toString());
        if (!fs.existsSync(profileDir)) {
            fs.mkdirSync(profileDir, { recursive: true });
        }

        // Remover imagem antiga se existir
        try {
            const [user] = await pool.execute(
                'SELECT profile_img FROM users WHERE id = ?',
                [userId]
            );

            if (user[0]?.profile_img) {
                const oldImagePath = path.join(__dirname, '../../public', user[0].profile_img);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
        } catch (err) {
            console.warn('Não foi possível remover imagem antiga:', err);
        }

        // Salvar imagem otimizada em WebP
        // Resize to max 500x500 for profile pictures + aggressive compression
        const filename = 'profile.webp';
        const filepath = path.join(profileDir, filename);

        await sharp(buffer)
            .resize(500, 500, { fit: 'cover', position: 'center' })
            .webp({ quality: 75, effort: 6 })
            .toFile(filepath);

        // Guardar caminho do arquivo na BD
        const imagePath = `/uploads/profiles/${userId}/${filename}`;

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
 * Removes the physical file from disk and sets profile_img to NULL in database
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

        // Remover arquivo físico se existir
        if (user[0]?.profile_img) {
            try {
                const imagePath = path.join(__dirname, '../../public', user[0].profile_img);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }

                // Tentar remover diretório se estiver vazio
                const profileDir = path.join(__dirname, '../../public/uploads/profiles', userId.toString());
                if (fs.existsSync(profileDir) && fs.readdirSync(profileDir).length === 0) {
                    fs.rmdirSync(profileDir);
                }
            } catch (err) {
                console.warn('Erro ao remover arquivo físico:', err);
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
