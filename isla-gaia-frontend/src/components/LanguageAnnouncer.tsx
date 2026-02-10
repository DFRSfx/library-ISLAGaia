/**
 * Language Announcer Component
 * WCAG 3.2.1 On Focus (Level A) - Informing users of changes
 *
 * Announces language changes to screen reader users via aria-live region.
 * Should be included once in the app layout.
 */

import { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const languageNames: Record<string, Record<string, string>> = {
  pt: {
    pt: 'Português',
    en: 'Inglês',
    es: 'Espanhol',
    fr: 'Francês',
  },
  en: {
    pt: 'Portuguese',
    en: 'English',
    es: 'Spanish',
    fr: 'French',
  },
  es: {
    pt: 'Portugués',
    en: 'Inglés',
    es: 'Español',
    fr: 'Francés',
  },
  fr: {
    pt: 'Portugais',
    en: 'Anglais',
    es: 'Espagnol',
    fr: 'Français',
  },
};

const announceMessages: Record<string, string> = {
  pt: 'Idioma alterado para',
  en: 'Language changed to',
  es: 'Idioma cambiado a',
  fr: 'Langue changée en',
};

export const LanguageAnnouncer: React.FC = () => {
  const { language } = useLanguage();
  const [announcement, setAnnouncement] = useState('');
  const [previousLanguage, setPreviousLanguage] = useState(language);

  useEffect(() => {
    // Only announce if language actually changed (not on initial mount)
    if (previousLanguage !== language && previousLanguage !== null) {
      const newLanguageName = languageNames[language][language];
      const message = `${announceMessages[language]} ${newLanguageName}`;

      setAnnouncement(message);

      // Clear announcement after 3 seconds
      const timer = setTimeout(() => setAnnouncement(''), 3000);
      return () => clearTimeout(timer);
    }

    setPreviousLanguage(language);
  }, [language, previousLanguage]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {announcement}
    </div>
  );
};

export default LanguageAnnouncer;
