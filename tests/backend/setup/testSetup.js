// Test Setup Configuration
const mysql = require('mysql2/promise');

// Test Database Configuration
const testDbConfig = {
  host: process.env.TEST_DB_HOST || 'localhost',
  user: process.env.TEST_DB_USER || 'root',
  password: process.env.TEST_DB_PASSWORD || '',
  database: process.env.TEST_DB_NAME || 'isla_gaia_test',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create test database pool
let testPool;

const setupTestDatabase = async () => {
  try {
    // Create connection without database first
    const connection = await mysql.createConnection({
      host: testDbConfig.host,
      user: testDbConfig.user,
      password: testDbConfig.password
    });

    // Create test database if it doesn't exist
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${testDbConfig.database}`);
    await connection.end();

    // Create pool for test database
    testPool = mysql.createPool(testDbConfig);

    return testPool;
  } catch (error) {
    console.error('Error setting up test database:', error);
    throw error;
  }
};

const teardownTestDatabase = async () => {
  if (testPool) {
    await testPool.end();
  }
};

const clearTestData = async () => {
  if (!testPool) {
    throw new Error('Test database not initialized');
  }

  // Disable foreign key checks
  await testPool.query('SET FOREIGN_KEY_CHECKS = 0');

  // Clear all tables
  const tables = [
    'audit_log',
    'password_reset_attempts',
    'password_reset_tokens',
    'course_requirements',
    'favorites',
    'fine',
    'reservation',
    'loan',
    'copy',
    'book_category',
    'book_author',
    'category',
    'authors',
    'books',
    'users'
  ];

  for (const table of tables) {
    try {
      await testPool.query(`TRUNCATE TABLE ${table}`);
    } catch (error) {
      // Table might not exist, continue
      console.warn(`Could not truncate table ${table}:`, error.message);
    }
  }

  // Re-enable foreign key checks
  await testPool.query('SET FOREIGN_KEY_CHECKS = 1');
};

// Test Data Factories
const factories = {
  user: (overrides = {}) => ({
    nome: 'Test User',
    email: 'test@example.com',
    password_hash: '$2b$10$X7kZK5s5g5s5g5s5g5s5g5s5g5s5g5s5g5s5g5s5g5s5g5', // hashed 'password123'
    role: 'student',
    numero_interno: 'T12345',
    estado: 'active',
    ...overrides
  }),

  book: (overrides = {}) => ({
    codigo: 'BK001',
    tipo: 'book',
    titulo: 'Test Book',
    subtitulo: 'A Test Book',
    resumo: 'This is a test book',
    isbn: '978-1234567890',
    ano: 2024,
    idioma: 'Portuguese',
    editora: 'Test Publisher',
    stock: 5,
    disponibilidade_status: 'available',
    ...overrides
  }),

  author: (overrides = {}) => ({
    nome: 'Test Author',
    biografia: 'Test author biography',
    ...overrides
  }),

  category: (overrides = {}) => ({
    nome: 'Test Category',
    descricao: 'Test category description',
    ...overrides
  }),

  loan: (overrides = {}) => ({
    user_id: null, // Must be provided
    copy_id: null, // Must be provided
    data_inicio: new Date(),
    data_fim_prevista: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
    estado: 'active',
    ...overrides
  }),

  reservation: (overrides = {}) => ({
    user_id: null, // Must be provided
    book_id: null, // Must be provided
    data_reserva: new Date(),
    estado: 'active',
    ...overrides
  }),

  courseRequirement: (overrides = {}) => ({
    professor_id: null, // Must be provided
    book_id: null, // Must be provided
    course_name: 'Test Course',
    course_code: 'CS101',
    semester: '2024/2025 - 1st Semester',
    priority: 'medium',
    status: 'pending',
    ...overrides
  })
};

// Insert test data
const insertTestUser = async (userData = {}) => {
  const user = factories.user(userData);
  const [result] = await testPool.query(
    'INSERT INTO users (nome, email, password_hash, role, numero_interno, estado) VALUES (?, ?, ?, ?, ?, ?)',
    [user.nome, user.email, user.password_hash, user.role, user.numero_interno, user.estado]
  );
  return { ...user, id: result.insertId };
};

const insertTestBook = async (bookData = {}) => {
  const book = factories.book(bookData);
  const [result] = await testPool.query(
    'INSERT INTO books (codigo, tipo, titulo, subtitulo, resumo, isbn, ano, idioma, editora, stock, disponibilidade_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [book.codigo, book.tipo, book.titulo, book.subtitulo, book.resumo, book.isbn, book.ano, book.idioma, book.editora, book.stock, book.disponibilidade_status]
  );
  return { ...book, id: result.insertId };
};

const insertTestAuthor = async (authorData = {}) => {
  const author = factories.author(authorData);
  const [result] = await testPool.query(
    'INSERT INTO authors (nome, biografia) VALUES (?, ?)',
    [author.nome, author.biografia]
  );
  return { ...author, id: result.insertId };
};

const insertTestCategory = async (categoryData = {}) => {
  const category = factories.category(categoryData);
  const [result] = await testPool.query(
    'INSERT INTO category (nome, descricao) VALUES (?, ?)',
    [category.nome, category.descricao]
  );
  return { ...category, id: result.insertId };
};

// Mock JWT tokens for testing
const generateTestToken = (userId, role = 'student') => {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { userId, role },
    process.env.JWT_SECRET || 'test-secret-key',
    { expiresIn: '1h' }
  );
};

module.exports = {
  testDbConfig,
  setupTestDatabase,
  teardownTestDatabase,
  clearTestData,
  testPool: () => testPool,
  factories,
  insertTestUser,
  insertTestBook,
  insertTestAuthor,
  insertTestCategory,
  generateTestToken
};
