const pool = require('../config/database');
const crypto = require('crypto');

class PasswordReset {
    // Gerar hash seguro do token
    static hashToken(token) {
        return crypto.createHash('sha256').update(token).digest('hex');
    }

    // Criar token de reset
    static async createToken(userId, expiryMinutes = 15) {
        // Gerar token aleatório seguro (32 bytes = 64 caracteres hex)
        const token = crypto.randomBytes(32).toString('hex');
        const tokenHash = this.hashToken(token);

        // Calcular data de expiração
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + expiryMinutes);

        // Invalidar tokens antigos do mesmo utilizador
        await pool.execute(
            'UPDATE password_reset_tokens SET is_used = TRUE WHERE user_id = ? AND is_used = FALSE',
            [userId]
        );

        // Inserir novo token
        const [result] = await pool.execute(
            'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
            [userId, tokenHash, expiresAt]
        );

        return {
            token, // Retornar token original (será enviado por email)
            tokenId: result.insertId,
            expiresAt
        };
    }

    // Validar token
    static async validateToken(token) {
        const tokenHash = this.hashToken(token);

        const [rows] = await pool.execute(`
            SELECT prt.*, u.id as user_id, u.email, u.nome
            FROM password_reset_tokens prt
            INNER JOIN users u ON prt.user_id = u.id
            WHERE prt.token_hash = ?
            AND prt.is_used = FALSE
            AND prt.expires_at > NOW()
        `, [tokenHash]);

        return rows[0] || null;
    }

    // Marcar token como usado
    static async markAsUsed(token) {
        const tokenHash = this.hashToken(token);

        await pool.execute(
            'UPDATE password_reset_tokens SET is_used = TRUE WHERE token_hash = ?',
            [tokenHash]
        );
    }

    // Incrementar tentativas
    static async incrementAttempts(token) {
        const tokenHash = this.hashToken(token);

        await pool.execute(
            'UPDATE password_reset_tokens SET attempts = attempts + 1 WHERE token_hash = ?',
            [tokenHash]
        );
    }

    // Controle de rate limiting por IP/email
    static async checkRateLimit(ipAddress, email) {
        // Limpar bloqueios expirados
        await pool.execute(
            'DELETE FROM password_reset_attempts WHERE blocked_until < NOW()'
        );

        const [rows] = await pool.execute(
            'SELECT * FROM password_reset_attempts WHERE ip_address = ? AND email = ?',
            [ipAddress, email]
        );

        if (rows.length === 0) {
            // Primeira tentativa
            await pool.execute(
                'INSERT INTO password_reset_attempts (ip_address, email, attempt_count) VALUES (?, ?, 1)',
                [ipAddress, email]
            );
            return { allowed: true, remainingAttempts: 2 };
        }

        const attempt = rows[0];

        // Verificar se está bloqueado
        if (attempt.blocked_until && new Date(attempt.blocked_until) > new Date()) {
            const minutesLeft = Math.ceil((new Date(attempt.blocked_until) - new Date()) / 60000);
            return {
                allowed: false,
                blocked: true,
                minutesLeft,
                message: `Muitas tentativas. Tente novamente em ${minutesLeft} minutos.`
            };
        }

        // Verificar número de tentativas
        if (attempt.attempt_count >= 3) {
            // Bloquear por 30 minutos
            const blockedUntil = new Date();
            blockedUntil.setMinutes(blockedUntil.getMinutes() + 30);

            await pool.execute(
                'UPDATE password_reset_attempts SET blocked_until = ?, attempt_count = attempt_count + 1 WHERE ip_address = ? AND email = ?',
                [blockedUntil, ipAddress, email]
            );

            return {
                allowed: false,
                blocked: true,
                minutesLeft: 30,
                message: 'Muitas tentativas. Tente novamente em 30 minutos.'
            };
        }

        // Incrementar contador
        await pool.execute(
            'UPDATE password_reset_attempts SET attempt_count = attempt_count + 1 WHERE ip_address = ? AND email = ?',
            [ipAddress, email]
        );

        return {
            allowed: true,
            remainingAttempts: 3 - attempt.attempt_count - 1
        };
    }

    // Resetar contador de tentativas (após sucesso)
    static async resetRateLimit(ipAddress, email) {
        await pool.execute(
            'DELETE FROM password_reset_attempts WHERE ip_address = ? AND email = ?',
            [ipAddress, email]
        );
    }

    // Limpar tokens expirados (manutenção)
    static async cleanupExpiredTokens() {
        const [result] = await pool.execute(
            'DELETE FROM password_reset_tokens WHERE expires_at < NOW() OR is_used = TRUE'
        );
        return result.affectedRows;
    }
}

module.exports = PasswordReset;
