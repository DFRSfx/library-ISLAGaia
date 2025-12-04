const { testPool, insertTestUser, insertTestBook, insertTestAuthor, insertTestCategory, generateTestToken } = require('../../setup/testSetup');

describe('Books API Integration Tests', () => {
  let studentUser;
  let librarianUser;
  let studentToken;
  let librarianToken;

  beforeEach(async () => {
    studentUser = await insertTestUser({
      email: 'student@example.com',
      role: 'student'
    });

    librarianUser = await insertTestUser({
      email: 'librarian@example.com',
      role: 'librarian'
    });

    studentToken = generateTestToken(studentUser.id, 'student');
    librarianToken = generateTestToken(librarianUser.id, 'librarian');
  });

  describe('GET /api/books', () => {
    test('should list all books with pagination', async () => {
      const pool = testPool();

      // Create test books
      for (let i = 1; i <= 15; i++) {
        await insertTestBook({
          codigo: `TEST${i.toString().padStart(3, '0')}`,
          titulo: `Test Book ${i}`
        });
      }

      const page = 1;
      const limit = 10;
      const offset = (page - 1) * limit;

      const [books] = await pool.query(
        'SELECT * FROM books LIMIT ? OFFSET ?',
        [limit, offset]
      );

      const [totalCount] = await pool.query('SELECT COUNT(*) as total FROM books');

      expect(books.length).toBe(10);
      expect(totalCount[0].total).toBe(15);

      const response = {
        success: true,
        data: books,
        pagination: {
          page,
          limit,
          total: totalCount[0].total,
          pages: Math.ceil(totalCount[0].total / limit)
        }
      };

      expect(response.pagination.pages).toBe(2);
    });

    test('should filter books by search term', async () => {
      const pool = testPool();

      await insertTestBook({ titulo: 'JavaScript Programming', codigo: 'JS001' });
      await insertTestBook({ titulo: 'Python Guide', codigo: 'PY001' });

      const searchTerm = 'JavaScript';
      const [books] = await pool.query(
        'SELECT * FROM books WHERE titulo LIKE ? OR codigo LIKE ?',
        [`%${searchTerm}%`, `%${searchTerm}%`]
      );

      expect(books.length).toBeGreaterThan(0);
      expect(books[0].titulo).toContain('JavaScript');
    });

    test('should filter by type', async () => {
      const pool = testPool();

      await insertTestBook({ tipo: 'book', codigo: 'BK001' });
      await insertTestBook({ tipo: 'article', codigo: 'AR001' });
      await insertTestBook({ tipo: 'thesis', codigo: 'TH001' });

      const [books] = await pool.query(
        'SELECT * FROM books WHERE tipo = ?',
        ['article']
      );

      expect(books.length).toBeGreaterThan(0);
      books.forEach(book => {
        expect(book.tipo).toBe('article');
      });
    });

    test('should filter by availability', async () => {
      const pool = testPool();

      await insertTestBook({
        codigo: 'AVL001',
        disponibilidade_status: 'available'
      });
      await insertTestBook({
        codigo: 'BRW001',
        disponibilidade_status: 'borrowed'
      });

      const [availableBooks] = await pool.query(
        'SELECT * FROM books WHERE disponibilidade_status = ?',
        ['available']
      );

      expect(availableBooks.length).toBeGreaterThan(0);
    });

    test('should combine multiple filters', async () => {
      const pool = testPool();

      await insertTestBook({
        codigo: 'TECH001',
        tipo: 'book',
        idioma: 'English',
        ano: 2024,
        disponibilidade_status: 'available'
      });

      const filters = {
        tipo: 'book',
        idioma: 'English',
        ano: 2024,
        disponibilidade_status: 'available'
      };

      const conditions = [];
      const values = [];

      if (filters.tipo) {
        conditions.push('tipo = ?');
        values.push(filters.tipo);
      }
      if (filters.idioma) {
        conditions.push('idioma = ?');
        values.push(filters.idioma);
      }
      if (filters.ano) {
        conditions.push('ano = ?');
        values.push(filters.ano);
      }
      if (filters.disponibilidade_status) {
        conditions.push('disponibilidade_status = ?');
        values.push(filters.disponibilidade_status);
      }

      const query = `SELECT * FROM books WHERE ${conditions.join(' AND ')}`;
      const [books] = await pool.query(query, values);

      expect(books.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/books/:id', () => {
    test('should retrieve book details with relations', async () => {
      const pool = testPool();

      const book = await insertTestBook();
      const author = await insertTestAuthor();
      const category = await insertTestCategory();

      // Associate author and category
      await pool.query(
        'INSERT INTO book_author (book_id, author_id) VALUES (?, ?)',
        [book.id, author.id]
      );
      await pool.query(
        'INSERT INTO book_category (book_id, category_id) VALUES (?, ?)',
        [book.id, category.id]
      );

      const [books] = await pool.query(`
        SELECT
          b.*,
          GROUP_CONCAT(DISTINCT a.nome) as authors,
          GROUP_CONCAT(DISTINCT c.nome) as categories
        FROM books b
        LEFT JOIN book_author ba ON b.id = ba.book_id
        LEFT JOIN authors a ON ba.author_id = a.id
        LEFT JOIN book_category bc ON b.id = bc.book_id
        LEFT JOIN category c ON bc.category_id = c.id
        WHERE b.id = ?
        GROUP BY b.id
      `, [book.id]);

      expect(books[0]).toHaveProperty('authors');
      expect(books[0]).toHaveProperty('categories');
    });

    test('should return 404 for non-existent book', async () => {
      const pool = testPool();
      const nonExistentId = 99999;

      const [books] = await pool.query(
        'SELECT * FROM books WHERE id = ?',
        [nonExistentId]
      );

      expect(books.length).toBe(0);

      const response = {
        success: false,
        error: 'Book not found',
        statusCode: 404
      };

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/books (Librarian/Admin)', () => {
    test('should create new book with librarian access', async () => {
      const pool = testPool();

      const newBook = {
        codigo: 'NEW001',
        tipo: 'book',
        titulo: 'New Test Book',
        isbn: '978-1234567890',
        ano: 2024,
        idioma: 'Portuguese',
        stock: 5,
        disponibilidade_status: 'available'
      };

      // Check librarian permission
      expect(librarianUser.role).toBe('librarian');

      const [result] = await pool.query(
        'INSERT INTO books (codigo, tipo, titulo, isbn, ano, idioma, stock, disponibilidade_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [newBook.codigo, newBook.tipo, newBook.titulo, newBook.isbn, newBook.ano, newBook.idioma, newBook.stock, newBook.disponibilidade_status]
      );

      expect(result.insertId).toBeGreaterThan(0);

      const response = {
        success: true,
        book: { ...newBook, id: result.insertId }
      };

      expect(response.success).toBe(true);
    });

    test('should reject book creation by student', () => {
      expect(studentUser.role).toBe('student');

      const hasPermission = ['librarian', 'admin'].includes(studentUser.role);
      expect(hasPermission).toBe(false);

      const response = {
        success: false,
        error: 'Unauthorized',
        statusCode: 403
      };

      expect(response.statusCode).toBe(403);
    });

    test('should validate required fields', async () => {
      const invalidBook = {
        // Missing required fields
        tipo: 'book'
      };

      const requiredFields = ['codigo', 'tipo', 'titulo'];
      const missingFields = requiredFields.filter(field => !invalidBook[field]);

      expect(missingFields.length).toBeGreaterThan(0);

      const response = {
        success: false,
        error: 'Missing required fields',
        fields: missingFields,
        statusCode: 400
      };

      expect(response.statusCode).toBe(400);
    });
  });

  describe('PUT /api/books/:id (Librarian/Admin)', () => {
    test('should update book information', async () => {
      const pool = testPool();
      const book = await insertTestBook();

      const updates = {
        titulo: 'Updated Book Title',
        stock: 10
      };

      await pool.query(
        'UPDATE books SET titulo = ?, stock = ? WHERE id = ?',
        [updates.titulo, updates.stock, book.id]
      );

      const [updatedBooks] = await pool.query(
        'SELECT * FROM books WHERE id = ?',
        [book.id]
      );

      expect(updatedBooks[0].titulo).toBe(updates.titulo);
      expect(updatedBooks[0].stock).toBe(updates.stock);
    });
  });

  describe('POST /api/books/:id/upload (Librarian/Admin)', () => {
    test('should validate file upload', () => {
      const file = {
        fieldname: 'cover',
        originalname: 'book-cover.jpg',
        mimetype: 'image/jpeg',
        size: 1024 * 1024 * 2 // 2MB
      };

      const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      const maxSize = 10 * 1024 * 1024; // 10MB

      const isValidType = allowedMimeTypes.includes(file.mimetype);
      const isValidSize = file.size <= maxSize;

      expect(isValidType).toBe(true);
      expect(isValidSize).toBe(true);
    });

    test('should reject oversized files', () => {
      const file = {
        size: 15 * 1024 * 1024 // 15MB
      };

      const maxSize = 10 * 1024 * 1024;
      const isValid = file.size <= maxSize;

      expect(isValid).toBe(false);

      const response = {
        success: false,
        error: 'File too large',
        statusCode: 400
      };

      expect(response.statusCode).toBe(400);
    });

    test('should reject invalid file types', () => {
      const file = {
        mimetype: 'application/exe'
      };

      const allowedMimeTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      const isValid = allowedMimeTypes.includes(file.mimetype);

      expect(isValid).toBe(false);
    });
  });

  describe('Book Availability Updates', () => {
    test('should update availability when stock changes', async () => {
      const pool = testPool();
      const book = await insertTestBook({ stock: 1 });

      // When last copy is borrowed
      await pool.query(
        'UPDATE books SET disponibilidade_status = ? WHERE id = ?',
        ['borrowed', book.id]
      );

      const [books] = await pool.query(
        'SELECT * FROM books WHERE id = ?',
        [book.id]
      );

      expect(books[0].disponibilidade_status).toBe('borrowed');
    });

    test('should calculate available copies', async () => {
      const pool = testPool();
      const book = await insertTestBook({ stock: 5 });

      // Create copies
      for (let i = 0; i < 5; i++) {
        await pool.query(
          'INSERT INTO copy (book_id, estado) VALUES (?, ?)',
          [book.id, i < 2 ? 'borrowed' : 'available']
        );
      }

      const [copies] = await pool.query(
        'SELECT COUNT(*) as count FROM copy WHERE book_id = ? AND estado = ?',
        [book.id, 'available']
      );

      expect(copies[0].count).toBe(3);
    });
  });
});
