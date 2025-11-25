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

/**
 * Modal component for generating and managing bibliographic citations
 *
 * Provides an interface for users to generate properly formatted citations in multiple
 * academic formats (APA, ABNT, MLA, Chicago). Users can copy citations to clipboard
 * or export them as text files.
 *
 * @param {boolean} isOpen - Controls modal visibility
 * @param {Function} onClose - Callback function to close the modal
 * @param {ResourceItem} book - Book/resource object containing bibliographic information
 * @param {Function} announce - Function to announce messages to screen reader (accessibility)
 *
 * @returns {JSX.Element|null} Modal dialog with citation generator or null if closed
 *
 * @remarks
 * - Supports 4 citation formats: APA 7th, ABNT NBR 6023:2018, MLA 9th, Chicago 17th
 * - Automatically formats author names according to each style's conventions
 * - Includes copy-to-clipboard functionality with visual feedback
 * - Allows export of citations as .txt files
 * - Provides format-specific guidance notes for users
 * - Accessible with ARIA labels and keyboard navigation
 */
export const CitationModal: React.FC<CitationModalProps> = ({ isOpen, onClose, book, announce }) => {
  const { t } = useLanguage();
  const [selectedFormat, setSelectedFormat] = useState<CitationFormat>('APA');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  /**
   * Formats author names according to APA style conventions
   *
   * @param {string[]} authors - Array of author names
   * @returns {string} Formatted author string following APA 7th edition rules
   *
   * @remarks
   * - Single author: Returns as-is
   * - Two authors: Joins with " & "
   * - Three or more: Comma-separated list with " & " before last author
   * - Example: "Smith, J., Jones, K., & Brown, L."
   */
  const formatAuthorsAPA = (authors: string[]): string => {
    if (authors.length === 0) return '';
    if (authors.length === 1) return authors[0];
    if (authors.length === 2) return `${authors[0]}, & ${authors[1]}`;

    // 3 ou mais autores
    const lastAuthor = authors[authors.length - 1];
    const otherAuthors = authors.slice(0, -1).join(', ');
    return `${otherAuthors}, & ${lastAuthor}`;
  };

  /**
   * Formats author names according to ABNT (Brazilian) style conventions
   *
   * @param {string[]} authors - Array of author names
   * @returns {string} Formatted author string following ABNT NBR 6023:2018 rules
   *
   * @remarks
   * - Single author: Converts last name to uppercase
   * - Multiple authors: Separates with semicolon, last names in uppercase
   * - Format: "LASTNAME, Firstname; LASTNAME2, Firstname2"
   * - Handles authors with single names (no space separation)
   */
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

  /**
   * Generates a formatted citation based on the selected citation format
   *
   * @returns {string} Complete citation string formatted according to selected standard
   *
   * @remarks
   * Supports four academic citation formats:
   * - APA 7th edition: (Author. (Year). Title. Publisher.)
   * - ABNT NBR 6023:2018: (AUTHOR. Title. Location, Year.)
   * - MLA 9th edition: (Author. Title. Publisher, Year.)
   * - Chicago 17th edition: (Author. Year. Title. Publisher.)
   *
   * Uses book.autores for authors, book.titulo for title, book.ano for year,
   * and book.area as fallback for publisher/location when specific data unavailable.
   */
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

  /**
   * Copies the generated citation to the system clipboard
   *
   * @async
   * @returns {Promise<void>}
   *
   * @remarks
   * - Uses the modern Clipboard API for secure copying
   * - Shows success feedback for 2 seconds after copying
   * - Announces success/failure to screen readers for accessibility
   * - Handles errors gracefully with user notification
   *
   * @throws Will catch and announce clipboard API errors
   */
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

  /**
   * Exports the generated citation as a downloadable text file
   *
   * @returns {void}
   *
   * @remarks
   * - Creates a .txt file containing the citation
   * - Filename format: `citation-{bookId}.txt`
   * - Triggers automatic download in the browser
   * - Announces export completion to screen readers
   * - Cleans up object URL after download to prevent memory leaks
   *
   * Side effects:
   * - Temporarily adds and removes an anchor element from the DOM
   * - Creates and revokes a blob object URL
   */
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

  /**
   * Handles click events on the modal overlay to close the modal
   *
   * @param {React.MouseEvent} e - Mouse event from the click
   * @returns {void}
   *
   * @remarks
   * Only closes the modal if the click target is the overlay itself
   * (not a child element). This prevents accidental closure when
   * clicking inside the modal content.
   */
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
