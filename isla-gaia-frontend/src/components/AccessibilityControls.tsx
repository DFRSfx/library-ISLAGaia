import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface AccessibilityControlsProps {
  darkMode: boolean;
  setDarkMode: (enabled: boolean) => void;
  announce: (message: string) => void;
}

export const AccessibilityControls: React.FC<AccessibilityControlsProps> = ({
  darkMode,
  setDarkMode,
  announce,
}) => {
  const { t } = useLanguage();

  const toggleDarkMode = () => {
    const newState = !darkMode;
    setDarkMode(newState);
    announce(newState ? t('accessibility.darkModeActive') : t('accessibility.lightModeActive'));
  };

  return (
    <div
      className="accessibility-controls fixed right-4 top-1/2 transform -translate-y-1/2 z-50 hidden md:block"
      role="toolbar"
      aria-label={t('accessibility.controls')}
      style={{ background: 'transparent' }}
    >
      <div className="bg-white dark:bg-dark-bg-secondary shadow-lg dark:shadow-dark rounded-lg border border-gray-200 dark:border-dark-border p-2">
        <div className="space-y-2">
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className={`w-12 h-12 rounded-lg flex flex-col items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary ${darkMode
              ? 'bg-isla-primary text-white'
              : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-dark-bg-tertiary/80'
              }`}
            aria-label={darkMode ? t('accessibility.activateLightMode') : t('accessibility.activateDarkMode')}
            aria-pressed={darkMode}
            title={t('accessibility.toggleDarkMode')}
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            <span className="text-xs mt-1">{darkMode ? t('accessibility.light') : t('accessibility.dark')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};