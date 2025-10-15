const pool = require('../config/database');

class User {
    static async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    static async findByEmail(email) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
        return rows[0];
    }

    static async create(userData) {
        const { nome, email, password_hash, role, numero_estudante, departamento_id } = userData;
        const [result] = await pool.execute(
            'INSERT INTO users (nome, email, password_hash, role, numero_estudante, departamento_id) VALUES (?, ?, ?, ?, ?, ?)',
            [nome, email, password_hash, role, numero_estudante, departamento_id]
        );
        return result.insertId;
    }

    static async update(id, userData) {
        const fields = Object.keys(userData).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(userData), id];

        await pool.execute(
            `UPDATE users SET ${fields} WHERE id = ?`,
            values
        );
    }

    static async findAll(filters = {}) {
        let query = 'SELECT * FROM users WHERE 1=1';
        const params = [];

        if (filters.role) {
            query += ' AND role = ?';
            params.push(filters.role);
        }

        if (filters.estado) {
            query += ' AND estado = ?';
            params.push(filters.estado);
        }

        const [rows] = await pool.execute(query, params);
        return rows;
    }
}

module.exports = User;
