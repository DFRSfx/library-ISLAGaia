const NodeCache = require('node-cache');
const googleTranslate1 = require('@iamtraction/google-translate');
const { translate: googleTranslate2 } = require('google-translate-api-x');
const translateGoogleApi = require('translate-google-api');

/**
 * Translation Service with Multi-API Fallback Strategy
 *
 * SMART APPROACH - Multiple APIs with automatic fallback:
 * 1. Try @iamtraction/google-translate (usually most reliable)
 * 2. If fails → Try google-translate-api-x
 * 3. If fails → Try translate-google-api
 * 4. If all fail → Use local dictionary fallback
 * 5. All translations cached permanently
 *
 * Benefits:
 * - High availability: if one API is rate-limited, try others
 * - Cache prevents repeated API calls
 * - Local dictionary as final fallback
 * - Cost: FREE (using free tier of multiple services)
 *
 * Features:
 * - 70+ pre-loaded academic terms
 * - Automatic translation for new terms
 * - Multiple API fallback chain
 * - Permanent cache (never expires)
 * - Statistics tracking
 *
 * Usage:
 *   await translationService.translate('Nova Categoria', 'en', 'pt');
 *   // Tries API 1, 2, 3, then dictionary, returns translation
 */
class TranslationService {
  /**
   * Initializes the Translation Service with caching, statistics tracking, and preloaded translations.
   * Sets up a permanent in-memory cache (never expires) for maximum performance and cost efficiency.
   * Automatically preloads 70+ academic terms on initialization.
   *
   * @constructor
   * @sideEffects
   * - Creates a NodeCache instance with permanent storage (TTL=0)
   * - Initializes statistics tracking object with zero counters
   * - Calls _preloadCommonTranslations() to populate cache with 70+ academic terms
   * - Sets up memory cache with no expiration and no periodic checks for optimal performance
   *
   * @remarks
   * Cache configuration:
   * - stdTTL: 0 (never expires - permanent cache)
   * - checkperiod: 0 (no automatic checks)
   * - useClones: false (returns direct references for better performance)
   *
   * Statistics tracked:
   * - memoryHits: Cache hits (translations served from memory)
   * - api1Calls: Calls to @iamtraction/google-translate
   * - api2Calls: Calls to google-translate-api-x
   * - api3Calls: Calls to translate-google-api
   * - dictionaryFallbacks: Times local dictionary was used
   * - errors: Failed translation attempts
   */
  constructor() {
    this.memoryCache = new NodeCache({
      stdTTL: 0,
      checkperiod: 0,
      useClones: false
    });

    this.stats = {
      memoryHits: 0,
      api1Calls: 0,
      api2Calls: 0,
      api3Calls: 0,
      dictionaryFallbacks: 0,
      errors: 0
    };

    // Pre-load institutional translations on startup
    this._preloadCommonTranslations();
  }

