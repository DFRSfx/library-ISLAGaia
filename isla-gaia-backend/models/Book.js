const pool = require('../config/database');

class Book {
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT b.*, GROUP_CONCAT(DISTINCT a.nome) as autores, GROUP_CONCAT(DISTINCT c.nome) as categorias
             FROM books b
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             LEFT JOIN book_category bc ON b.id = bc.book_id
             LEFT JOIN category c ON bc.category_id = c.id
             WHERE b.id = ?
             GROUP BY b.id`,
            [id]
        );
        return rows[0];
    }

    static async create(bookData) {
        const { tipo, titulo, subtitulo, resumo, isbn, ano, edicao, idioma, paginas, editora, capa, ficheiro_url } = bookData;
        const [result] = await pool.execute(
            `INSERT INTO books (tipo, titulo, subtitulo, resumo, isbn, ano, edicao, idioma, paginas, editora, capa, ficheiro_url, disponibilidade_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'disponivel')`,
            [tipo, titulo, subtitulo, resumo, isbn, ano, edicao, idioma, paginas, editora, capa, ficheiro_url]
        );
        return result.insertId;
    }

    static async search(filters = {}, limit = 20, offset = 0) {
        let query = `SELECT b.*,
                     GROUP_CONCAT(DISTINCT a.nome) as autores,
                     GROUP_CONCAT(DISTINCT c.nome) as categorias,
                     GROUP_CONCAT(DISTINCT c.id) as categoria_ids
                     FROM books b
                     LEFT JOIN book_author ba ON b.id = ba.book_id
                     LEFT JOIN authors a ON ba.author_id = a.id
                     LEFT JOIN book_category bc ON b.id = bc.book_id
                     LEFT JOIN category c ON bc.category_id = c.id
                     WHERE 1=1`;
        const params = [];

        if (filters.search) {
            // Use LIKE search as fallback if FULLTEXT is not available
            query += ' AND (b.titulo LIKE ? OR b.resumo LIKE ? OR a.nome LIKE ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        if (filters.tipo) {
            query += ' AND b.tipo = ?';
            params.push(filters.tipo);
        }

        if (filters.idioma) {
            query += ' AND b.idioma = ?';
            params.push(filters.idioma);
        }

        if (filters.ano) {
            query += ' AND b.ano = ?';
            params.push(filters.ano);
        }

        if (filters.disponibilidade_status) {
            query += ' AND b.disponibilidade_status = ?';
            params.push(filters.disponibilidade_status);
        }

        if (filters.area || filters.category_id) {
            query += ' AND c.id = ?';
            params.push(filters.area || filters.category_id);
        }

        query += ' GROUP BY b.id ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    static async addAuthor(bookId, authorId) {
        await pool.execute(
            'INSERT INTO book_author (book_id, author_id) VALUES (?, ?)',
            [bookId, authorId]
        );
    }

    static async addCategory(bookId, categoryId) {
        await pool.execute(
            'INSERT INTO book_category (book_id, category_id) VALUES (?, ?)',
            [bookId, categoryId]
        );
    }

    static async updateAvailability(id, status) {
        await pool.execute(
            'UPDATE books SET disponibilidade_status = ? WHERE id = ?',
            [status, id]
        );
    }
}

module.exports = Book;
