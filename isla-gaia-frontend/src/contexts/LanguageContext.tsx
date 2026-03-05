import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { translations } from '../locales';
import { languageApi, getCookie, setCookie, setApiLanguage } from '../services/api';
import { getStorageItem, setStorageItem } from '../utils/storage';

type Language = 'pt' | 'en' | 'fr' | 'es';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: string, variables?: Record<string, string | number>) => string;
  onLanguageChange: (callback: () => void) => void;
  offLanguageChange: (callback: () => void) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  // Track callbacks for when language changes
  const [languageChangeCallbacks] = useState<Set<() => void>>(new Set());

  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      // Priority: Cookie > localStorage > default
      const cookieLang = getCookie('userLanguage') as Language;
      if (cookieLang && ['pt', 'en', 'fr', 'es'].includes(cookieLang)) {
        return cookieLang;
      }

      const saved = getStorageItem('language') as Language;
      return saved || 'pt';
    }
    return 'pt';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Keep localStorage for backward compatibility
      setStorageItem('language', language);
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = async (lang: Language) => {

    try {
      // 1. Update cookie on backend
      // console.log('📡 [LANGUAGE CONTEXT] Calling API to set language...');
      const response = await languageApi.setLanguage(lang);
      // console.log('✅ [LANGUAGE CONTEXT] API response:', response);

      // 2. Update local cookie (for immediate reads)
      // console.log('🍪 [LANGUAGE CONTEXT] Setting local cookie...');
      setCookie('userLanguage', lang, 365);

      // 3. Update Accept-Language header used by api service
      setApiLanguage(lang);

      // 4. Update state (triggers re-render)
      // console.log('🔄 [LANGUAGE CONTEXT] Updating state...');
      setLanguageState(lang);

      // 5. Notify all registered callbacks (for data refetch)
      //console.log(`📢 [LANGUAGE CONTEXT] Notifying ${languageChangeCallbacks.size} callbacks...`);
      languageChangeCallbacks.forEach((callback) => {
        try {
          callback();
        } catch (error) {
          console.error('Error in language change callback:', error);
        }
      });

      // console.log('✨ [LANGUAGE CONTEXT] Language changed successfully!');
    } catch (error) {
      console.error('❌ [LANGUAGE CONTEXT] Failed to update language:', error);
      throw error;
    }
  };

  const onLanguageChange = (callback: () => void) => {
    languageChangeCallbacks.add(callback);
  };

  const offLanguageChange = (callback: () => void) => {
    languageChangeCallbacks.delete(callback);
  };

  const t = (key: string, variables?: Record<string, string | number>): string => {
    let translation = (translations[language] as Record<string, string>)[key] || key;

    // Interpolate variables if provided
    if (variables) {
      Object.entries(variables).forEach(([varKey, varValue]) => {
        // Support both {{variable}} and {variable} syntax
        translation = translation.replace(new RegExp(`{{${varKey}}}|{${varKey}}`, 'g'), String(varValue));
      });
    }

    return translation;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        onLanguageChange,
        offLanguageChange
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

/**
 * Translation files have been moved to separate JSON files for better maintainability:
 * - isla-gaia-frontend/src/locales/pt.json (Portuguese)
 * - isla-gaia-frontend/src/locales/en.json (English)
 * - isla-gaia-frontend/src/locales/fr.json (French)
 *
 * Benefits of this approach:
 * 1. Easier to manage and update translations
 * 2. Better code organization (1279 lines reduced to 60 lines)
 * 3. Can be easily integrated with translation tools
 * 4. Supports code splitting and lazy loading
 * 5. Easier to add new languages
 *
 * To add/edit translations, modify the JSON files directly.
 */
