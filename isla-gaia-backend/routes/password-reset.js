const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const emailService = require('../services/emailService');
const { validatePasswordMiddleware } = require('../middleware/passwordValidator');

// Função auxiliar para obter IP do cliente
const getClientIp = (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0].trim() ||
        req.headers['x-real-ip'] ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        'unknown';
};

/**
 * POST /api/password-reset/forgot-password
 * Endpoint para solicitar redefinição de senha
 */
router.post('/forgot-password',
    [
        body('email')
            .isEmail()
            .normalizeEmail({ gmail_remove_dots: false })
            .withMessage('Email inválido')
    ],
    async (req, res) => {
        try {
            // Validar entrada
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    message: 'Email inválido'
                });
            }

            const { email, language = 'pt' } = req.body;
            const clientIp = getClientIp(req);

            // Verificar rate limiting
            const rateLimitCheck = await PasswordReset.checkRateLimit(clientIp, email);

            if (!rateLimitCheck.allowed) {
                return res.status(429).json({
                    success: false,
                    message: rateLimitCheck.message
                });
            }

            // SEMPRE retornar mensagem neutra, independentemente se o email existe
            const neutralMessage = 'Se existir uma conta associada a este email, enviaremos um link para redefinir a sua palavra-passe.';

            // Buscar utilizador
            const user = await User.findByEmail(email);

            // Se o utilizador existir, criar token e enviar email
            if (user) {
                console.log(`🔍 DEBUG: Utilizador encontrado:`, {
                    id: user.id,
                    email: email,
                    nome: user.nome
                });

                // Gerar token de reset
                const { token, expiresAt } = await PasswordReset.createToken(user.id, 15);
                console.log(`🔍 DEBUG: Token gerado:`, {
                    tokenLength: token.length,
                    expiresAt: expiresAt
                });

                // Enviar email (não aguardar para não revelar se o email existe)
                console.log(`📧 DEBUG: Iniciando envio de email para ${email} no idioma ${language}...`);
                emailService.sendPasswordResetEmail(email, token, user.nome, language)
                    .then((result) => {
                        console.log('✅ DEBUG: Email enviado com sucesso:', result);
                    })
                    .catch(err => {
                        console.error('❌ DEBUG: Erro ao enviar email de reset:', err);
                        console.error('❌ DEBUG: Detalhes do erro:', {
                            message: err.message,
                            code: err.code,
                            command: err.command
                        });
                    });

                console.log(`✅ Token de reset criado para ${email}, expira em ${expiresAt}`);
            } else {
                console.log(`⚠️ Tentativa de reset para email não existente: ${email}`);
            }

            // Sempre retornar resposta neutra após um pequeno delay (prevenir timing attack)
            setTimeout(() => {
                res.status(200).json({
                    success: true,
                    message: neutralMessage
                });
            }, Math.random() * 100 + 50); // 50-150ms de delay aleatório

        } catch (error) {
            console.error('Erro no forgot-password:', error);
            res.status(500).json({
                success: false,
                message: 'Erro ao processar pedido. Tente novamente mais tarde.'
            });
        }
    }
);

/**
 * GET /api/password-reset/validate-token/:token
 * Endpoint para validar se o token é válido
 */
router.get('/validate-token/:token', async (req, res) => {
    try {
        const { token } = req.params;

        if (!token || token.length < 32) {
            return res.status(400).json({
                success: false,
                message: 'Token inválido'
            });
        }

        // Validar token
        const tokenData = await PasswordReset.validateToken(token);

        if (!tokenData) {
            return res.status(400).json({
                success: false,
                message: 'Token inválido ou expirado'
            });
        }

        // Token válido
        res.status(200).json({
            success: true,
            message: 'Token válido',
            data: {
                email: tokenData.email,
                expiresAt: tokenData.expires_at
            }
        });

    } catch (error) {
        console.error('Erro na validação do token:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao validar token'
        });
    }
});

/**
 * POST /api/password-reset/reset-password
 * Endpoint para redefinir a senha
 */
router.post('/reset-password',
    [
        body('token')
            .isLength({ min: 32 })
            .withMessage('Token inválido'),
        body('newPassword')
            .notEmpty()
            .withMessage('Nova senha é obrigatória'),
        body('confirmPassword')
            .notEmpty()
            .withMessage('Confirmação de senha é obrigatória')
    ],
    validatePasswordMiddleware, // Valida senha forte
    async (req, res) => {
        try {
            // Validar entrada
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    message: 'Dados inválidos',
                    errors: errors.array()
                });
            }

            const { token, newPassword, language = 'pt' } = req.body;

            // Validar token
            const tokenData = await PasswordReset.validateToken(token);

            if (!tokenData) {
                // Incrementar tentativa se o token existe (mas expirou ou foi usado)
                await PasswordReset.incrementAttempts(token).catch(() => { });

                return res.status(400).json({
                    success: false,
                    message: 'Token inválido ou expirado'
                });
            }

            // Hash da nova senha
            const saltRounds = 10;
            const passwordHash = await bcrypt.hash(newPassword, saltRounds);

            // Atualizar senha do utilizador
            await User.update(tokenData.user_id, {
                password_hash: passwordHash
            });

            // Marcar token como usado
            await PasswordReset.markAsUsed(token);

            // Resetar rate limit
            const clientIp = getClientIp(req);
            await PasswordReset.resetRateLimit(clientIp, tokenData.email);

            // Enviar email de confirmação (não aguardar)
            emailService.sendPasswordChangedNotification(tokenData.email, tokenData.nome, language)
                .catch(err => {
                    console.error('Erro ao enviar email de confirmação:', err);
                });

            console.log(`✅ Senha redefinida com sucesso para ${tokenData.email}`);

            res.status(200).json({
                success: true,
                message: 'A sua palavra-passe foi redefinida com sucesso'
            });

        } catch (error) {
            console.error('Erro ao redefinir senha:', error);
            res.status(500).json({
                success: false,
                message: 'Erro ao redefinir senha. Tente novamente mais tarde.'
            });
        }
    }
);

module.exports = router;
