import React from 'react';
import { Contrast, Type, Volume2 } from 'lucide-react';

interface AccessibilityControlsProps {
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  announce: (message: string) => void;
}

export const AccessibilityControls: React.FC<AccessibilityControlsProps> = ({
  highContrast,
  setHighContrast,
  announce
}) => {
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
      <div className="bg-white shadow-lg rounded-lg border border-gray-200 p-2">
        <div className="space-y-2">
          <button
            onClick={toggleHighContrast}
            className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-isla-gold ${highContrast
              ? 'bg-black text-yellow-400'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            aria-label={`${highContrast ? 'Desativar' : 'Ativar'} modo alto contraste`}
            aria-pressed={highContrast}
            title="Alternar modo alto contraste"
          >
            <Contrast size={16} />
            <span className="text-xs mt-1">Contraste</span>
          </button>
          <button
            className="w-16 h-16 rounded-lg flex flex-col items-center justify-center bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-isla-gold"
            aria-label="Aumentar tamanho da fonte"
            title="Aumentar tamanho da fonte"
          >
            <Type size={16} />
            <span className="text-xs mt-1">Fonte</span>
          </button>
          <button
            className="w-16 h-16 rounded-lg flex flex-col items-center justify-center bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-isla-gold"
            aria-label="Leitura em voz alta"
            title="Leitura em voz alta"
          >
            <Volume2 size={16} />
            <span className="text-xs mt-1">Áudio</span>
          </button>
        </div>
      </div>

      <div className="mt-2 text-xs text-center text-gray-500">
        <p>Atalhos:</p>
        <p>Ctrl+K: Pesquisa</p>
        <p>Ctrl+H: Ajuda</p>
      </div>
    </div>
  );
};