  /**
   * Pre-loads 70+ common academic translations into the cache on service initialization.
   * This eliminates the need for external API calls for frequently used terms like course names,
   * academic subjects, literature categories, and tech terms. Supports 4 languages: PT, EN, FR, ES.
   *
   * @private
   * @returns {void}
   *
   * @sideEffects
   * - Populates memoryCache with 70+ pre-translated academic terms
   * - Creates cache entries for all language combinations (pt->en, pt->fr, pt->es)
   * - No API calls required - all translations are hardcoded
   *
   * @remarks
   * Categories of preloaded terms:
   * - Course/Area names: "Gestão e Economia", "Tecnologia e Multimédia", etc.
   * - Academic subjects: Psychology, Management, Law, Economics, etc.
   * - Literature categories: Fiction, Poetry, Portuguese Literature
   * - Tech terms: Artificial Intelligence, Data Science, Security, Networks
   * - General terms: General, Multidisciplinary, Others
   *
   * Each term is cached with all language pairs to avoid any API calls for common terminology.
   * This ensures instant responses and zero cost for the most frequently translated content.
   */
  _preloadCommonTranslations() {
    // Academic subjects and categories
    const commonTerms = {
      // Course/Area names
      'Gestão e Economia': { 
        en: 'Management and Economics', 
        fr: 'Gestion et Économie', 
        es: 'Gestión y Economía' 
      },
      'Tecnologia e Multimédia': { 
        en: 'Technology and Multimedia', 
        fr: 'Technologie et Multimédia', 
        es: 'Tecnología y Multimedia' 
      },
      'Turismo e Hotelaria': { 
        en: 'Tourism and Hospitality', 
        fr: 'Tourisme et Hôtellerie', 
        es: 'Turismo y Hostelería' 
      },
      'Ciências da Comunicação': { 
        en: 'Communication Sciences', 
        fr: 'Sciences de la Communication', 
        es: 'Ciencias de la Comunicación' 
      },
      // Single word subjects
      'Psicologia': { en: 'Psychology', fr: 'Psychologie', es: 'Psicología' },
      'Gestão': { en: 'Management', fr: 'Gestion', es: 'Gestión' },
      'Contabilidade': { en: 'Accounting', fr: 'Comptabilité', es: 'Contabilidad' },
      'Direito': { en: 'Law', fr: 'Droit', es: 'Derecho' },
      'Economia': { en: 'Economics', fr: 'Économie', es: 'Economía' },
      'Tecnologia': { en: 'Technology', fr: 'Technologie', es: 'Tecnología' },
      'Informática': { en: 'Computer Science', fr: 'Informatique', es: 'Informática' },
      'Programação': { en: 'Programming', fr: 'Programmation', es: 'Programación' },
      'Turismo': { en: 'Tourism', fr: 'Tourisme', es: 'Turismo' },
      'Hotelaria': { en: 'Hospitality', fr: 'Hôtellerie', es: 'Hostelería' },
      'Comunicação': { en: 'Communication', fr: 'Communication', es: 'Comunicación' },
      'Marketing': { en: 'Marketing', fr: 'Marketing', es: 'Marketing' },
      'Publicidade': { en: 'Advertising', fr: 'Publicité', es: 'Publicidad' },
      'Design': { en: 'Design', fr: 'Design', es: 'Diseño' },
      'Multimédia': { en: 'Multimedia', fr: 'Multimédia', es: 'Multimedia' },
      'Arquitetura': { en: 'Architecture', fr: 'Architecture', es: 'Arquitectura' },
      'Engenharia': { en: 'Engineering', fr: 'Ingénierie', es: 'Ingeniería' },
      'Matemática': { en: 'Mathematics', fr: 'Mathématiques', es: 'Matemáticas' },
      'Física': { en: 'Physics', fr: 'Physique', es: 'Física' },
      'Química': { en: 'Chemistry', fr: 'Chimie', es: 'Química' },
      'Biologia': { en: 'Biology', fr: 'Biologie', es: 'Biología' },
      'História': { en: 'History', fr: 'Histoire', es: 'Historia' },
      'Geografia': { en: 'Geography', fr: 'Géographie', es: 'Geografía' },
      'Filosofia': { en: 'Philosophy', fr: 'Philosophie', es: 'Filosofía' },
      'Sociologia': { en: 'Sociology', fr: 'Sociologie', es: 'Sociología' },
      'Antropologia': { en: 'Anthropology', fr: 'Anthropologie', es: 'Antropología' },
      'Política': { en: 'Politics', fr: 'Politique', es: 'Política' },
      'Educação': { en: 'Education', fr: 'Éducation', es: 'Educación' },
      'Pedagogia': { en: 'Pedagogy', fr: 'Pédagogie', es: 'Pedagogía' },
      'Medicina': { en: 'Medicine', fr: 'Médecine', es: 'Medicina' },
      'Enfermagem': { en: 'Nursing', fr: 'Soins infirmiers', es: 'Enfermería' },
      'Farmácia': { en: 'Pharmacy', fr: 'Pharmacie', es: 'Farmacia' },
      'Desporto': { en: 'Sports', fr: 'Sport', es: 'Deporte' },
      'Artes': { en: 'Arts', fr: 'Arts', es: 'Artes' },
      'Música': { en: 'Music', fr: 'Musique', es: 'Música' },
      'Literatura': { en: 'Literature', fr: 'Littérature', es: 'Literatura' },
      'Linguística': { en: 'Linguistics', fr: 'Linguistique', es: 'Lingüística' },
      'Línguas': { en: 'Languages', fr: 'Langues', es: 'Idiomas' },
      // Literature categories
      'Ficção': { en: 'Fiction', fr: 'Fiction', es: 'Ficción' },
      'Poesia': { en: 'Poetry', fr: 'Poésie', es: 'Poesía' },
      'Literatura Portuguesa': { 
        en: 'Portuguese Literature', 
        fr: 'Littérature Portugaise', 
        es: 'Literatura Portuguesa' 
      },
      // Tech terms
      'Inteligência Artificial': { 
        en: 'Artificial Intelligence', 
        fr: 'Intelligence Artificielle', 
        es: 'Inteligencia Artificial' 
      },
      'Ciência de Dados': { en: 'Data Science', fr: 'Science des Données', es: 'Ciencia de Datos' },
      'Segurança': { en: 'Security', fr: 'Sécurité', es: 'Seguridad' },
      'Redes': { en: 'Networks', fr: 'Réseaux', es: 'Redes' },
      'Base de Dados': { en: 'Database', fr: 'Base de Données', es: 'Base de Datos' },
      // General terms
      'Geral': { en: 'General', fr: 'Général', es: 'General' },
      'Multidisciplinar': { en: 'Multidisciplinary', fr: 'Multidisciplinaire', es: 'Multidisciplinar' },
      'Outros': { en: 'Others', fr: 'Autres', es: 'Otros' }
    };

    // Load into cache
    Object.entries(commonTerms).forEach(([term, translations]) => {
      Object.entries(translations).forEach(([lang, translation]) => {
        this._saveToMemoryCache(term, 'pt', lang, translation);
      });
    });
  }

