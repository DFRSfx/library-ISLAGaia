import React from 'react';
import { Moon, Sun, Type, Volume2 } from 'lucide-react';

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
  const toggleDarkMode = () => {
    const newState = !darkMode;
    setDarkMode(newState);
    announce(newState ? 'Modo escuro ativado' : 'Modo claro ativado');
  };

  return (
    <>
      {/* Controls Panel */}
      <div
        className="accessibility-controls fixed right-4 top-1/2 transform -translate-y-1/2 z-50"
        role="toolbar"
        aria-label="Controlos de acessibilidade"
        style={{ background: 'transparent' }}
      >
        <div className="bg-white dark:bg-dark-bg-secondary shadow-lg dark:shadow-dark rounded-lg border border-gray-200 dark:border-dark-border p-2">
          <div className="space-y-2">
            {/* Dark Mode Toggle */}
            <button
              onClick={toggleDarkMode}
              className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary ${darkMode
                ? 'bg-isla-primary text-white'
                : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-dark-bg-tertiary/80'
                }`}
              aria-label={darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
              aria-pressed={darkMode}
              title="Alternar modo escuro/claro"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              <span className="text-xs mt-1">{darkMode ? 'Claro' : 'Escuro'}</span>
            </button>

          </div>
        </div>
      </div>

      {/* Shortcuts Panel */}
      <div
        className="accessibility-controls fixed right-4 top-[calc(50%+50px)] z-50"
        role="toolbar"
        aria-label="Ajuda de atalhos de teclado"
        style={{ background: 'transparent' }}
      >
        <div className="text-xs text-center text-gray-500 dark:text-dark-text-muted bg-white dark:bg-dark-bg-secondary rounded-lg p-2 shadow-sm border border-gray-200 dark:border-dark-border">
          <p className="font-medium mb-1">Atalhos:</p>
          <p>Ctrl+K: Pesquisa</p>
          <p>Ctrl+D: Modo escuro</p>
          <p>Ctrl+H: Ajuda</p>
        </div>
      </div>
    </>
  );
};