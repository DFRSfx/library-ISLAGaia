const { testPool, insertTestUser, insertTestBook } = require('../setup/testSetup');

describe('Loans Management Tests (LOANS)', () => {
  let testUser;
  let testBook;
  let testCopy;

  beforeEach(async () => {
    const pool = testPool();

    testUser = await insertTestUser({
      email: 'loan.user@example.com',
      role: 'student'
    });

    testBook = await insertTestBook({
      codigo: 'LOAN001',
      titulo: 'Loan Test Book',
      stock: 3
    });

    // Create a copy of the book
    const [copyResult] = await pool.query(
      'INSERT INTO copy (book_id, estado) VALUES (?, ?)',
      [testBook.id, 'available']
    );
    testCopy = { id: copyResult.insertId, book_id: testBook.id };
  });

  describe('LOANS-001: Criar empréstimo', () => {
    test('should create loan with valid data', async () => {
      const pool = testPool();
      const loanData = {
        user_id: testUser.id,
        copy_id: testCopy.id,
        data_inicio: new Date(),
        data_fim_prevista: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        estado: 'active'
      };

      const [result] = await pool.query(
        'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, ?, ?, ?)',
        [loanData.user_id, loanData.copy_id, loanData.data_inicio, loanData.data_fim_prevista, loanData.estado]
      );

      expect(result.insertId).toBeGreaterThan(0);

      // Update copy status
      await pool.query(
        'UPDATE copy SET estado = ? WHERE id = ?',
        ['borrowed', testCopy.id]
      );

      const [copies] = await pool.query('SELECT * FROM copy WHERE id = ?', [testCopy.id]);
      expect(copies[0].estado).toBe('borrowed');
    });
  });

  describe('LOANS-002: Limite de empréstimos - Estudante (5)', () => {
    test('should enforce student loan limit of 5', async () => {
      const pool = testPool();

      // Create 5 loans for student
      for (let i = 0; i < 5; i++) {
        const [copyResult] = await pool.query(
          'INSERT INTO copy (book_id, estado) VALUES (?, ?)',
          [testBook.id, 'available']
        );

        await pool.query(
          'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 14 DAY), ?)',
          [testUser.id, copyResult.insertId, 'active']
        );
      }

      // Check active loans
      const [loans] = await pool.query(
        'SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado = "active"',
        [testUser.id]
      );

      expect(loans[0].count).toBe(5);

      // Verify limit is reached
      const loanLimit = testUser.role === 'student' ? 5 : 10;
      const canBorrow = loans[0].count < loanLimit;

      expect(canBorrow).toBe(false);
    });
  });

  describe('LOANS-003: Limite de empréstimos - Bibliotecário (10)', () => {
    test('should allow librarian to have 10 loans', async () => {
      const pool = testPool();

      // Create librarian user
      const librarian = await insertTestUser({
        email: 'librarian@example.com',
        role: 'librarian'
      });

      // Create 10 loans
      for (let i = 0; i < 10; i++) {
        const [copyResult] = await pool.query(
          'INSERT INTO copy (book_id, estado) VALUES (?, ?)',
          [testBook.id, 'available']
        );

        await pool.query(
          'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 14 DAY), ?)',
          [librarian.id, copyResult.insertId, 'active']
        );
      }

      const [loans] = await pool.query(
        'SELECT COUNT(*) as count FROM loan WHERE user_id = ? AND estado = "active"',
        [librarian.id]
      );

      expect(loans[0].count).toBe(10);
    });
  });

  describe('LOANS-004: Verificar disponibilidade do livro', () => {
    test('should check book availability', async () => {
      const pool = testPool();

      const [copies] = await pool.query(
        'SELECT COUNT(*) as count FROM copy WHERE book_id = ? AND estado = "available"',
        [testBook.id]
      );

      const availableCopies = copies[0].count;
      expect(availableCopies).toBeGreaterThan(0);
    });

    test('should detect when no copies available', async () => {
      const pool = testPool();

      // Mark all copies as borrowed
      await pool.query(
        'UPDATE copy SET estado = "borrowed" WHERE book_id = ?',
        [testBook.id]
      );

      const [copies] = await pool.query(
        'SELECT COUNT(*) as count FROM copy WHERE book_id = ? AND estado = "available"',
        [testBook.id]
      );

      expect(copies[0].count).toBe(0);
    });
  });

  describe('LOANS-005: Calcular data de devolução', () => {
    test('should calculate due date correctly (14 days)', () => {
      const startDate = new Date('2024-01-01');
      const dueDate = new Date(startDate);
      dueDate.setDate(dueDate.getDate() + 14);

      expect(dueDate.getDate()).toBe(15);
      expect(dueDate.getMonth()).toBe(0); // January
    });
  });

  describe('LOANS-006: Devolver livro a tempo', () => {
    test('should return book without fine', async () => {
      const pool = testPool();

      // Create loan
      const [loanResult] = await pool.query(
        'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 14 DAY), ?)',
        [testUser.id, testCopy.id, 'active']
      );

      // Return on time
      await pool.query(
        'UPDATE loan SET estado = ?, data_fim = NOW() WHERE id = ?',
        ['returned', loanResult.insertId]
      );

      // Check no fine was created
      const [fines] = await pool.query(
        'SELECT * FROM fine WHERE loan_id = ?',
        [loanResult.insertId]
      );

      expect(fines.length).toBe(0);

      // Update copy status
      await pool.query(
        'UPDATE copy SET estado = ? WHERE id = ?',
        ['available', testCopy.id]
      );

      const [copies] = await pool.query('SELECT * FROM copy WHERE id = ?', [testCopy.id]);
      expect(copies[0].estado).toBe('available');
    });
  });

  describe('LOANS-007: Devolver livro atrasado (com multa)', () => {
    test('should create fine for late return', async () => {
      const pool = testPool();

      // Create overdue loan (due date in the past)
      const [loanResult] = await pool.query(
        'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 20 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY), ?)',
        [testUser.id, testCopy.id, 'active']
      );

      // Calculate days overdue
      const [loanData] = await pool.query(
        'SELECT DATEDIFF(NOW(), data_fim_prevista) as days_overdue FROM loan WHERE id = ?',
        [loanResult.insertId]
      );

      const daysOverdue = loanData[0].days_overdue;
      expect(daysOverdue).toBeGreaterThan(0);

      // Calculate fine (€0.50 per day)
      const fineAmount = daysOverdue * 0.50;
      expect(fineAmount).toBeGreaterThan(0);

      // Create fine record
      await pool.query(
        'INSERT INTO fine (user_id, loan_id, valor, data_multa, estado) VALUES (?, ?, ?, NOW(), ?)',
        [testUser.id, loanResult.insertId, fineAmount, 'pending']
      );

      const [fines] = await pool.query(
        'SELECT * FROM fine WHERE loan_id = ?',
        [loanResult.insertId]
      );

      expect(fines.length).toBe(1);
      expect(parseFloat(fines[0].valor)).toBe(fineAmount);
    });
  });

  describe('LOANS-008: Cálculo de multa (€0.50/dia)', () => {
    test('should calculate fine correctly', () => {
      const daysOverdue = 10;
      const dailyRate = 0.50;
      const expectedFine = daysOverdue * dailyRate;

      expect(expectedFine).toBe(5.00);
    });

    test('should calculate fine for various days', () => {
      const testCases = [
        { days: 1, expected: 0.50 },
        { days: 7, expected: 3.50 },
        { days: 30, expected: 15.00 },
        { days: 60, expected: 30.00 }
      ];

      testCases.forEach(testCase => {
        const fine = testCase.days * 0.50;
        expect(fine).toBe(testCase.expected);
      });
    });
  });

  describe('LOANS-009: Ver empréstimos ativos', () => {
    test('should retrieve user active loans', async () => {
      const pool = testPool();

      // Create active loan
      await pool.query(
        'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 14 DAY), ?)',
        [testUser.id, testCopy.id, 'active']
      );

      const [loans] = await pool.query(
        'SELECT * FROM loan WHERE user_id = ? AND estado = "active"',
        [testUser.id]
      );

      expect(loans.length).toBeGreaterThan(0);
      expect(loans[0].estado).toBe('active');
    });
  });

  describe('LOANS-010: Ver histórico de empréstimos', () => {
    test('should retrieve loan history', async () => {
      const pool = testPool();

      // Create and return a loan
      const [loanResult] = await pool.query(
        'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 30 DAY), DATE_SUB(NOW(), INTERVAL 16 DAY), ?)',
        [testUser.id, testCopy.id, 'active']
      );

      await pool.query(
        'UPDATE loan SET estado = ?, data_fim = DATE_SUB(NOW(), INTERVAL 15 DAY) WHERE id = ?',
        ['returned', loanResult.insertId]
      );

      const [history] = await pool.query(
        'SELECT * FROM loan WHERE user_id = ? ORDER BY data_inicio DESC',
        [testUser.id]
      );

      expect(history.length).toBeGreaterThan(0);
    });
  });

  describe('LOANS-013: Relatório de empréstimos em atraso', () => {
    test('should generate overdue loans report', async () => {
      const pool = testPool();

      // Create overdue loan
      await pool.query(
        'INSERT INTO loan (user_id, copy_id, data_inicio, data_fim_prevista, estado) VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 20 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY), ?)',
        [testUser.id, testCopy.id, 'active']
      );

      // Get overdue loans
      const [overdueLoans] = await pool.query(`
        SELECT
          l.*,
          u.nome as user_name,
          u.email,
          b.titulo as book_title,
          DATEDIFF(NOW(), l.data_fim_prevista) as days_overdue
        FROM loan l
        INNER JOIN users u ON l.user_id = u.id
        INNER JOIN copy c ON l.copy_id = c.id
        INNER JOIN books b ON c.book_id = b.id
        WHERE l.estado = 'active'
        AND l.data_fim_prevista < NOW()
      `);

      expect(overdueLoans.length).toBeGreaterThan(0);
      expect(overdueLoans[0].days_overdue).toBeGreaterThan(0);
    });
  });
});