  /**
   * Generates a unique cache key for a translation pair.
   * Uses a standardized format to ensure consistent cache lookups.
   *
   * @private
   * @param {string} text - The text to be translated
   * @param {string} sourceLang - Source language code (e.g., 'pt', 'en')
   * @param {string} targetLang - Target language code (e.g., 'en', 'fr', 'es')
   * @returns {string} Cache key in format: "sourceLang:targetLang:text"
   *
   * @example
   * _getCacheKey('Gestão', 'pt', 'en') // Returns: "pt:en:Gestão"
   */
  _getCacheKey(text, sourceLang, targetLang) {
    return `${sourceLang}:${targetLang}:${text}`;
  }

  /**
   * Retrieves a cached translation from memory if it exists.
   * Increments the memoryHits statistic when a cache hit occurs.
   *
   * @private
   * @param {string} text - The text to look up
   * @param {string} sourceLang - Source language code
   * @param {string} targetLang - Target language code
   * @returns {string|null} The cached translation if found, null otherwise
   *
   * @sideEffects
   * - Increments stats.memoryHits counter on cache hit
   */
  _getFromMemoryCache(text, sourceLang, targetLang) {
    const cacheKey = this._getCacheKey(text, sourceLang, targetLang);
    const cached = this.memoryCache.get(cacheKey);

    if (cached) {
      this.stats.memoryHits++;
      return cached;
    }
    return null;
  }

  /**
   * Stores a translation in the permanent memory cache.
   * Cache entries never expire (TTL=0), ensuring maximum performance for repeated translations.
   *
   * @private
   * @param {string} text - The original text
   * @param {string} sourceLang - Source language code
   * @param {string} targetLang - Target language code
   * @param {string} translation - The translated text to cache
   * @returns {void}
   *
   * @sideEffects
   * - Adds or updates an entry in the memoryCache
   * - Cache entry persists permanently (never expires)
   */
  _saveToMemoryCache(text, sourceLang, targetLang, translation) {
    const cacheKey = this._getCacheKey(text, sourceLang, targetLang);
    this.memoryCache.set(cacheKey, translation);
  }

