const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { testPool, insertTestUser, generateTestToken } = require('../setup/testSetup');

// Mock express app for auth routes
const express = require('express');
const app = express();
app.use(express.json());

describe('Authentication Tests (AUTH)', () => {
  let testUser;
  let authToken;

  beforeEach(async () => {
    // Create test user
    testUser = await insertTestUser({
      email: 'auth.test@example.com',
      password_hash: await bcrypt.hash('Password123!', 10),
      role: 'student',
      estado: 'active'
    });
    authToken = generateTestToken(testUser.id, testUser.role);
  });

  describe('AUTH-001: Login com credenciais válidas', () => {
    test('should login successfully with valid credentials', async () => {
      const loginData = {
        email: 'auth.test@example.com',
        password: 'Password123!'
      };

      // Simulate login logic
      const pool = testPool();
      const [users] = await pool.query(
        'SELECT * FROM users WHERE email = ? AND estado = "active"',
        [loginData.email]
      );

      expect(users).toHaveLength(1);
      const user = users[0];

      const passwordValid = await bcrypt.compare(loginData.password, user.password_hash);
      expect(passwordValid).toBe(true);

      // Generate tokens
      const accessToken = jwt.sign(
        { userId: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      );

      expect(accessToken).toBeDefined();
      expect(refreshToken).toBeDefined();
    });
  });

  describe('AUTH-002: Login com credenciais inválidas', () => {
    test('should reject login with invalid password', async () => {
      const loginData = {
        email: 'auth.test@example.com',
        password: 'WrongPassword!'
      };

      const pool = testPool();
      const [users] = await pool.query(
        'SELECT * FROM users WHERE email = ? AND estado = "active"',
        [loginData.email]
      );

      const user = users[0];
      const passwordValid = await bcrypt.compare(loginData.password, user.password_hash);

      expect(passwordValid).toBe(false);
    });

    test('should reject login with non-existent email', async () => {
      const loginData = {
        email: 'nonexistent@example.com',
        password: 'Password123!'
      };

      const pool = testPool();
      const [users] = await pool.query(
        'SELECT * FROM users WHERE email = ? AND estado = "active"',
        [loginData.email]
      );

      expect(users).toHaveLength(0);
    });
  });

  describe('AUTH-003: Login com conta suspensa', () => {
    test('should reject login for suspended account', async () => {
      // Create suspended user
      const suspendedUser = await insertTestUser({
        email: 'suspended@example.com',
        password_hash: await bcrypt.hash('Password123!', 10),
        estado: 'suspended'
      });

      const pool = testPool();
      const [users] = await pool.query(
        'SELECT * FROM users WHERE email = ? AND estado = "active"',
        [suspendedUser.email]
      );

      expect(users).toHaveLength(0);
    });
  });

  describe('AUTH-004: Geração e validação de tokens JWT', () => {
    test('should generate valid JWT tokens', () => {
      const payload = { userId: testUser.id, role: testUser.role };
      const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    test('should validate JWT tokens correctly', () => {
      const token = generateTestToken(testUser.id, testUser.role);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      expect(decoded.userId).toBe(testUser.id);
      expect(decoded.role).toBe(testUser.role);
    });

    test('should reject invalid JWT tokens', () => {
      const invalidToken = 'invalid.token.here';

      expect(() => {
        jwt.verify(invalidToken, process.env.JWT_SECRET);
      }).toThrow();
    });
  });

  describe('AUTH-005: Refresh token funcional', () => {
    test('should generate refresh token', () => {
      const refreshToken = jwt.sign(
        { userId: testUser.id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      );

      expect(refreshToken).toBeDefined();

      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      expect(decoded.userId).toBe(testUser.id);
    });

    test('should create new access token from refresh token', () => {
      const refreshToken = jwt.sign(
        { userId: testUser.id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      );

      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

      const newAccessToken = jwt.sign(
        { userId: decoded.userId, role: testUser.role },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      expect(newAccessToken).toBeDefined();
    });
  });

  describe('AUTH-006: Expiração de tokens', () => {
    test('should detect expired token', (done) => {
      const expiredToken = jwt.sign(
        { userId: testUser.id, role: testUser.role },
        process.env.JWT_SECRET,
        { expiresIn: '1ms' }
      );

      setTimeout(() => {
        expect(() => {
          jwt.verify(expiredToken, process.env.JWT_SECRET);
        }).toThrow('jwt expired');
        done();
      }, 10);
    });
  });

  describe('AUTH-008: Recuperação de senha - Envio de email', () => {
    test('should create password reset token', async () => {
      const pool = testPool();
      const token = jwt.sign(
        { userId: testUser.id, email: testUser.email },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
      );

      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await pool.query(
        'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
        [testUser.id, token, expiresAt]
      );

      const [tokens] = await pool.query(
        'SELECT * FROM password_reset_tokens WHERE user_id = ? AND used = FALSE',
        [testUser.id]
      );

      expect(tokens).toHaveLength(1);
      expect(tokens[0].token).toBe(token);
    });
  });

  describe('AUTH-009: Recuperação de senha - Token expirado', () => {
    test('should reject expired reset token', async () => {
      const pool = testPool();
      const expiredToken = jwt.sign(
        { userId: testUser.id, email: testUser.email },
        process.env.JWT_SECRET,
        { expiresIn: '1ms' }
      );

      const expiresAt = new Date(Date.now() - 1000); // Already expired

      await pool.query(
        'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
        [testUser.id, expiredToken, expiresAt]
      );

      const [tokens] = await pool.query(
        'SELECT * FROM password_reset_tokens WHERE token = ? AND expires_at > NOW() AND used = FALSE',
        [expiredToken]
      );

      expect(tokens).toHaveLength(0);
    });
  });

  describe('AUTH-010: Recuperação de senha - Rate limiting', () => {
    test('should track reset attempts', async () => {
      const pool = testPool();
      const ip = '192.168.1.1';

      // Record attempts
      for (let i = 0; i < 3; i++) {
        await pool.query(
          'INSERT INTO password_reset_attempts (ip_address, attempted_at) VALUES (?, NOW())',
          [ip]
        );
      }

      // Check attempts in last hour
      const [attempts] = await pool.query(
        'SELECT COUNT(*) as count FROM password_reset_attempts WHERE ip_address = ? AND attempted_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)',
        [ip]
      );

      expect(attempts[0].count).toBe(3);
    });

    test('should allow attempts after rate limit expires', async () => {
      const pool = testPool();
      const ip = '192.168.1.2';

      // Record old attempts (more than 1 hour ago)
      await pool.query(
        'INSERT INTO password_reset_attempts (ip_address, attempted_at) VALUES (?, DATE_SUB(NOW(), INTERVAL 2 HOUR))',
        [ip]
      );

      const [attempts] = await pool.query(
        'SELECT COUNT(*) as count FROM password_reset_attempts WHERE ip_address = ? AND attempted_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)',
        [ip]
      );

      expect(attempts[0].count).toBe(0);
    });
  });
});
