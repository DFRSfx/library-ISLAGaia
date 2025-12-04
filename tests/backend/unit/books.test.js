const { testPool, insertTestBook, insertTestAuthor, insertTestCategory } = require('../setup/testSetup');

describe('Books Management Tests (BOOKS)', () => {
  let testBook;
  let testAuthor;
  let testCategory;

  beforeEach(async () => {
    testBook = await insertTestBook({
      codigo: 'TEST001',
      titulo: 'Test Book Title',
      tipo: 'book',
      idioma: 'Portuguese',
      ano: 2024,
      disponibilidade_status: 'available'
    });

    testAuthor = await insertTestAuthor({
      nome: 'Test Author'
    });

    testCategory = await insertTestCategory({
      nome: 'Test Category'
    });
  });

  describe('BOOKS-001: Listar todos os livros', () => {
    test('should retrieve all books', async () => {
      const pool = testPool();
      const [books] = await pool.query('SELECT * FROM books');

      expect(books.length).toBeGreaterThan(0);
      expect(books[0]).toHaveProperty('id');
      expect(books[0]).toHaveProperty('titulo');
    });
  });

  describe('BOOKS-002: Pesquisar livros por título', () => {
    test('should find books by title search', async () => {
      const pool = testPool();
      const searchTerm = 'Test Book';

      const [books] = await pool.query(
        'SELECT * FROM books WHERE titulo LIKE ?',
        [`%${searchTerm}%`]
      );

      expect(books.length).toBeGreaterThan(0);
      expect(books[0].titulo).toContain('Test Book');
    });

    test('should return empty array for non-matching search', async () => {
      const pool = testPool();
      const searchTerm = 'NonExistentBook12345';

      const [books] = await pool.query(
        'SELECT * FROM books WHERE titulo LIKE ?',
        [`%${searchTerm}%`]
      );

      expect(books.length).toBe(0);
    });
  });

  describe('BOOKS-003: Filtrar por tipo', () => {
    test('should filter books by type', async () => {
      // Create different types
      await insertTestBook({ codigo: 'ART001', tipo: 'article', titulo: 'Article' });
      await insertTestBook({ codigo: 'THS001', tipo: 'thesis', titulo: 'Thesis' });

      const pool = testPool();
      const [books] = await pool.query(
        'SELECT * FROM books WHERE tipo = ?',
        ['article']
      );

      expect(books.length).toBeGreaterThan(0);
      books.forEach(book => {
        expect(book.tipo).toBe('article');
      });
    });
  });

  describe('BOOKS-004: Filtrar por idioma', () => {
    test('should filter books by language', async () => {
      await insertTestBook({ codigo: 'EN001', idioma: 'English', titulo: 'English Book' });

      const pool = testPool();
      const [books] = await pool.query(
        'SELECT * FROM books WHERE idioma = ?',
        ['English']
      );

      expect(books.length).toBeGreaterThan(0);
      books.forEach(book => {
        expect(book.idioma).toBe('English');
      });
    });
  });

  describe('BOOKS-005: Filtrar por ano', () => {
    test('should filter books by year', async () => {
      await insertTestBook({ codigo: '2023BK', ano: 2023, titulo: '2023 Book' });
      await insertTestBook({ codigo: '2022BK', ano: 2022, titulo: '2022 Book' });

      const pool = testPool();
      const [books] = await pool.query(
        'SELECT * FROM books WHERE ano = ?',
        [2023]
      );

      expect(books.length).toBeGreaterThan(0);
      books.forEach(book => {
        expect(book.ano).toBe(2023);
      });
    });

    test('should filter books by year range', async () => {
      await insertTestBook({ codigo: '2020BK', ano: 2020, titulo: '2020 Book' });
      await insertTestBook({ codigo: '2021BK', ano: 2021, titulo: '2021 Book' });
      await insertTestBook({ codigo: '2022BK2', ano: 2022, titulo: '2022 Book 2' });

      const pool = testPool();
      const [books] = await pool.query(
        'SELECT * FROM books WHERE ano BETWEEN ? AND ?',
        [2020, 2022]
      );

      expect(books.length).toBe(3);
    });
  });

  describe('BOOKS-006: Filtrar por disponibilidade', () => {
    test('should filter by availability status', async () => {
      await insertTestBook({
        codigo: 'AVL001',
        disponibilidade_status: 'available',
        titulo: 'Available Book'
      });
      await insertTestBook({
        codigo: 'BRW001',
        disponibilidade_status: 'borrowed',
        titulo: 'Borrowed Book'
      });

      const pool = testPool();
      const [availableBooks] = await pool.query(
        'SELECT * FROM books WHERE disponibilidade_status = ?',
        ['available']
      );

      expect(availableBooks.length).toBeGreaterThan(0);
      availableBooks.forEach(book => {
        expect(book.disponibilidade_status).toBe('available');
      });
    });
  });

  describe('BOOKS-007: Filtrar por categoria', () => {
    test('should filter books by category', async () => {
      const pool = testPool();

      // Associate book with category
      await pool.query(
        'INSERT INTO book_category (book_id, category_id) VALUES (?, ?)',
        [testBook.id, testCategory.id]
      );

      const [books] = await pool.query(`
        SELECT b.* FROM books b
        INNER JOIN book_category bc ON b.id = bc.book_id
        WHERE bc.category_id = ?
      `, [testCategory.id]);

      expect(books.length).toBeGreaterThan(0);
    });
  });

  describe('BOOKS-008: Paginação funcional', () => {
    test('should paginate results', async () => {
      // Create multiple books
      for (let i = 1; i <= 15; i++) {
        await insertTestBook({
          codigo: `PG${i.toString().padStart(3, '0')}`,
          titulo: `Pagination Test Book ${i}`
        });
      }

      const pool = testPool();
      const page = 1;
      const limit = 10;
      const offset = (page - 1) * limit;

      const [books] = await pool.query(
        'SELECT * FROM books LIMIT ? OFFSET ?',
        [limit, offset]
      );

      expect(books.length).toBe(10);
    });
  });

  describe('BOOKS-009: Ver detalhes de livro', () => {
    test('should retrieve book details with all relations', async () => {
      const pool = testPool();

      // Associate author and category
      await pool.query(
        'INSERT INTO book_author (book_id, author_id) VALUES (?, ?)',
        [testBook.id, testAuthor.id]
      );
      await pool.query(
        'INSERT INTO book_category (book_id, category_id) VALUES (?, ?)',
        [testBook.id, testCategory.id]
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
      `, [testBook.id]);

      expect(books.length).toBe(1);
      expect(books[0].authors).toContain('Test Author');
      expect(books[0].categories).toContain('Test Category');
    });
  });

  describe('BOOKS-010: Criar novo livro', () => {
    test('should create new book with valid data', async () => {
      const pool = testPool();
      const newBook = {
        codigo: 'NEW001',
        tipo: 'book',
        titulo: 'New Test Book',
        isbn: '978-1234567890',
        ano: 2024,
        idioma: 'Portuguese',
        stock: 3,
        disponibilidade_status: 'available'
      };

      const [result] = await pool.query(
        'INSERT INTO books (codigo, tipo, titulo, isbn, ano, idioma, stock, disponibilidade_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [newBook.codigo, newBook.tipo, newBook.titulo, newBook.isbn, newBook.ano, newBook.idioma, newBook.stock, newBook.disponibilidade_status]
      );

      expect(result.insertId).toBeGreaterThan(0);

      const [books] = await pool.query('SELECT * FROM books WHERE id = ?', [result.insertId]);
      expect(books[0].titulo).toBe(newBook.titulo);
    });
  });

  describe('BOOKS-011: Editar livro existente', () => {
    test('should update book information', async () => {
      const pool = testPool();
      const updatedTitle = 'Updated Test Book Title';

      await pool.query(
        'UPDATE books SET titulo = ? WHERE id = ?',
        [updatedTitle, testBook.id]
      );

      const [books] = await pool.query('SELECT * FROM books WHERE id = ?', [testBook.id]);
      expect(books[0].titulo).toBe(updatedTitle);
    });
  });

  describe('BOOKS-014: Validação de campos obrigatórios', () => {
    test('should require mandatory fields', async () => {
      const pool = testPool();

      // Try to insert without required fields
      await expect(async () => {
        await pool.query(
          'INSERT INTO books (tipo, titulo) VALUES (?, ?)',
          [null, null] // Missing required fields
        );
      }).rejects.toThrow();
    });
  });

  describe('BOOKS-015: Múltiplas imagens por livro', () => {
    test('should store multiple images as JSON array', async () => {
      const pool = testPool();
      const images = JSON.stringify(['image1.jpg', 'image2.jpg', 'image3.jpg']);

      await pool.query(
        'UPDATE books SET imagens = ? WHERE id = ?',
        [images, testBook.id]
      );

      const [books] = await pool.query('SELECT * FROM books WHERE id = ?', [testBook.id]);
      const parsedImages = JSON.parse(books[0].imagens);

      expect(Array.isArray(parsedImages)).toBe(true);
      expect(parsedImages.length).toBe(3);
    });
  });
});
