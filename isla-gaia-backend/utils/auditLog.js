const db = require('../config/database');

/**
 * Registar uma ação no audit log
 * @param {number|null} userId - ID do utilizador que realizou a ação
 * @param {string} action - Ação realizada (CREATE, UPDATE, DELETE, LOGIN, etc)
 * @param {string|null} targetType - Tipo de entidade alvo (USER, BOOK, LOAN, RESERVATION, etc)
 * @param {number|null} targetId - ID da entidade alvo
 * @param {object|null} meta - Informação adicional sobre a ação
 */
async function logAudit(userId, action, targetType = null, targetId = null, meta = null) {
    try {
        const metaJson = meta ? JSON.stringify(meta) : null;

        await db.query(`
            INSERT INTO audit_log (user_id, action, target_type, target_id, meta)
            VALUES (?, ?, ?, ?, ?)
        `, [userId, action, targetType, targetId, metaJson]);

        console.log(`[AUDIT] User ${userId || 'SYSTEM'} - ${action} ${targetType || ''} ${targetId || ''}`);
    } catch (error) {
        // Não falhar a operação se o log falhar, apenas registar o erro
        console.error('Failed to write audit log:', error);
    }
}

module.exports = { logAudit };
