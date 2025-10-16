const pool = require('../config/database');

class Category {
    static async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM category WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    static async findAll() {
        const [rows] = await pool.execute(
            'SELECT * FROM category ORDER BY nome ASC'
        );
        return rows;
    }

    static async create(categoryData) {
        const { nome, descricao, parent_id } = categoryData;
        const [result] = await pool.execute(
            'INSERT INTO category (nome, descricao, parent_id) VALUES (?, ?, ?)',
            [nome, descricao || null, parent_id || null]
        );
        return result.insertId;
    }

    static async update(id, categoryData) {
        const { nome, descricao, parent_id } = categoryData;
        await pool.execute(
            'UPDATE category SET nome = ?, descricao = ?, parent_id = ? WHERE id = ?',
            [nome, descricao || null, parent_id || null, id]
        );
    }

    static async delete(id) {
        await pool.execute(
            'DELETE FROM category WHERE id = ?',
            [id]
        );
    }
}

module.exports = Category;
