import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Book, Calendar, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface LoanHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  announce: (message: string) => void;
}

interface LoanHistoryItem {
  id: number;
  titulo: string;
  autores: string;
  data_inicio: string;
  data_fim_prevista: string;
  data_devolucao?: string;
  estado: 'concluido' | 'atrasado' | 'activo';
  renovacoes: number;
}

/**
 * Modal component displaying user's book loan history with pagination
 *
 * Shows a paginated list of all user's book loans including active, completed,
 * and overdue loans. Each entry displays book details, loan dates, status, and renewal count.
 *
 * @param {boolean} isOpen - Controls modal visibility
 * @param {Function} onClose - Callback function to close the modal
 * @param {Function} announce - Function to announce messages to screen readers
 *
 * @returns {JSX.Element|null} Modal with loan history table or null if closed
 *
 * @remarks
 * - Fetches loan history from `/loans/history` API endpoint
 * - Supports pagination with 10 items per page
 * - Displays status with color-coded badges (green=completed, red=overdue, blue=active)
 * - Shows book titles, authors, loan dates, return dates, and renewal counts
 * - Accessible with ARIA labels and keyboard navigation
 * - Automatically fetches data when modal opens or page changes
 */
export const LoanHistoryModal: React.FC<LoanHistoryModalProps> = ({ isOpen, onClose, announce }) => {
  const { t } = useLanguage();
  const [history, setHistory] = useState<LoanHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  useEffect(() => {
    if (isOpen) {
      fetchLoanHistory();
    }
  }, [isOpen, currentPage]);

  /**
   * Fetches loan history data from the backend API
   *
   * @async
   * @returns {Promise<void>}
   *
   * @remarks
   * - Fetches paginated loan data with current page and items per page
   * - Uses HTTP-only cookies for authentication
   * - Updates history state with loan records
   * - Calculates total pages from pagination data
   * - Sets loading state during fetch operation
   * - Handles errors gracefully with console logging and toast notification
   */
  const fetchLoanHistory = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/loans/history?page=${currentPage}&limit=${itemsPerPage}`,
        {
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('Loan history response:', data);
        
        // Support both new paginated format and old array format
        const loans = data.data || data.loans || data;
        const pagination = data.pagination;
        
        console.log('Loans:', loans);
        console.log('Pagination:', pagination);
        
        setHistory(Array.isArray(loans) ? loans : []);
        setTotalPages(pagination?.totalPages || Math.ceil((pagination?.total || data.total || 0) / itemsPerPage));
      } else {
        console.error('Failed to fetch loan history:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to fetch loan history:', error);
      announce(t('userProfile.historyError'));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Returns appropriate icon component based on loan status
   *
   * @param {string} estado - Loan status (concluido, atrasado, activo)
   * @returns {JSX.Element} Icon component with status-appropriate color
   *
   * @remarks
   * Maps loan statuses to corresponding Lucide icons:
   * - concluido: CheckCircle (green)
   * - atrasado: XCircle (red)
   * - activo: Clock (blue)
   * - default: Book (gray)
   */
  const getStatusIcon = (estado: string) => {
    switch (estado) {
      case 'concluido':
        return <CheckCircle size={20} className="text-green-600 dark:text-green-400" />;
      case 'atrasado':
        return <XCircle size={20} className="text-red-600 dark:text-red-400" />;
      case 'activo':
        return <Clock size={20} className="text-blue-600 dark:text-blue-400" />;
      default:
        return <Book size={20} className="text-gray-600 dark:text-gray-400" />;
    }
  };

  /**
   * Returns CSS classes for status badge styling
   *
   * @param {string} estado - Loan status (concluido, atrasado, activo)
   * @returns {string} Tailwind CSS classes for badge background and text color
   *
   * @remarks
   * Provides color-coded styling for different loan statuses:
   * - concluido: Green background/text
   * - atrasado: Red background/text
   * - activo: Blue background/text
   * - default: Gray background/text
   * Includes dark mode variants
   */
  const getStatusColor = (estado: string) => {
    switch (estado) {
      case 'concluido':
        return 'text-green-800 bg-green-50 dark:text-green-300 dark:bg-green-900/30';
      case 'atrasado':
        return 'text-red-800 bg-red-50 dark:text-red-300 dark:bg-red-900/30';
      case 'activo':
        return 'text-blue-800 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/30';
      default:
        return 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-800';
    }
  };

  /**
   * Returns translated text for loan status
   *
   * @param {string} estado - Loan status (concluido, atrasado, activo)
   * @returns {string} Translated status text from language context
   *
   * @remarks
   * Maps status codes to internationalized display text
   */
  const getStatusText = (estado: string) => {
    switch (estado) {
      case 'concluido':
        return t('loanHistory.completed');
      case 'atrasado':
        return t('loanHistory.overdue');
      case 'activo':
        return t('loanHistory.active');
      default:
        return t('loanHistory.unknown');
    }
  };

  /**
   * Changes the current page of loan history
   *
   * @param {number} page - Page number to navigate to
   * @returns {void}
   *
   * @remarks
   * - Updates current page state which triggers useEffect to fetch new data
   * - Announces page change to screen readers for accessibility
   */
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    announce(`${t('action.page')} ${page} ${t('results.of')} ${totalPages}`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="relative bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="loan-history-title"
        >
          {/* Header */}
          <div className="sticky top-0 bg-white dark:bg-dark-bg-secondary border-b border-gray-200 dark:border-dark-border px-6 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-isla-primary rounded-lg flex items-center justify-center">
                <Book size={20} className="text-white" />
              </div>
              <h2 id="loan-history-title" className="text-xl font-semibold text-gray-900 dark:text-dark-text">
                {t('userProfile.loanHistory')}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
              aria-label={t('common.close')}
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="overflow-y-auto max-h-[calc(90vh-140px)] px-6 py-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-isla-primary mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-dark-text-secondary">{t('common.loading')}...</p>
                </div>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-12">
                <Book size={48} className="mx-auto text-gray-400 dark:text-dark-text-muted mb-4" />
                <p className="text-gray-600 dark:text-dark-text-secondary">{t('loanHistory.noHistory')}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map((loan) => (
                  <div
                    key={loan.id}
                    className="border border-gray-200 dark:border-dark-border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        <div className="flex-shrink-0 mt-1">
                          {getStatusIcon(loan.estado)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 dark:text-dark-text mb-1">
                            {loan.titulo}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-dark-text-secondary mb-2">
                            {loan.autores || t('common.unknownAuthor')}
                          </p>
                          <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-dark-text-muted">
                            <div className="flex items-center space-x-1">
                              <Calendar size={14} />
                              <span>
                                {t('loanHistory.borrowed')}: {new Date(loan.data_inicio).toLocaleDateString('pt-PT')}
                              </span>
                            </div>
                            {loan.data_devolucao && (
                              <div className="flex items-center space-x-1">
                                <Calendar size={14} />
                                <span>
                                  {t('loanHistory.returned')}: {new Date(loan.data_devolucao).toLocaleDateString('pt-PT')}
                                </span>
                              </div>
                            )}
                            {loan.renovacoes > 0 && (
                              <span className="text-xs">
                                {t('loanHistory.renewals')}: {loan.renovacoes}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(loan.estado)} flex-shrink-0`}>
                        {getStatusText(loan.estado)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer with Pagination */}
          {!isLoading && history.length > 0 && totalPages > 1 && (
            <div className="sticky bottom-0 bg-white dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-dark-border px-6 py-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                  {t('action.page')} {currentPage} {t('results.of')} {totalPages}
                </p>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 text-gray-500 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                    aria-label={t('action.previousPage')}
                  >
                    <ChevronLeft size={20} />
                  </button>

                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
                          currentPage === page
                            ? 'bg-isla-primary text-white'
                            : 'text-gray-700 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent'
                        } focus:outline-none focus:ring-2 focus:ring-isla-primary`}
                        aria-label={`${t('action.page')} ${page}`}
                        aria-current={currentPage === page ? 'page' : undefined}
                      >
                        {page}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 text-gray-500 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                    aria-label={t('action.nextPage')}
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
