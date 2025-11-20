const pool = require('../config/database');

class Book {
    // 🔹 Buscar livro por ID (inclui autores, categorias e imagens)
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT b.id, b.codigo, b.tipo, b.titulo, b.subtitulo, b.resumo, b.isbn, b.ano,
             b.edicao, b.idioma, b.paginas, b.editora, b.stock,
             b.ficheiro_url, b.disponibilidade_status,
             b.created_at, b.updated_at, b.imagens,
             GROUP_CONCAT(DISTINCT a.nome) as autores,
             GROUP_CONCAT(DISTINCT a.id) as autor_ids,
             GROUP_CONCAT(DISTINCT c.nome) as categorias,
             GROUP_CONCAT(DISTINCT c.id) as categoria_ids
             FROM books b
             LEFT JOIN book_author ba ON b.id = ba.book_id
             LEFT JOIN authors a ON ba.author_id = a.id
             LEFT JOIN book_category bc ON b.id = bc.book_id
             LEFT JOIN category c ON bc.category_id = c.id
             WHERE b.id = ?
             GROUP BY b.id`,
            [id]
        );

        const book = rows[0];
        if (!book) return null;

        // Parse JSON de imagens (caso o MySQL devolva string)
        if (book.imagens) {
            try {
                book.imagens = JSON.parse(book.imagens);
            } catch {
                book.imagens = [];
            }
        } else {
            book.imagens = [];
        }

        return book;
    }

    // 🔹 Criar novo livro
    static async create(bookData) {
        const {
            codigo,
            tipo,
            titulo,
            subtitulo,
            resumo,
            isbn,
            ano,
            edicao,
            idioma,
            paginas,
            editora,
            ficheiro_url,
            imagens,
            stock
        } = bookData;

        const values = [
            codigo ?? null,
            tipo,
            titulo,
            subtitulo ?? null,
            resumo ?? null,
            isbn ?? null,
            ano ?? null,
            edicao ?? null,
            idioma ?? null,
            paginas ?? null,
            editora ?? null,
            ficheiro_url ?? null,
            imagens ? JSON.stringify(imagens) : null,
            stock ?? 0
        ];

        const [result] = await pool.execute(
            `INSERT INTO books
             (codigo, tipo, titulo, subtitulo, resumo, isbn, ano, edicao, idioma, paginas, editora, ficheiro_url, imagens, stock, disponibilidade_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'disponivel')`,
            values
        );

        return result.insertId;
    }

    // 🔹 Pesquisa / listagem com filtros
    static async search(filters = {}, limit = 20, offset = 0) {
        let query = `SELECT b.id, b.codigo, b.tipo, b.titulo, b.subtitulo, b.resumo, b.isbn, b.ano,
                     b.edicao, b.idioma, b.paginas, b.editora, b.stock,
                     b.ficheiro_url, b.disponibilidade_status,
                     b.created_at, b.updated_at, b.imagens,
                     GROUP_CONCAT(DISTINCT a.nome) as autores,
                     GROUP_CONCAT(DISTINCT a.id) as autor_ids,
                     GROUP_CONCAT(DISTINCT c.nome) as categorias,
                     GROUP_CONCAT(DISTINCT c.id) as categoria_ids
                     FROM books b
                     LEFT JOIN book_author ba ON b.id = ba.book_id
                     LEFT JOIN authors a ON ba.author_id = a.id
                     LEFT JOIN book_category bc ON b.id = bc.book_id
                     LEFT JOIN category c ON bc.category_id = c.id
                     WHERE 1=1`;
        const params = [];

        // 🔍 Filtros
        if (filters.search) {
            query += ' AND (b.titulo LIKE ? OR b.resumo LIKE ? OR a.nome LIKE ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        if (filters.tipo) { query += ' AND b.tipo = ?'; params.push(filters.tipo); }
        if (filters.idioma) { query += ' AND b.idioma = ?'; params.push(filters.idioma); }

        // Year filter - support both specific year and year range
        if (filters.ano) {
            query += ' AND b.ano = ?';
            params.push(filters.ano);
        } else if (filters.ano_min && filters.ano_max) {
            query += ' AND b.ano BETWEEN ? AND ?';
            params.push(filters.ano_min, filters.ano_max);
        } else if (filters.ano_min) {
            query += ' AND b.ano >= ?';
            params.push(filters.ano_min);
        } else if (filters.ano_max) {
            query += ' AND b.ano <= ?';
            params.push(filters.ano_max);
        }

        if (filters.disponibilidade_status) { query += ' AND b.disponibilidade_status = ?'; params.push(filters.disponibilidade_status); }
        if (filters.area || filters.category_id) {
            query += ' AND c.id = ?';
            params.push(filters.area || filters.category_id);
        }

        query += ' GROUP BY b.id ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [rows] = await pool.execute(query, params);

        // 🔹 Converte JSON de imagens
        return rows.map(b => {
            if (b.imagens) {
                try {
                    b.imagens = JSON.parse(b.imagens);
                } catch {
                    b.imagens = [];
                }
            } else {
                b.imagens = [];
            }
            return b;
        });
    }

    // 🔹 Adicionar autor
    static async addAuthor(bookId, authorId) {
        await pool.execute('INSERT INTO book_author (book_id, author_id) VALUES (?, ?)', [bookId, authorId]);
    }

    // 🔹 Adicionar categoria
    static async addCategory(bookId, categoryId) {
        await pool.execute('INSERT INTO book_category (book_id, category_id) VALUES (?, ?)', [bookId, categoryId]);
    }

    // 🔹 Atualizar livro (inclui imagens)
    static async update(id, bookData) {
        const {
            codigo,
            tipo,
            titulo,
            subtitulo,
            resumo,
            isbn,
            ano,
            edicao,
            idioma,
            paginas,
            editora,
            ficheiro_url,
            imagens,
            stock
        } = bookData;

        const fields = [];
        const values = [];

        if (codigo !== undefined) { fields.push('codigo = ?'); values.push(codigo); }
        if (tipo !== undefined) { fields.push('tipo = ?'); values.push(tipo); }
        if (titulo !== undefined) { fields.push('titulo = ?'); values.push(titulo); }
        if (subtitulo !== undefined) { fields.push('subtitulo = ?'); values.push(subtitulo); }
        if (resumo !== undefined) { fields.push('resumo = ?'); values.push(resumo); }
        if (isbn !== undefined) { fields.push('isbn = ?'); values.push(isbn); }
        if (ano !== undefined) { fields.push('ano = ?'); values.push(ano); }
        if (edicao !== undefined) { fields.push('edicao = ?'); values.push(edicao); }
        if (idioma !== undefined) { fields.push('idioma = ?'); values.push(idioma); }
        if (paginas !== undefined) { fields.push('paginas = ?'); values.push(paginas); }
        if (editora !== undefined) { fields.push('editora = ?'); values.push(editora); }
        if (stock !== undefined) { fields.push('stock = ?'); values.push(stock); }

        if (ficheiro_url !== undefined) { fields.push('ficheiro_url = ?'); values.push(ficheiro_url); }

        // Atualizar imagens
        if (imagens !== undefined) {
            fields.push('imagens = ?');
            values.push(imagens ? JSON.stringify(imagens) : null);
        }

        if (fields.length === 0) return;

        values.push(id);
        const query = `UPDATE books SET ${fields.join(', ')} WHERE id = ?`;
        await pool.execute(query, values);
    }

    // 🔹 Remover autores
    static async removeAuthors(bookId) {
        await pool.execute('DELETE FROM book_author WHERE book_id = ?', [bookId]);
    }

    // 🔹 Remover categorias
    static async removeCategories(bookId) {
        await pool.execute('DELETE FROM book_category WHERE book_id = ?', [bookId]);
    }

    // 🔹 Atualizar status de disponibilidade
    static async updateAvailability(id, status) {
        await pool.execute('UPDATE books SET disponibilidade_status = ? WHERE id = ?', [status, id]);
    }
}

module.exports = Book;
