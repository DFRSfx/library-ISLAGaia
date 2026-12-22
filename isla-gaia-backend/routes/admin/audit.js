const express = require('express');
const db = require('../../config/database');

const router = express.Router();

/**
 * GET /api/admin/audit-logs - Retrieve audit logs with filtering and pagination
 *
 * @route GET /api/admin/audit-logs
 * @access Admin, Librarian
 */
router.get('/audit-logs', async (req, res) => {
    try {
        const { action, userId, targetType, startDate, endDate } = req.query;
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
        const offset = (page - 1) * limit;

        // Construir query base
        let whereConditions = [];
        let queryParams = [];

        if (action) {
            whereConditions.push('action LIKE ?');
            queryParams.push(`%${action}%`);
        }

        if (userId) {
            whereConditions.push('user_id = ?');
            queryParams.push(userId);
        }

        if (targetType) {
            whereConditions.push('target_type = ?');
            queryParams.push(targetType);
        }

        if (startDate) {
            whereConditions.push('created_at >= ?');
            queryParams.push(startDate);
        }

        if (endDate) {
            whereConditions.push('created_at <= ?');
            queryParams.push(endDate);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Buscar logs com informações do utilizador
        const [logs] = await db.query(`
            SELECT
                al.id,
                al.user_id,
                u.nome as user_name,
                u.email as user_email,
                al.action,
                al.target_type,
                al.target_id,
                al.meta,
                al.created_at
            FROM audit_log al
            LEFT JOIN users u ON al.user_id = u.id
            ${whereClause}
            ORDER BY al.created_at DESC
            LIMIT ? OFFSET ?
        `, [...queryParams, parseInt(limit), parseInt(offset)]);

        // Contar total de logs para paginação
        const [countResult] = await db.query(`
            SELECT COUNT(*) as total
            FROM audit_log al
            ${whereClause}
        `, queryParams);

        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        // Processar meta (JSON) para cada log
        const processedLogs = logs.map(log => {
            let parsedMeta = null;
            if (log.meta) {
                try {
                    parsedMeta = JSON.parse(log.meta);
                } catch (e) {
                    parsedMeta = log.meta;
                }
            }

            return {
                ...log,
                meta: parsedMeta
            };
        });

        res.json({
            data: processedLogs,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages
            }
        });
    } catch (error) {
        console.error('Erro ao buscar audit logs:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
