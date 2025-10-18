import React, { useState } from 'react';
import { X, Copy, Check, FileDown } from 'lucide-react';
import { ResourceItem } from '../types/library';
import { useLanguage } from '../contexts/LanguageContext';

interface CitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: ResourceItem;
  announce: (message: string) => void;
}

type CitationFormat = 'APA' | 'ABNT' | 'MLA' | 'Chicago';

export const CitationModal: React.FC<CitationModalProps> = ({ isOpen, onClose, book, announce }) => {
  const { t } = useLanguage();
  const [selectedFormat, setSelectedFormat] = useState<CitationFormat>('APA');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Formatar autores para diferentes estilos
  const formatAuthorsAPA = (authors: string[]): string => {
    if (authors.length === 0) return '';
    if (authors.length === 1) return authors[0];
    if (authors.length === 2) return `${authors[0]}, & ${authors[1]}`;

    // 3 ou mais autores
    const lastAuthor = authors[authors.length - 1];
    const otherAuthors = authors.slice(0, -1).join(', ');
    return `${otherAuthors}, & ${lastAuthor}`;
  };

  const formatAuthorsABNT = (authors: string[]): string => {
    if (authors.length === 0) return '';
    if (authors.length === 1) return authors[0].toUpperCase();

    // ABNT: último sobrenome em maiúsculas, separado por ponto e vírgula
    return authors.map(author => {
      const parts = author.split(' ');
      const lastName = parts[parts.length - 1].toUpperCase();
      const firstNames = parts.slice(0, -1).join(' ');
      return firstNames ? `${lastName}, ${firstNames}` : lastName;
    }).join('; ');
  };

  // Gerar citação baseada no formato selecionado
  const generateCitation = (): string => {
    const authors = book.autores || [];
    const title = book.titulo || 'Sem título';
    const year = book.ano || 'n.d.';

    switch (selectedFormat) {
      case 'APA':
        // Formato APA 7ª edição
        const authorsAPA = formatAuthorsAPA(authors);
        return `${authorsAPA}. (${year}). ${title}. ${book.area || 'Editora'}.`;

      case 'ABNT':
        // Formato ABNT NBR 6023:2018
        const authorsABNT = formatAuthorsABNT(authors);
        return `${authorsABNT}. ${title}. ${book.area || '[S.l.]'}, ${year}.`;

      case 'MLA':
        // Formato MLA 9ª edição
        const authorsMLA = authors.length > 0 ? authors[0] : 'Autor Desconhecido';
        return `${authorsMLA}. ${title}. ${book.area || 'Editora'}, ${year}.`;

      case 'Chicago':
        // Formato Chicago 17ª edição
        const authorsChicago = formatAuthorsAPA(authors);
        return `${authorsChicago}. ${year}. ${title}. ${book.area || 'Editora'}.`;

      default:
        return '';
    }
  };

  const citation = generateCitation();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      announce(t('citation.copied'));
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      announce(t('citation.copyError'));
    }
  };

  const handleExport = () => {
    // Criar ficheiro de texto com a citação
    const blob = new Blob([citation], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `citation-${book.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    announce(t('citation.exported'));
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="citation-modal-title"
    >
      <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border">
          <h2 id="citation-modal-title" className="text-xl font-semibold text-gray-900 dark:text-dark-text">
            {t('citation.title')}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-dark-text rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
            aria-label={t('common.close')}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Book Info */}
          <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 dark:text-dark-text mb-2">
              {book.titulo}
            </h3>
            <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
              {book.autores.join(', ')} • {book.ano}
            </p>
          </div>

          {/* Format Selection */}
          <div>
            <label htmlFor="citation-format" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
              {t('citation.format')}:
            </label>
            <select
              id="citation-format"
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value as CitationFormat)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
            >
              <option value="APA">APA 7ª edição</option>
              <option value="ABNT">ABNT NBR 6023:2018</option>
              <option value="MLA">MLA 9ª edição</option>
              <option value="Chicago">Chicago 17ª edição</option>
            </select>
          </div>

          {/* Citation Display */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
              {t('citation.result')}:
            </label>
            <div className="bg-white dark:bg-dark-bg-tertiary border border-gray-300 dark:border-dark-border rounded-lg p-4">
              <p className="text-gray-900 dark:text-dark-text font-mono text-sm leading-relaxed whitespace-pre-wrap">
                {citation}
              </p>
            </div>
          </div>

          {/* Format Guidelines */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-2">
              {t('citation.note')}
            </h4>
            <p className="text-xs text-blue-800 dark:text-blue-400">
              {selectedFormat === 'APA' && t('citation.apaNote')}
              {selectedFormat === 'ABNT' && t('citation.abntNote')}
              {selectedFormat === 'MLA' && t('citation.mlaNote')}
              {selectedFormat === 'Chicago' && t('citation.chicagoNote')}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-dark-border">
          <button
            onClick={handleExport}
            className="w-full sm:w-auto px-4 py-2 text-gray-700 dark:text-dark-text-secondary bg-gray-100 dark:bg-dark-bg-tertiary hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary flex items-center justify-center gap-2"
          >
            <FileDown size={16} />
            {t('citation.export')}
          </button>
          <button
            onClick={handleCopy}
            className="w-full sm:w-auto px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary flex items-center justify-center gap-2"
          >
            {copied ? (
              <>
                <Check size={16} />
                {t('citation.copied')}
              </>
            ) : (
              <>
                <Copy size={16} />
                {t('citation.copy')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
