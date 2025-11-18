/**
 * Language Middleware
 *
 * Extracts and validates the user's preferred language from cookies
 * Attaches the language to req.userLanguage for use in controllers
 */

const SUPPORTED_LANGUAGES = ['pt', 'en', 'fr', 'es'];
const DEFAULT_LANGUAGE = 'pt';

/**
 * Middleware to extract and validate user language from cookies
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
 * Controller to update user language preference via cookie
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
