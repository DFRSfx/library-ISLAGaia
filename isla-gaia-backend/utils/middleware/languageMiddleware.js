/**
 * Language Middleware Module
 * 
 * Provides internationalization support by detecting and managing user language preferences
 * Supports multiple languages with fallback to default language
 * Language preference is stored in cookies for persistence
 */

/**
 * List of supported language codes
 * @constant {string[]}
 */
const SUPPORTED_LANGUAGES = ['pt', 'en', 'fr', 'es'];

/**
 * Default language when no preference is set
 * @constant {string}
 */
const DEFAULT_LANGUAGE = 'pt';

/**
 * Middleware to extract and validate user language preference
 * Checks cookies first, then Accept-Language header, with fallback to default
 * Attaches the validated language to req.userLanguage for use in controllers
 * @param {Object} req - Express request object
 * @param {Object} req.cookies - Request cookies
 * @param {string} [req.cookies.userLanguage] - User's language preference from cookie
 * @param {Object} req.headers - Request headers
 * @param {string} [req.headers.accept-language] - Browser's language preference
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void}
 */
const languageMiddleware = (req, res, next) => {
  // Try to get language from cookie
  let language = req.cookies?.userLanguage;

  // Fallback to Accept-Language header if cookie not present
  if (!language && req.headers['accept-language']) {
    const headerLang = req.headers['accept-language'].split(',')[0].split('-')[0];
    language = headerLang;
  }

  // Validate and set language
  if (!language || !SUPPORTED_LANGUAGES.includes(language)) {
    language = DEFAULT_LANGUAGE;
  }

  // Attach validated language to request object
  req.userLanguage = language;

  next();
};

/**
 * Controller function to set user language preference via cookie
 * Validates the requested language and stores it in a cookie with 1-year expiration
 * Cookie is accessible to client-side JavaScript and uses HTTPS in production
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body
 * @param {string} req.body.language - Desired language code (must be in SUPPORTED_LANGUAGES)
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with success status and language confirmation
 * @returns {400} If language is invalid or not supported
 * @returns {200} If language preference is successfully updated
 */
const setLanguageCookie = (req, res) => {
  const { language } = req.body;

  // Validate language
  if (!language || !SUPPORTED_LANGUAGES.includes(language)) {
    return res.status(400).json({
      error: 'Invalid language',
      supportedLanguages: SUPPORTED_LANGUAGES
    });
  }

  // Set cookie with language preference
  // Cookie expires in 1 year
  res.cookie('userLanguage', language, {
    maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year in milliseconds
    httpOnly: false, // Allow client-side access
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'lax',
    path: '/'
  });

  return res.status(200).json({
    success: true,
    language,
    message: 'Language preference updated'
  });
};

module.exports = {
  languageMiddleware,
  setLanguageCookie,
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE
};
