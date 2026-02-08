const pool = require('../config/database');

/**
 * Book model for managing library resources (books, articles, multimedia)
 * Handles CRUD operations for books, including authors, categories, and images
 */
class Book {
    /**
     * Converts full-size image URLs to thumbnail URLs for efficient search results
     * Replaces .webp with -thumb.webp in image URLs (200×288px)
     * @param {Array<string>} imageUrls - Array of full-size image URLs
     * @returns {Array<string>} Array of thumbnail image URLs
     * @static
     */
    static toThumbnailUrls(imageUrls) {
        if (!Array.isArray(imageUrls)) return [];
        return imageUrls.map(url => {
            if (typeof url === 'string' && url.endsWith('.webp')) {
                return url.replace('.webp', '-thumb.webp');
            }
            return url;
        });
    }

    /**
     * Converts full-size image URLs to detail page URLs for better zooming
     * Replaces .webp with -detail.webp in image URLs (800×1152px)
     * @param {Array<string>} imageUrls - Array of full-size image URLs
     * @returns {Array<string>} Array of detail image URLs
     * @static
     */
    static toDetailUrls(imageUrls) {
        if (!Array.isArray(imageUrls)) return [];
        return imageUrls.map(url => {
            if (typeof url === 'string' && url.endsWith('.webp')) {
                return url.replace('.webp', '-detail.webp');
            }
            return url;
        });
    }

