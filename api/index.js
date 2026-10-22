/**
 * Vercel Serverless Function Entry Point
 *
 * Bridges incoming requests to the unified Express application (isla-gaia-backend).
 * All API routes (/api/*) and static file proxying (/uploads/*) are handled here.
 */

const app = require('../isla-gaia-backend/app');

module.exports = app;
