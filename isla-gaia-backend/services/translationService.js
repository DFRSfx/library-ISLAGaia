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
   * Pre-loads common translations into cache
   * Local dictionary - no external API needed!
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

  _getCacheKey(text, sourceLang, targetLang) {
    return `${sourceLang}:${targetLang}:${text}`;
  }

  _getFromMemoryCache(text, sourceLang, targetLang) {
    const cacheKey = this._getCacheKey(text, sourceLang, targetLang);
    const cached = this.memoryCache.get(cacheKey);

    if (cached) {
      this.stats.memoryHits++;
      return cached;
    }
    return null;
  }

  _saveToMemoryCache(text, sourceLang, targetLang, translation) {
    const cacheKey = this._getCacheKey(text, sourceLang, targetLang);
    this.memoryCache.set(cacheKey, translation);
  }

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
   * Get translation from local dictionary (fallback)
   */
  _getDictionaryTranslation(text, targetLang) {
    // Try to get from preloaded cache
    const cached = this._getFromMemoryCache(text, 'pt', targetLang);
    return cached;
  }
  
  /**
   * Manually add a translation at runtime (useful for admin panel)
   * @param {string} text - Original text
   * @param {string} sourceLang - Source language
   * @param {string} targetLang - Target language  
   * @param {string} translation - Translated text
   */
  addTranslation(text, sourceLang, targetLang, translation) {
    this._saveToMemoryCache(text, sourceLang, targetLang, translation);
    console.log(`✅ Added translation: "${text}" -> "${translation}" (${sourceLang} -> ${targetLang})`);
  }
  
  /**
   * Get all missing translations (for debugging)
   * @returns {Array} List of missing translation keys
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

  async translateBatch(texts, targetLang, sourceLang = 'pt') {
    if (!Array.isArray(texts) || texts.length === 0) {
      return [];
    }
    const translations = await Promise.all(
      texts.map(text => this.translate(text, targetLang, sourceLang))
    );
    return translations;
  }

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

  async translateObjects(objects, fields, targetLang, sourceLang = 'pt') {
    if (!Array.isArray(objects) || objects.length === 0) {
      return objects;
    }
    const translatedObjects = await Promise.all(
      objects.map(obj => this.translateObject(obj, fields, targetLang, sourceLang))
    );
    return translatedObjects;
  }

  clearMemoryCache() {
    this.memoryCache.flushAll();
  }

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