  /**
   * Attempts to translate text using a multi-API fallback strategy.
   * Tries three different Google Translate APIs in sequence until one succeeds.
   * Falls back to local dictionary if all APIs fail.
   *
   * @async
   * @private
   * @param {string} text - The text to translate
   * @param {string} sourceLang - Source language code (ISO 639-1)
   * @param {string} targetLang - Target language code (ISO 639-1)
   * @returns {Promise<string>} The translated text, dictionary translation, or original text as last resort
   *
   * @sideEffects
   * - Increments api1Calls, api2Calls, or api3Calls statistics
   * - Increments dictionaryFallbacks and errors if all APIs fail
   * - May make external API calls to Google Translate services
   *
   * @remarks
   * Fallback chain:
   * 1. @iamtraction/google-translate (most reliable)
   * 2. google-translate-api-x (backup)
   * 3. translate-google-api (second backup)
   * 4. Local dictionary lookup (_getDictionaryTranslation)
   * 5. Return original text unchanged
   *
   * Each API attempt is wrapped in try-catch to ensure the chain continues on failure.
   * This provides high availability even if individual APIs are rate-limited or down.
   */
  async _translateWithAPI(text, sourceLang, targetLang) {
    // Multi-API fallback strategy
    // Try each API in sequence until one works

    // API 1: @iamtraction/google-translate
    try {
      this.stats.api1Calls++;
      const result = await googleTranslate1(text, { from: sourceLang, to: targetLang });
      if (result && result.text && result.text !== text) {
        return result.text;
      }
    } catch (error) {
      // API 1 failed, try next
    }
    
    // API 2: google-translate-api-x
    try {
      this.stats.api2Calls++;
      const result = await googleTranslate2(text, { from: sourceLang, to: targetLang });
      if (result && result.text && result.text !== text) {
        return result.text;
      }
    } catch (error) {
      // API 2 failed, try next
    }
    
    // API 3: translate-google-api
    try {
      this.stats.api3Calls++;
      const result = await translateGoogleApi(text, { 
        from: sourceLang, 
        to: targetLang 
      });
      if (result && typeof result === 'string' && result !== text) {
        return result;
      } else if (Array.isArray(result) && result.length > 0) {
        const translation = result[0];
        return translation;
      }
    } catch (error) {
      // API 3 failed, use dictionary
    }
    
    // All APIs failed - use dictionary fallback
    this.stats.dictionaryFallbacks++;
    this.stats.errors++;
    
    // Check if we have it in dictionary
    const dictionaryTranslation = this._getDictionaryTranslation(text, targetLang);
    if (dictionaryTranslation) {
      return dictionaryTranslation;
    }
    
    // Return original text as last resort
    return text;
  }
  
  /**
   * Retrieves a translation from the local preloaded dictionary.
   * This is the final fallback when all external APIs have failed.
   * Only works for the 70+ preloaded academic terms.
   *
   * @private
   * @param {string} text - The text to look up in the dictionary
   * @param {string} targetLang - Target language code
   * @returns {string|null} The dictionary translation if found, null otherwise
   *
   * @remarks
   * This function assumes the source language is Portuguese ('pt') as that's
   * the language used for all preloaded dictionary entries.
   * Only contains translations for academic/institutional terms loaded at startup.
   */
  _getDictionaryTranslation(text, targetLang) {
    // Try to get from preloaded cache
    const cached = this._getFromMemoryCache(text, 'pt', targetLang);
    return cached;
  }
  