    /**
     * Parses image data from database and formats for API response
     * Handles JSON arrays of image URLs (post-migration format)
     * Also handles legacy base64 format (pre-migration)
     * @param {string|Array|null} imagemData - Image data from database
     * @returns {Array<string>} Array of image URLs ready for API response
     * @static
     */
    static parseAndFormatImages(imagemData) {
        if (!imagemData) {
            return [];
        }

        try {
            let images = [];

            // Already an array
            if (Array.isArray(imagemData)) {
                images = imagemData.filter(img => img && typeof img === 'string');
            }
            // Parse JSON string
            else if (typeof imagemData === 'string') {
                const parsed = JSON.parse(imagemData);
                if (Array.isArray(parsed)) {
                    images = parsed.filter(img => img && typeof img === 'string');
                }
            }

            // Ensure absolute URLs so frontend can fetch from correct server
            // Use BACKEND_URL if configured, otherwise use relative URLs for reverse proxy
            const backendUrl = process.env.BACKEND_URL;

            return images.map(img => {
                // Already an absolute URL
                if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('//')) {
                    return img;
                }
                // Relative path - prepend BACKEND_URL if available
                if (img.startsWith('/uploads')) {
                    if (backendUrl) {
                        return `${backendUrl}${img}`;
                    }
                    // Fallback to relative URL for reverse proxy
                    return img;
                }
                return img;
            });
        } catch (error) {
            console.error('Failed to parse images:', error.message);
            return [];
        }
    }

    /**
     * Finds a book by its unique ID
     * Includes all related data: authors, categories, and images
     * @param {number} id - The unique identifier of the book
     * @returns {Promise<Object|null>} Book object with all related data if found, null otherwise
     * @property {number} id - Book's unique identifier
     * @property {string} codigo - Book code/reference
     * @property {string} tipo - Resource type (livro, artigo, multimedia)
     * @property {string} titulo - Book title
     * @property {string|null} subtitulo - Book subtitle
     * @property {string|null} resumo - Book summary/description
     * @property {string|null} isbn - ISBN number
     * @property {number|null} ano - Publication year
     * @property {string|null} edicao - Edition information
     * @property {string|null} idioma - Language
     * @property {number|null} paginas - Number of pages
     * @property {string|null} editora - Publisher
     * @property {number} stock - Number of copies available
     * @property {string|null} ficheiro_url - URL to digital file
     * @property {string} disponibilidade_status - Availability status
     * @property {Array} imagens - Array of image URLs
     * @property {string} autores - Comma-separated list of author names
     * @property {string} autor_ids - Comma-separated list of author IDs
     * @property {string} categorias - Comma-separated list of category names
     * @property {string} categoria_ids - Comma-separated list of category IDs
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT b.id, b.codigo, b.tipo, b.titulo, b.subtitulo, b.resumo, b.isbn, b.ano,
             b.edicao, b.idioma, b.paginas, b.editora, b.stock,
             b.ficheiro_url, b.disponibilidade_status, b.is_novidade,
             b.created_at, b.updated_at, b.imagens,
             b.condicao, b.notas_condicao,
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

        // Parse, format, and convert to detail-size images for better zooming
        book.imagens = Book.toDetailUrls(Book.parseAndFormatImages(book.imagens));

        return book;
    }

    /**
     * Creates a new book in the database
     * Sets initial availability status to 'disponivel'
     * @param {Object} bookData - The book data to create
     * @param {string} [bookData.codigo] - Book code/reference
     * @param {string} bookData.tipo - Resource type (livro, artigo, multimedia)
     * @param {string} bookData.titulo - Book title
     * @param {string} [bookData.subtitulo] - Book subtitle
     * @param {string} [bookData.resumo] - Book summary/description
     * @param {string} [bookData.isbn] - ISBN number
     * @param {number} [bookData.ano] - Publication year
     * @param {string} [bookData.edicao] - Edition information
     * @param {string} [bookData.idioma] - Language
     * @param {number} [bookData.paginas] - Number of pages
     * @param {string} [bookData.editora] - Publisher
     * @param {string} [bookData.ficheiro_url] - URL to digital file
     * @param {Array} [bookData.imagens] - Array of image URLs
     * @param {number} [bookData.stock=0] - Number of copies available
     * @returns {Promise<number>} The ID of the newly created book
     */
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
            stock,
            condicao,
            notas_condicao,
            is_novidade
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
            stock ?? 0,
            condicao ?? 'bom',
            notas_condicao ?? null,
            is_novidade ? 1 : 0
        ];

        const [result] = await pool.execute(
            `INSERT INTO books
             (codigo, tipo, titulo, subtitulo, resumo, isbn, ano, edicao, idioma, paginas, editora, ficheiro_url, imagens, stock, disponibilidade_status, condicao, notas_condicao, is_novidade)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'disponivel', ?, ?, ?)`,
            values
        );

        return result.insertId;
    }

    /**
     * Searches for books with optional filters and pagination (optimized - excludes large image data)
     * Supports filtering by search term, type, language, year, availability, and category
     * Results include authors and categories, ordered by creation date (newest first)
     * PERFORMANCE: Images are excluded from search results. Use findById() for full details.
     * @param {Object} [filters={}] - Search and filter criteria
     * @param {string} [filters.search] - Search term to match against title, summary, or author name
     * @param {string} [filters.tipo] - Filter by resource type (livro, artigo, multimedia)
     * @param {string} [filters.idioma] - Filter by language
     * @param {number} [filters.ano] - Filter by specific publication year
     * @param {number} [filters.ano_min] - Filter by minimum publication year (for range)
     * @param {number} [filters.ano_max] - Filter by maximum publication year (for range)
     * @param {string} [filters.disponibilidade_status] - Filter by availability status
     * @param {number} [filters.area] - Filter by category ID (alternative to category_id)
     * @param {number} [filters.category_id] - Filter by category ID
     * @param {number} [limit=20] - Maximum number of results to return
     * @param {number} [offset=0] - Number of results to skip (for pagination)
     * @returns {Promise<Array<Object>>} Array of book objects matching the filters (without images)
     */
    static async search(filters = {}, limit = 20, offset = 0) {
        let query = `SELECT b.id, b.codigo, b.tipo, b.titulo, b.subtitulo, b.resumo, b.isbn, b.ano,
                     b.edicao, b.idioma, b.paginas, b.editora, b.stock,
                     b.ficheiro_url, b.disponibilidade_status, b.is_novidade,
                     b.created_at, b.updated_at, b.condicao, b.notas_condicao, b.imagens,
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
        if (filters.is_novidade !== undefined) { query += ' AND b.is_novidade = ?'; params.push(filters.is_novidade ? 1 : 0); }

        query += ' GROUP BY b.id ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [rows] = await pool.execute(query, params);

        // Parse, format, and convert to thumbnails for search results (reduces bandwidth ~85%)
        return rows.map(b => ({
            ...b,
            imagens: Book.toThumbnailUrls(Book.parseAndFormatImages(b.imagens))
        }));
    }

    /**
     * Gets the total count of books matching the search filters
     * Used for pagination to calculate total pages
     * @param {Object} filters - Search filters (same as search method)
     * @returns {Promise<number>} Total count of matching books
     * @static
     */
    static async searchCount(filters = {}) {
        let query = `SELECT COUNT(DISTINCT b.id) as count
                     FROM books b
                     LEFT JOIN book_author ba ON b.id = ba.book_id
                     LEFT JOIN authors a ON ba.author_id = a.id
                     LEFT JOIN book_category bc ON b.id = bc.book_id
                     LEFT JOIN category c ON bc.category_id = c.id
                     WHERE 1=1`;
        const params = [];

        // Apply same filters as search
        if (filters.search) {
            query += ' AND (b.titulo LIKE ? OR b.resumo LIKE ? OR a.nome LIKE ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        if (filters.tipo) { query += ' AND b.tipo = ?'; params.push(filters.tipo); }
        if (filters.idioma) { query += ' AND b.idioma = ?'; params.push(filters.idioma); }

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
        if (filters.is_novidade !== undefined) { query += ' AND b.is_novidade = ?'; params.push(filters.is_novidade ? 1 : 0); }

        const [rows] = await pool.execute(query, params);
        return rows[0]?.count || 0;
    }

    /**
     * Associates an author with a book
     * Creates a many-to-many relationship in the book_author junction table
     * @param {number} bookId - The ID of the book
     * @param {number} authorId - The ID of the author to add
     * @returns {Promise<void>}
     */
    static async addAuthor(bookId, authorId) {
        await pool.execute('INSERT INTO book_author (book_id, author_id) VALUES (?, ?)', [bookId, authorId]);
    }

    /**
     * Associates a category with a book
     * Creates a many-to-many relationship in the book_category junction table
     * @param {number} bookId - The ID of the book
     * @param {number} categoryId - The ID of the category to add
     * @returns {Promise<void>}
     */
    static async addCategory(bookId, categoryId) {
        await pool.execute('INSERT INTO book_category (book_id, category_id) VALUES (?, ?)', [bookId, categoryId]);
    }

    /**
     * Updates an existing book's information
     * Only updates fields that are provided in bookData
     * Images are automatically serialized to JSON
     * @param {number} id - The ID of the book to update
     * @param {Object} bookData - The updated book data (partial updates allowed)
     * @param {string} [bookData.codigo] - Book code/reference
     * @param {string} [bookData.tipo] - Resource type
     * @param {string} [bookData.titulo] - Book title
     * @param {string} [bookData.subtitulo] - Book subtitle
     * @param {string} [bookData.resumo] - Book summary/description
     * @param {string} [bookData.isbn] - ISBN number
     * @param {number} [bookData.ano] - Publication year
     * @param {string} [bookData.edicao] - Edition information
     * @param {string} [bookData.idioma] - Language
     * @param {number} [bookData.paginas] - Number of pages
     * @param {string} [bookData.editora] - Publisher
     * @param {string} [bookData.ficheiro_url] - URL to digital file
     * @param {Array} [bookData.imagens] - Array of image URLs
     * @param {number} [bookData.stock] - Number of copies available
     * @returns {Promise<void>}
     */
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
            stock,
            condicao,
            notas_condicao,
            is_novidade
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

        // Atualizar condição física
        if (condicao !== undefined) { fields.push('condicao = ?'); values.push(condicao); }
        if (notas_condicao !== undefined) { fields.push('notas_condicao = ?'); values.push(notas_condicao); }

        // Atualizar flag de novidade
        if (is_novidade !== undefined) { fields.push('is_novidade = ?'); values.push(is_novidade ? 1 : 0); }

        if (fields.length === 0) return;

        values.push(id);
        const query = `UPDATE books SET ${fields.join(', ')} WHERE id = ?`;
        await pool.execute(query, values);
    }

    /**
     * Removes all author associations for a book
     * Deletes all records from the book_author junction table for the specified book
     * @param {number} bookId - The ID of the book
     * @returns {Promise<void>}
     */
    static async removeAuthors(bookId) {
        await pool.execute('DELETE FROM book_author WHERE book_id = ?', [bookId]);
    }

    /**
     * Removes all category associations for a book
     * Deletes all records from the book_category junction table for the specified book
     * @param {number} bookId - The ID of the book
     * @returns {Promise<void>}
     */
    static async removeCategories(bookId) {
        await pool.execute('DELETE FROM book_category WHERE book_id = ?', [bookId]);
    }

    /**
     * Updates the availability status of a book
     * Common statuses: 'disponivel', 'emprestado', 'indisponivel'
     * @param {number} id - The ID of the book
     * @param {string} status - The new availability status
     * @returns {Promise<void>}
     */
    static async updateAvailability(id, status) {
        await pool.execute('UPDATE books SET disponibilidade_status = ? WHERE id = ?', [status, id]);
    }
}

module.exports = Book;
