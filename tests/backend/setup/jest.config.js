module.exports = {
  testEnvironment: 'node',
  coverageDirectory: '../coverage',
  collectCoverageFrom: [
    '../../isla-gaia-backend/**/*.js',
    '!../../isla-gaia-backend/node_modules/**',
    '!../../isla-gaia-backend/coverage/**',
    '!../../isla-gaia-backend/uploads/**'
  ],
  testMatch: [
    '**/tests/backend/**/*.test.js'
  ],
  setupFilesAfterEnv: ['./jest.setup.js'],
  testTimeout: 30000,
  verbose: true
};
