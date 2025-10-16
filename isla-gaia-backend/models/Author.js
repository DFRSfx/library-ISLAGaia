const pool = require('../config/database');

class Author {
    static async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM authors WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    static async findAll() {
        const [rows] = await pool.execute(
            'SELECT * FROM authors ORDER BY nome ASC'
        );
        return rows;
    }

    static async create(authorData) {
        const { nome, bio } = authorData;
        const [result] = await pool.execute(
            'INSERT INTO authors (nome, bio) VALUES (?, ?)',
            [nome, bio || null]
        );
        return result.insertId;
    }

    static async update(id, authorData) {
        const { nome, bio } = authorData;
        await pool.execute(
            'UPDATE authors SET nome = ?, bio = ? WHERE id = ?',
            [nome, bio || null, id]
        );
    }

    static async delete(id) {
        await pool.execute(
            'DELETE FROM authors WHERE id = ?',
            [id]
        );
    }

    static async search(searchTerm) {
        const [rows] = await pool.execute(
            'SELECT * FROM authors WHERE nome LIKE ? ORDER BY nome ASC',
            [`%${searchTerm}%`]
        );
        return rows;
    }
}

module.exports = Author;