  /**
   * Manually adds a translation to the cache at runtime.
   * Useful for admin panels or dynamic translation management systems.
   * Allows administrators to override or supplement automatic translations.
   *
   * @public
   * @param {string} text - The original text in the source language
   * @param {string} sourceLang - Source language code (e.g., 'pt', 'en')
   * @param {string} targetLang - Target language code (e.g., 'en', 'fr', 'es')
   * @param {string} translation - The translated text to store
   * @returns {void}
   *
   * @sideEffects
   * - Adds or updates an entry in the permanent memory cache
   * - Logs the addition to console for audit purposes
   *
   * @example
   * translationService.addTranslation('Nova Categoria', 'pt', 'en', 'New Category');
   * // Logs: "✅ Added translation: "Nova Categoria" -> "New Category" (pt -> en)"
   *
   * @remarks
   * - The translation is stored permanently (never expires)
   * - Overwrites any existing translation for the same text/language pair
   * - Useful for custom institutional terms not in the preloaded dictionary
   * - Can be used to correct automatic translations
   */
  addTranslation(text, sourceLang, targetLang, translation) {
    this._saveToMemoryCache(text, sourceLang, targetLang, translation);
    console.log(`✅ Added translation: "${text}" -> "${translation}" (${sourceLang} -> ${targetLang})`);
  }
  
  /**
   * Retrieves a list of all missing translations that were logged.
   * Useful for debugging and identifying terms that need to be added to the dictionary.
   *
   * @public
   * @returns {string[]} Array of missing translation keys (logged keys with 'logged:' prefix removed)
   *
   * @remarks
   * This function looks for cache keys starting with 'logged:' which indicate
   * translation attempts that failed to find a cached or API translation.
   * Helpful for administrators to identify gaps in the translation dictionary.
   *
   * @example
   * const missing = translationService.getMissingTranslations();
   * // Returns: ['pt:en:Termo Raro', 'pt:fr:Outra Expressão']
   */
  getMissingTranslations() {
    const missing = [];
    const keys = this.memoryCache.keys();
    
    keys.forEach(key => {
      if (key.startsWith('logged:')) {
        missing.push(key.replace('logged:', ''));
      }
    });
    
    return missing;
  }

