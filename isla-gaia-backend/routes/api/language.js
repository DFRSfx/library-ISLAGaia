const express = require('express');
const jwt = require('jsonwebtoken');
const { setLanguageCookie, SUPPORTED_LANGUAGES } = require('../../middleware/languageMiddleware');
const pool = require('../../config/database');

const router = express.Router();

/**
 * @route POST /api/language
 * @desc Sets the user's preferred language via HTTP cookie
 * @access Public
 *
 * @middleware setLanguageCookie - Validates language and sets cookie
 *
 * @param {Object} req.body - Request payload
 * @param {string} req.body.language - Language code (pt, en, es, fr)
 *
 * @returns {Object} 200 - Language cookie set successfully
 * @returns {boolean} return.success - true
 * @returns {string} return.message - Success message
 * @returns {string} return.language - The language that was set
 *
 * @returns {Object} 400 - Invalid language code
 * @returns {boolean} return.success - false
 * @returns {string} return.message - Error message
 *
 * @sideEffects
 * - Sets 'language' HTTP cookie with selected language
 * - Cookie expires in 1 year
 * - Cookie is accessible by server-side code only (httpOnly: false for client access)
 * - Cookie used by translation service and email service
 *
 * @security
 * - Language code must be one of: pt, en, es, fr
 * - Invalid codes are rejected by middleware
 * - Cookie is scoped to entire domain
 *
 * @remarks
 * This endpoint allows users to change their preferred interface language.
 * The language preference is stored in a cookie and used for:
 * - Translating API responses (via translation service)
 * - Sending emails in user's language
 * - Returning localized content
 *
 * The cookie persists across sessions and is sent with every request.
 * Frontend should call this endpoint when user changes language in settings.
 *
 * @example
 * POST /api/language
 * Body: {
 *   "language": "en"
 * }
 * Response: {
 *   "success": true,
 *   "message": "Idioma definido com sucesso",
 *   "language": "en"
 * }
 * Set-Cookie: language=en; Max-Age=31536000; Path=/
 */
router.post('/', async (req, res, next) => {
    // If user is authenticated, persist language to DB so background jobs (cron) can use it
    const { language } = req.body;
    if (language && SUPPORTED_LANGUAGES.includes(language)) {
        try {
            const token = req.cookies?.authToken;
            if (token) {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                if (decoded?.userId) {
                    await pool.execute('UPDATE users SET language = ? WHERE id = ?', [language, decoded.userId]);
                }
            }
        } catch (_err) {
            // Non-fatal — unauthenticated or invalid token, cookie will still be set
        }
    }
    next();
}, setLanguageCookie);

module.exports = router;
