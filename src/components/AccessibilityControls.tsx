import React from 'react';
import { Contrast, Type, Volume2, Moon, Sun } from 'lucide-react';

interface AccessibilityControlsProps {
  darkMode: boolean;
  setDarkMode: (enabled: boolean) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  announce: (message: string) => void;
}

export const AccessibilityControls: React.FC<AccessibilityControlsProps> = ({
  darkMode,
  setDarkMode,
  highContrast,
  setHighContrast,
  announce
}) => {
  const toggleDarkMode = () => {
    const newState = !darkMode;
    setDarkMode(newState);
    announce(newState ? 'Modo escuro ativado' : 'Modo claro ativado');
  };

  const toggleHighContrast = () => {
    const newState = !highContrast;
    setHighContrast(newState);
    announce(newState ? 'Modo alto contraste ativado' : 'Modo alto contraste desativado');
  };

  return (
    <div
      className="accessibility-controls fixed right-4 top-1/2 transform -translate-y-1/2 z-50"
      role="toolbar"
      aria-label="Controlos de acessibilidade"
    >
      <div className="bg-white dark:bg-dark-bg-secondary shadow-lg dark:shadow-dark rounded-lg border border-gray-200 dark:border-dark-border p-2">
        <div className="space-y-2">
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary ${darkMode
                ? 'bg-isla-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            aria-label={`${darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}`}
            aria-pressed={darkMode}
            title="Alternar modo escuro/claro"
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            <span className="text-xs mt-1">{darkMode ? 'Claro' : 'Escuro'}</span>
          </button>

          {/* High Contrast Toggle */}
          <button
            onClick={toggleHighContrast}
            className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary ${highContrast
                ? 'bg-black text-yellow-400'
                : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-dark-bg-tertiary/80'
              }`}
            aria-label={`${highContrast ? 'Desativar' : 'Ativar'} modo alto contraste`}
            aria-pressed={highContrast}
            title="Alternar modo alto contraste"
          >
            <Contrast size={16} />
            <span className="text-xs mt-1">Contraste</span>
          </button>

          {/* Font Size Control */}
          <button
            className="w-16 h-16 rounded-lg flex flex-col items-center justify-center bg-gray-100 dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-dark-bg-tertiary/80 transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
            aria-label="Aumentar tamanho da fonte"
            title="Aumentar tamanho da fonte"
          >
            <Type size={16} />
            <span className="text-xs mt-1">Fonte</span>
          </button>

          {/* Voice Reader */}
          <button
            className="w-16 h-16 rounded-lg flex flex-col items-center justify-center bg-gray-100 dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-dark-bg-tertiary/80 transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
            aria-label="Leitura em voz alta"
            title="Leitura em voz alta"
          >
            <Volume2 size={16} />
            <span className="text-xs mt-1">Áudio</span>
          </button>
        </div>
      </div>

      <div className="mt-2 text-xs text-center text-gray-500 dark:text-dark-text-muted bg-white dark:bg-dark-bg-secondary rounded-lg p-2 shadow-sm border border-gray-200 dark:border-dark-border">
        <p className="font-medium mb-1">Atalhos:</p>
        <p>Ctrl+K: Pesquisa</p>
        <p>Ctrl+D: Modo escuro</p>
        <p>Ctrl+H: Ajuda</p>
      </div>
    </div>
  );
};