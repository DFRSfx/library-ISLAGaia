const express = require('express');
const { setLanguageCookie } = require('../middleware/languageMiddleware');

const router = express.Router();

/**
 * POST /api/language
 * Set user's preferred language via cookie
 */
router.post('/', setLanguageCookie);

module.exports = router;
