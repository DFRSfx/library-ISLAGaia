const pool = require('../config/database');

class Setting {
    /**
     * Buscar todas as configurações com filtros opcionais
     */
    static async findAll(filters = {}) {
        let query = 'SELECT * FROM global_settings WHERE 1=1';
        const params = [];

        if (filters.category) {
            query += ' AND category = ?';
            params.push(filters.category);
        }

        if (filters.is_public !== undefined) {
            query += ' AND is_public = ?';
            params.push(filters.is_public);
        }

        query += ' ORDER BY category, setting_key';

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    /**
     * Buscar configuração por chave
     */
    static async findByKey(key) {
        const [rows] = await pool.execute(
            'SELECT * FROM global_settings WHERE setting_key = ?',
            [key]
        );
        return rows[0];
    }

    /**
     * Atualizar valor de configuração com optimistic locking
     */
    static async updateValue(key, value, userId, expectedUpdatedAt = null) {
        // Buscar setting atual
        const current = await this.findByKey(key);
        if (!current) {
            throw new Error('Setting não encontrado');
        }

        // Validar optimistic lock se timestamp fornecido
        if (expectedUpdatedAt) {
            const currentTimestamp = new Date(current.updated_at).getTime();
            const expectedTimestamp = new Date(expectedUpdatedAt).getTime();

            if (currentTimestamp !== expectedTimestamp) {
                throw new Error('Setting foi modificado por outro utilizador. Por favor recarregue e tente novamente.');
            }
        }

        // Atualizar
        const [result] = await pool.execute(
            `UPDATE global_settings
             SET setting_value = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP
             WHERE setting_key = ?`,
            [value, userId, key]
        );

        return result.affectedRows > 0;
    }

    /**
     * Criar nova configuração
     */
    static async create(settingData) {
        const { setting_key, setting_value, setting_type, category, description, is_public } = settingData;

        const [result] = await pool.execute(
            `INSERT INTO global_settings
             (setting_key, setting_value, setting_type, category, description, is_public)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [setting_key, setting_value, setting_type || 'text', category || 'general', description, is_public || false]
        );

        return result.affectedRows > 0;
    }

    /**
     * Eliminar configuração
     */
    static async deleteByKey(key) {
        const [result] = await pool.execute(
            'DELETE FROM global_settings WHERE setting_key = ?',
            [key]
        );
        return result.affectedRows > 0;
    }

    /**
     * Obter configurações públicas como objeto chave-valor
     */
    static async getPublicSettings() {
        const [rows] = await pool.execute(
            'SELECT setting_key, setting_value FROM global_settings WHERE is_public = TRUE'
        );

        const settings = {};
        rows.forEach(row => {
            settings[row.setting_key] = row.setting_value;
        });

        return settings;
    }
}

module.exports = Setting;
