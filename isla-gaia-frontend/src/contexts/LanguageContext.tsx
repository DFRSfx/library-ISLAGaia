import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { translations } from '../locales';

type Language = 'pt' | 'en' | 'fr';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('language') as Language;
      return saved || 'pt';
    }
    return 'pt';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', language);
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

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