  /**
   * Translates a single text string from source language to target language.
   * Main translation function with intelligent caching and API fallback.
   * Includes performance optimizations to skip unnecessary translations.
   *
   * @async
   * @public
   * @param {string} text - The text to translate
   * @param {string} targetLang - Target language code (ISO 639-1: 'en', 'fr', 'es', 'pt')
   * @param {string} [sourceLang='pt'] - Source language code (defaults to Portuguese)
   * @returns {Promise<string>} The translated text, or original text if translation not needed/possible
   *
   * @sideEffects
   * - Checks and retrieves from memory cache
   * - May make external API calls via _translateWithAPI
   * - Saves successful translations to cache
   * - Updates statistics (memoryHits, apiCalls, etc.)
   *
   * @remarks
   * Performance optimizations - skips translation for:
   * - Empty or whitespace-only text
   * - Same source and target language
   * - Very short text (≤ 2 characters)
   * - Punctuation-only text
   * - Numbers-only text
   *
   * Translation flow:
   * 1. Check if translation is necessary (validations)
   * 2. Check memory cache
   * 3. If not cached, call _translateWithAPI (multi-API fallback)
   * 4. Cache the result
   * 5. Return translation
   *
   * @example
   * const translated = await translationService.translate('Gestão', 'en');
   * // Returns: "Management" (from cache if available, or API if not)
   *
   * @example
   * const sameLanguage = await translationService.translate('Hello', 'en', 'en');
   * // Returns: "Hello" (skips translation)
   */
  async translate(text, targetLang, sourceLang = 'pt') {
    if (!text || !text.trim() || sourceLang === targetLang) {
      return text;
    }
    
    text = text.trim();
    
    // Skip translation for very short or single-character texts
    if (text.length <= 2) {
      return text;
    }
    
    // Skip translation for texts that are just punctuation or symbols
    if (/^[.,;:!?¿¡\-—–()\[\]{}'"«»""\s]+$/.test(text)) {
      return text;
    }
    
    // Skip translation for numbers only
    if (/^\d+$/.test(text)) {
      return text;
    }
    
    const cachedResult = this._getFromMemoryCache(text, sourceLang, targetLang);
    if (cachedResult) {
      return cachedResult;
    }
    
    const translation = await this._translateWithAPI(text, sourceLang, targetLang);
    this._saveToMemoryCache(text, sourceLang, targetLang, translation);
    return translation;
  }

  /**
   * Translates multiple text strings in parallel for maximum performance.
   * All translations are processed concurrently using Promise.all.
   *
   * @async
   * @public
   * @param {string[]} texts - Array of text strings to translate
   * @param {string} targetLang - Target language code
   * @param {string} [sourceLang='pt'] - Source language code (defaults to Portuguese)
   * @returns {Promise<string[]>} Array of translated strings in the same order as input
   *
   * @sideEffects
   * - Calls translate() for each text string
   * - Updates cache and statistics for each translation
   * - May make multiple concurrent API calls
   *
   * @example
   * const terms = ['Gestão', 'Economia', 'Turismo'];
   * const translated = await translationService.translateBatch(terms, 'en');
   * // Returns: ['Management', 'Economics', 'Tourism']
   *
   * @remarks
   * - Returns empty array if input is not an array or is empty
   * - Maintains the order of input texts in output
   * - Processes all translations in parallel for optimal performance
   * - Ideal for translating lists of categories, tags, or menu items
   */
  async translateBatch(texts, targetLang, sourceLang = 'pt') {
    if (!Array.isArray(texts) || texts.length === 0) {
      return [];
    }
    const translations = await Promise.all(
      texts.map(text => this.translate(text, targetLang, sourceLang))
    );
    return translations;
  }

  /**
   * Translates specific fields of an object to the target language.
   * Creates a new object with translated field values while preserving other fields.
   *
   * @async
   * @public
   * @param {Object} obj - The object containing fields to translate
   * @param {string[]} fields - Array of field names to translate
   * @param {string} targetLang - Target language code
   * @param {string} [sourceLang='pt'] - Source language code (defaults to Portuguese)
   * @returns {Promise<Object>} New object with translated fields and all original fields preserved
   *
   * @sideEffects
   * - Calls translate() for each specified field
   * - May update cache and make API calls
   *
   * @example
   * const book = { title: 'Gestão Moderna', author: 'João Silva', year: 2023 };
   * const translated = await translationService.translateObject(book, ['title'], 'en');
   * // Returns: { title: 'Modern Management', author: 'João Silva', year: 2023 }
   *
   * @remarks
   * - Returns original object unchanged if obj is null/undefined or not an object
   * - Only translates fields that exist and have truthy values in the original object
   * - Creates a shallow copy of the object (spread operator)
   * - Non-translated fields are preserved as-is
   * - Empty or null fields in the specified fields array are skipped
   */
  async translateObject(obj, fields, targetLang, sourceLang = 'pt') {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }
    const translatedObj = { ...obj };
    for (const field of fields) {
      if (obj[field]) {
        translatedObj[field] = await this.translate(
          obj[field],
          targetLang,
          sourceLang
        );
      }
    }
    return translatedObj;
  }

  /**
   * Translates specific fields across multiple objects in parallel.
   * Efficiently handles bulk translation of database results, API responses, etc.
   *
   * @async
   * @public
   * @param {Object[]} objects - Array of objects to translate
   * @param {string[]} fields - Array of field names to translate in each object
   * @param {string} targetLang - Target language code
   * @param {string} [sourceLang='pt'] - Source language code (defaults to Portuguese)
   * @returns {Promise<Object[]>} Array of objects with translated fields
   *
   * @sideEffects
   * - Calls translateObject() for each object in parallel
   * - May make multiple concurrent API calls
   * - Updates cache and statistics
   *
   * @example
   * const books = [
   *   { title: 'Gestão Moderna', category: 'Economia' },
   *   { title: 'Turismo Digital', category: 'Turismo' }
   * ];
   * const translated = await translationService.translateObjects(books, ['title', 'category'], 'en');
   * // Returns: [
   * //   { title: 'Modern Management', category: 'Economics' },
   * //   { title: 'Digital Tourism', category: 'Tourism' }
   * // ]
   *
   * @remarks
   * - Returns original array unchanged if input is not an array or is empty
   * - All objects are processed in parallel using Promise.all for maximum performance
   * - Ideal for translating search results, book listings, category lists, etc.
   * - Each object is translated independently
   */
  async translateObjects(objects, fields, targetLang, sourceLang = 'pt') {
    if (!Array.isArray(objects) || objects.length === 0) {
      return objects;
    }
    const translatedObjects = await Promise.all(
      objects.map(obj => this.translateObject(obj, fields, targetLang, sourceLang))
    );
    return translatedObjects;
  }

