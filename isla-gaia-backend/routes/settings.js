const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const Setting = require('../models/Setting');
const settingsCache = require('../services/settingsCache');
const { logAudit } = require('../utils/auditLog');
const { authenticateToken } = require('../middleware/auth');

// Middleware para requerer role ADMIN
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
    }
    next();
};

/**
 * Helper: Validar valor baseado no tipo de setting
 */
function validateSettingValue(type, value) {
    switch (type) {
        case 'email':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                return 'Email inválido';
            }
            break;
        case 'url':
            try {
                const url = new URL(value);
                if (!['http:', 'https:'].includes(url.protocol)) {
                    return 'URL deve usar protocolo HTTP ou HTTPS';
                }
            } catch {
                return 'URL inválido';
            }
            break;
        case 'number':
            if (isNaN(parseFloat(value))) {
                return 'Valor deve ser numérico';
            }
            break;
        case 'phone':
            if (!value.trim()) {
                return 'Telefone não pode estar vazio';
            }
            break;
        case 'text':
            if (value.length > 255) {
                return 'Texto muito longo (máximo 255 caracteres)';
            }
            break;
        case 'textarea':
            if (value.length > 2000) {
                return 'Texto muito longo (máximo 2000 caracteres)';
            }
            break;
    }
    return null; // válido
}

/**
 * GET /api/admin/settings - Listar todas as configurações (ADMIN)
 */
router.get('/admin/settings', authenticateToken, requireAdmin, [
    query('category').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const filters = {};
        if (req.query.category) {
            filters.category = req.query.category;
        }

        const settings = await Setting.findAll(filters);
        res.json(settings);
    } catch (error) {
        console.error('Erro ao listar settings:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/admin/settings/:key - Atualizar configuração (ADMIN)
 */
router.put('/admin/settings/:key', authenticateToken, requireAdmin, [
    param('key').trim().notEmpty(),
    body('value').trim().notEmpty(),
    body('updated_at').optional().isISO8601()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { key } = req.params;
        const { value, updated_at } = req.body;

        // Buscar setting atual
        const currentSetting = await Setting.findByKey(key);
        if (!currentSetting) {
            return res.status(404).json({ error: 'Configuração não encontrada' });
        }

        // Validar valor baseado no tipo
        const validationError = validateSettingValue(currentSetting.setting_type, value);
        if (validationError) {
            return res.status(400).json({ error: validationError });
        }

        const oldValue = currentSetting.setting_value;

        // Atualizar com optimistic locking
        try {
            await Setting.updateValue(key, value, req.user.id, updated_at);
        } catch (error) {
            if (error.message.includes('modificado por outro utilizador')) {
                return res.status(409).json({
                    error: error.message,
                    conflict: true
                });
            }
            throw error;
        }

        // Atualizar cache
        await settingsCache.set(key, value);

        // Log de auditoria
        await logAudit(req.user.id, 'UPDATE_SETTING', 'SETTING', null, {
            setting_key: key,
            old_value: oldValue,
            new_value: value,
            category: currentSetting.category
        });

        // Retornar setting atualizado
        const updatedSetting = await Setting.findByKey(key);

        res.json({
            message: 'Configuração atualizada com sucesso',
            setting: updatedSetting
        });
    } catch (error) {
        console.error('Erro ao atualizar setting:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/settings/public - Obter configurações públicas (SEM AUTH)
 */
router.get('/public', async (req, res) => {
    try {
        // Filtrar apenas públicas (verificar na DB para segurança)
        const dbPublicSettings = await Setting.getPublicSettings();

        res.json(dbPublicSettings);
    } catch (error) {
        console.error('Erro ao obter settings públicos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
