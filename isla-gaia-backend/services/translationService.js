const translate = require('@vitalets/google-translate-api');
const NodeCache = require('node-cache');

/**
 * Translation Service
 *
 * Provides automatic translation with memory caching:
 * 1. Memory cache (NodeCache) for fast access
 * 2. Google Translate API as fallback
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
      apiCalls: 0,
      errors: 0
    };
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
    const mockTranslations = {
      'Direito': { en: 'Law', fr: 'Droit', es: 'Derecho' },
      'Ficção': { en: 'Fiction', fr: 'Fiction', es: 'Ficción' },
      'Literatura Portuguesa': { en: 'Portuguese Literature', fr: 'Littérature Portugaise', es: 'Literatura Portuguesa' },
      'Programação': { en: 'Programming', fr: 'Programmation', es: 'Programación' },
      'Poesia': { en: 'Poetry', fr: 'Poésie', es: 'Poesía' },
      'Tecnologia': { en: 'Technology', fr: 'Technologie', es: 'Tecnología' },
      'Gestão': { en: 'Management', fr: 'Gestion', es: 'Gestión' },
      'Turismo': { en: 'Tourism', fr: 'Tourisme', es: 'Turismo' },
      'Comunicação': { en: 'Communication', fr: 'Communication', es: 'Comunicación' },
      'Obras de literatura portuguesa': { en: 'Portuguese literature works', fr: 'Œuvres de littérature portugaise', es: 'Obras de literatura portuguesa' },
      'Obras de ficção': { en: 'Fiction works', fr: 'Œuvres de fiction', es: 'Obras de ficción' },
      'Livros de programação': { en: 'Programming books', fr: 'Livres de programmation', es: 'Libros de programación' },
      'Obras de poesia': { en: 'Poetry works', fr: 'Œuvres de poésie', es: 'Obras de poesía' },
      'Livros técnicos e de tecnologia': { en: 'Technical and technology books', fr: 'Livres techniques et technologiques', es: 'Libros técnicos y de tecnología' }
    };

    if (mockTranslations[text] && mockTranslations[text][targetLang]) {
      const mockResult = mockTranslations[text][targetLang];
      return mockResult;
    }

    try {
      this.stats.apiCalls++;
      const result = await translate(text, {
        from: sourceLang,
        to: targetLang
      });
      if (result.text === text) {
        return text;
      }
      return result.text;
    } catch (error) {
      this.stats.errors++;
      return text;
    }
  }

  async translate(text, targetLang, sourceLang = 'pt') {
    if (!text || !text.trim() || sourceLang === targetLang) {
      return text;
    }
    text = text.trim();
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
    const totalRequests = this.stats.memoryHits + this.stats.apiCalls;
    return {
      ...this.stats,
      memoryCacheSize: this.memoryCache.keys().length,
      cacheHitRate: totalRequests > 0 ? (this.stats.memoryHits / totalRequests) : 0
    };
  }

  resetStats() {
    this.stats = {
      memoryHits: 0,
      apiCalls: 0,
      errors: 0
    };
  }
}

module.exports = new TranslationService();