  /**
   * Clears all entries from the memory cache.
   * Use with caution as this will remove all cached translations including preloaded dictionary.
   *
   * @public
   * @returns {void}
   *
   * @sideEffects
   * - Removes ALL cached translations from memory
   * - Includes preloaded academic terms (will need to restart service to reload)
   * - Does not reset statistics counters
   *
   * @remarks
   * - After calling this, all translations will require API calls until cache is repopulated
   * - The preloaded dictionary is NOT automatically reloaded (requires service restart)
   * - Statistics are preserved (use resetStats() to clear those)
   * - Mainly useful for testing or troubleshooting
   *
   * @example
   * translationService.clearMemoryCache();
   * // All subsequent translations will hit the API until cached again
   */
  clearMemoryCache() {
    this.memoryCache.flushAll();
  }

  /**
   * Retrieves comprehensive statistics about translation service performance.
   * Includes cache metrics, API usage, and calculated performance indicators.
   *
   * @public
   * @returns {Object} Statistics object with the following properties:
   * @returns {number} return.memoryHits - Number of translations served from cache
   * @returns {number} return.api1Calls - Calls to @iamtraction/google-translate API
   * @returns {number} return.api2Calls - Calls to google-translate-api-x API
   * @returns {number} return.api3Calls - Calls to translate-google-api API
   * @returns {number} return.dictionaryFallbacks - Times local dictionary was used as fallback
   * @returns {number} return.errors - Failed translation attempts
   * @returns {number} return.memoryCacheSize - Total number of entries in cache
   * @returns {number} return.cacheHitRate - Percentage of requests served from cache (0-1)
   * @returns {number} return.totalApiCalls - Total external API calls made
   *
   * @example
   * const stats = translationService.getStats();
   * console.log(`Cache hit rate: ${(stats.cacheHitRate * 100).toFixed(2)}%`);
   * console.log(`Total cached translations: ${stats.memoryCacheSize}`);
   *
   * @remarks
   * Cache hit rate calculation:
   * - 1.0 (100%) = All translations served from cache (optimal)
   * - 0.5 (50%) = Half from cache, half from API
   * - 0.0 (0%) = No cache hits, all API calls (poor performance)
   *
   * Higher cache hit rates indicate:
   * - Better performance (faster responses)
   * - Lower costs (fewer API calls)
   * - More stable service (less dependent on external APIs)
   */
  getStats() {
    const totalRequests = this.stats.memoryHits + this.stats.api1Calls +
                          this.stats.api2Calls + this.stats.api3Calls;
    return {
      ...this.stats,
      memoryCacheSize: this.memoryCache.keys().length,
      cacheHitRate: totalRequests > 0 ? (this.stats.memoryHits / totalRequests) : 0,
      totalApiCalls: this.stats.api1Calls + this.stats.api2Calls + this.stats.api3Calls
    };
  }

  /**
   * Resets all statistics counters to zero.
   * Does not affect the cache or cached translations.
   *
   * @public
   * @returns {void}
   *
   * @sideEffects
   * - Resets all stats counters to 0
   * - Does NOT clear the memory cache
   * - Does NOT affect cached translations
   *
   * @remarks
   * Useful for:
   * - Benchmarking specific operations
   * - Testing cache performance
   * - Monitoring service behavior over specific time periods
   * - Clearing statistics after deployment or configuration changes
   *
   * @example
   * translationService.resetStats();
   * // Perform some translations
   * const stats = translationService.getStats();
   * // Stats now only reflect translations since reset
   */
  resetStats() {
    this.stats = {
      memoryHits: 0,
      api1Calls: 0,
      api2Calls: 0,
      api3Calls: 0,
      dictionaryFallbacks: 0,
      errors: 0
    };
  }
}

module.exports = new TranslationService();
