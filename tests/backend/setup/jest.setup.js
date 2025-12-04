const { setupTestDatabase, teardownTestDatabase, clearTestData } = require('./testSetup');

// Setup before all tests
beforeAll(async () => {
  await setupTestDatabase();
});

// Cleanup after all tests
afterAll(async () => {
  await teardownTestDatabase();
});

// Clear data before each test
beforeEach(async () => {
  await clearTestData();
});

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key';
