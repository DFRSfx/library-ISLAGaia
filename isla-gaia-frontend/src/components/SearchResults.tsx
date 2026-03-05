import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  BookOpen,
  FileText,
  GraduationCap,
  Monitor,
  File,
  Download,
  Heart,
  Quote,
  ChevronLeft,
  ChevronRight,
  Grid,
  List,
  Link as LinkIcon,
  TrendingUp,
  ArrowDownAZ,
  User,
  ArrowDown,
  ArrowUp
} from 'lucide-react';
import { ResourceItem } from '../types/library';
import { useLanguage } from '../contexts/LanguageContext';
import { useLanguageRefetch } from '../hooks/useLanguageRefetch';
import { useFavorites } from '../contexts/FavoritesContext';
import api from '../services/api';
import { CitationModal } from './CitationModal';
import { useToast } from '../hooks/useToast';
import { CustomSelect } from './primitives';

interface SearchResultsProps {
  results: ResourceItem[];
  query: string;
  announce: (message: string) => void;
  isLoading?: boolean;
  onViewDetails?: (bookId: string) => void;
}

export const SearchResults: React.FC<SearchResultsProps> = ({
  results,
  query,
  announce,
  onViewDetails
}) => {
  const { t, language } = useLanguage();
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const [categoryTranslations, setCategoryTranslations] = useState<Record<string, string>>({});

  const fetchCategoryTranslations = useCallback(async () => {
    try {
      const data = await api.get<any>(`/categories?lang=${language}`);
      const map: Record<string, string> = {};
      for (const cat of data) {
        const original = (cat.nome_original || cat.nome || '').toLowerCase();
        if (original) map[original] = cat.nome;
      }
      setCategoryTranslations(map);
    } catch {
      // silent fail — fallback to raw value in translateValue
    }
  }, [language]);

  useLanguageRefetch(fetchCategoryTranslations);
  useEffect(() => { fetchCategoryTranslations(); }, [fetchCategoryTranslations]);
  const toast = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [sortBy, setSortBy] = useState('relevance');
  const [citationModalOpen, setCitationModalOpen] = useState(false);
  const [selectedBookForCitation, setSelectedBookForCitation] = useState<ResourceItem | null>(null);
  const itemsPerPage = 6;

  // Memoized sort options with icons
  const sortOptions = useMemo(() => [
    { value: 'relevance', label: t('results.relevance'), icon: <TrendingUp size={14} /> },
    { value: 'title', label: t('common.title'), icon: <ArrowDownAZ size={14} /> },
    { value: 'author', label: t('results.author'), icon: <User size={14} /> },
    { value: 'year-desc', label: t('results.yearDesc'), icon: <ArrowDown size={14} /> },
    { value: 'year-asc', label: t('results.yearAsc'), icon: <ArrowUp size={14} /> }
  ], [t]);

  /**
   * Sorts search results based on the current sort criteria.
   * Supports sorting by title (alphabetical), author (by first author),
   * year (ascending/descending), and relevance (default backend order).
   *
   * @returns {ResourceItem[]} A new sorted array of results based on the current sortBy state
   *
   * @remarks
   * - 'title': Alphabetical sort using locale-aware comparison
   * - 'author': Sorts by first author in the authors array
   * - 'year-asc': Oldest to newest
   * - 'year-desc': Newest to oldest
   * - 'relevance': Maintains original order from backend (future: will use popularity metrics)
   */
  const getSortedResults = () => {
    const sorted = [...results];

    switch (sortBy) {
      case 'title':
        return sorted.sort((a, b) => a.titulo.localeCompare(b.titulo));

      case 'author':
        // Agrupa por autor - ordena pelo primeiro autor
        return sorted.sort((a, b) => {
          const authorA = a.autores[0] || '';
          const authorB = b.autores[0] || '';
          return authorA.localeCompare(authorB);
        });

      case 'year-asc':
        return sorted.sort((a, b) => a.ano - b.ano);

      case 'year-desc':
        return sorted.sort((a, b) => b.ano - a.ano);

      case 'relevance':
      default:
        // TODO: No futuro, implementar ordenação por relevância baseada em:
        // - Número de requisições/empréstimos do livro
        // - Popularidade/número de visualizações
        // - Rating/avaliações dos utilizadores
        // Por enquanto, mantém a ordem original (relevância do backend)
        return sorted;
    }
  };

  const sortedResults = getSortedResults();
  const totalPages = Math.ceil(sortedResults.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentResults = sortedResults.slice(startIndex, startIndex + itemsPerPage);

  /**
   * Translates database values to localized strings based on the current language.
   * Handles various field types including resource type, availability status, language, area, and location.
   * Case-insensitive matching supports both Portuguese and English database values.
   *
   * @param {string} value - The raw database value to translate
   * @param {'tipo' | 'disponibilidade' | 'idioma' | 'area' | 'localizacao'} type - The field type being translated
   * @returns {string} The translated value in the current language, or the original value if no translation exists
   *
   * @example
   * translateValue('book', 'tipo') // Returns translated "Livro" or "Book"
   * translateValue('disponivel', 'disponibilidade') // Returns "Disponível" or "Available"
   */
  const translateValue = (value: string, type: 'tipo' | 'disponibilidade' | 'idioma' | 'area' | 'localizacao'): string => {
    if (!value) return value;

    const translations: { [key: string]: { [key: string]: string } } = {
      tipo: {
        'book': t('1'),
        'article': t('type.article'),
        'thesis': t('type.thesis'),
        'ebook': t('type.ebook'),
        'document': t('type.document'),
        'livro': t('common.type'),
        'artigo': t('type.article'),
        'tese': t('type.thesis'),
        'documento': t('type.document'),
        'multimédia': 'Multimédia'
      },
      disponibilidade: {
        'disponivel': t('common.available'),
        'emprestado': t('common.borrowed'),
        'reservado': t('common.reserved'),
        'digital_only': t('common.digitalOnly'),
        'available': t('common.available'),
        'borrowed': t('common.borrowed'),
        'reserved': t('common.reserved'),
        'disponível': t('common.available'),
        'só digital': t('common.digitalOnly')
      },
      idioma: {
        'portuguese': t('language.portuguese'),
        'english': t('language.english'),
        'spanish': t('language.spanish'),
        'french': t('language.french'),
        'português': t('language.portuguese'),
        'inglês': t('language.english'),
        'espanhol': t('language.spanish'),
        'francês': t('language.french')
      },
      area: categoryTranslations,
      localizacao: {
        'library': t('common.library'),
        'physical': t('common.physical')
      }
    };

    return translations[type]?.[value.toLowerCase()] || value;
  };

  /**
   * Returns the appropriate Lucide icon component based on resource type.
   * Performs case-insensitive matching to handle different language variants.
   *
   * @param {string} type - The resource type (e.g., 'book', 'article', 'thesis')
   * @returns {React.ComponentType} A Lucide icon component matching the resource type
   *
   * @remarks
   * Supported types:
   * - Book/Livro → BookOpen icon
   * - Article/Artigo → FileText icon
   * - Thesis/Tese → GraduationCap icon
   * - Multimedia/Multimídia → Monitor icon
   * - Default → File icon
   */
  const getIcon = (type: string) => {
    // Normaliza para comparação case-insensitive
    const typeNormalized = type.toLowerCase();

    if (typeNormalized.includes('livro') || typeNormalized.includes('book')) {
      return BookOpen;
    }
    if (typeNormalized.includes('artigo') || typeNormalized.includes('article')) {
      return FileText;
    }
    if (typeNormalized.includes('tese') || typeNormalized.includes('thesis')) {
      return GraduationCap;
    }
    if (typeNormalized.includes('multim') || typeNormalized.includes('multimedia')) {
      return Monitor;
    }
    return File;
  };

  /**
   * Changes the current page and scrolls to the top of the results.
   * Announces the page change to screen readers for accessibility.
   *
   * @param {number} page - The page number to navigate to (1-based index)
   *
   * @sideEffects
   * - Updates currentPage state
   * - Announces page change to screen readers
   * - Scrolls to the top of the search results container with smooth behavior
   */
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    announce(`${t('action.page')} ${page} ${t('results.of')} ${totalPages}`);

    // Scroll to top of results with a small delay to ensure DOM update
    setTimeout(() => {
      const resultsContainer = document.getElementById('search-results');
      if (resultsContainer) {
        window.scrollTo({
          top: resultsContainer.offsetTop - 20,
          behavior: 'smooth'
        });
      }
    }, 0);
  };

  /**
   * Updates the sorting criteria for search results.
   * Announces the change to screen readers.
   *
   * @param {string} newSort - The new sort criterion (e.g., 'relevance', 'title', 'author', 'year-asc', 'year-desc')
   *
   * @sideEffects
   * - Updates sortBy state
   * - Announces sort change to screen readers
   */
  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    announce(`${t('results.sortChanged')} ${newSort}`);
  };

  /**
   * Switches between grid and list view modes for displaying results.
   * Announces the change to screen readers.
   *
   * @param {'grid' | 'list'} mode - The display mode to switch to
   *
   * @sideEffects
   * - Updates viewMode state
   * - Announces view mode change to screen readers with translated mode name
   */
  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    announce(`${t('results.viewModeChanged')} ${mode === 'grid' ? t('results.grid') : t('results.list')}`);
  };

  /**
   * Toggles a book's favorite status for the current user.
   * Adds the book to favorites if not already favorited, or removes it if it is.
   * Errors are handled internally by the FavoritesContext with toast notifications.
   *
   * @param {string} bookId - The unique identifier of the book
   * @param {string} title - The title of the book (used for user notifications)
   *
   * @sideEffects
   * - Calls addFavorite or removeFavorite from FavoritesContext
   * - May display toast notifications on success/error
   * - Logs errors to console
   */
  const handleToggleFavorite = async (bookId: string, title: string) => {
    try {
      if (isFavorite(bookId)) {
        await removeFavorite(bookId, title);
      } else {
        await addFavorite(bookId, title);
      }
    } catch (error) {
      // Errors are already handled by the FavoritesContext with toast notifications
      console.error('Error toggling favorite:', error);
    }
  };

  /**
   * Opens the citation modal for a specific book.
   * Sets the selected book and announces the modal opening to screen readers.
   *
   * @param {ResourceItem} book - The book resource to generate citations for
   *
   * @sideEffects
   * - Sets selectedBookForCitation state
   * - Opens citation modal by setting citationModalOpen to true
   * - Announces modal opening to screen readers
   */
  const handleOpenCitation = (book: ResourceItem) => {
    setSelectedBookForCitation(book);
    setCitationModalOpen(true);
    announce(t('citation.modalOpened'));
  };

  /**
   * Closes the citation modal and clears the selected book.
   *
   * @sideEffects
   * - Closes citation modal by setting citationModalOpen to false
   * - Clears selectedBookForCitation state
   */
  const handleCloseCitation = () => {
    setCitationModalOpen(false);
    setSelectedBookForCitation(null);
  };

  /**
   * Copies the book's detail page URL to the clipboard.
   * Uses modern Clipboard API with fallback to legacy execCommand for older browsers.
   * Displays success/error toast notifications and announces to screen readers.
   *
   * @param {string} bookId - The unique identifier of the book
   * @param {string} title - The title of the book (used for notifications)
   *
   * @sideEffects
   * - Copies URL to system clipboard
   * - Displays success or error toast notification
   * - Announces action to screen readers
   * - May create temporary textarea element in DOM (fallback method)
   *
   * @remarks
   * Constructs URL format: {origin}/livro/{bookId}
   * Fallback method creates and removes a temporary textarea for older browsers
   */
  const handleCopyLink = async (bookId: string, title: string) => {
    const bookUrl = `${window.location.origin}/livro/${bookId}`;

    try{
      // Tenta usar a API moderna de clipboard
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(bookUrl);
        toast.success(`${t('action.linkCopied') || 'Link copiado com sucesso'}!`);
        announce(`${t('action.linkCopied') || 'Link copiado'}: ${title}`);
      } else {
        // Fallback para navegadores mais antigos
        const textArea = document.createElement('textarea');
        textArea.value = bookUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
          const successful = document.execCommand('copy');
          document.body.removeChild(textArea);

          if (successful) {
            toast.success(`${t('action.linkCopied') || 'Link copiado com sucesso'}!`);
            announce(`${t('action.linkCopied') || 'Link copiado'}: ${title}`);
          } else {
            throw new Error('execCommand failed');
          }
        } catch (execErr) {
          document.body.removeChild(textArea);
          throw execErr;
        }
      }
    } catch (err) {
      console.error('Failed to copy link:', err);
      toast.error(t('action.linkCopyFailed') || 'Erro ao copiar link. Por favor, copie manualmente.');
      announce(t('action.linkCopyFailed') || 'Erro ao copiar link');
    }
  };

  return (
    <div id="search-results" className="search-results">
      {/* Results Header */}
      <div className="flex flex-col space-y-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
            {query ? (
              <>
                {t('results.searchResultsFor')}{' '}
                <span className="text-isla-primary dark:text-isla-accent">"{query}"</span>
              </>
            ) : (
              t('results.generalCatalog')
            )}
          </h1>
          <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
            {results.length} {results.length === 1 ? t('results.resourceFound') : t('results.resourcesFound')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          {/* Sort Controls */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary">
              {t('results.sortBy')}:
            </span>
            <div className="min-w-[200px]">
              <CustomSelect
                id="sort-select"
                label={t('results.sortBy')}
                value={sortBy}
                options={sortOptions}
                onChange={(value) => handleSortChange(value)}
                showLabel={false}
              />
            </div>
          </div>

          {/* View Mode Toggle - Hidden on Mobile */}
          <div className="hidden md:flex items-center border border-gray-300 dark:border-dark-border rounded-md overflow-hidden">
            <button
              onClick={() => handleViewModeChange('list')}
              className={`p-2 transition-colors ${viewMode === 'list'
                ? 'bg-isla-primary text-white'
                : 'bg-white dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary/80'
                }`}
              aria-label="Visualização em lista"
              aria-pressed={viewMode === 'list'}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => handleViewModeChange('grid')}
              className={`p-2 transition-colors ${viewMode === 'grid'
                ? 'bg-isla-primary text-white'
                : 'bg-white dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary/80'
                }`}
              aria-label="Visualização em grade"
              aria-pressed={viewMode === 'grid'}
            >
              <Grid size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className={`results-container ${viewMode === 'grid' && 'hidden md:grid md:grid-cols-2 md:gap-6'} ${viewMode === 'list' ? 'space-y-6' : ''}`}>
        {currentResults.map((item) => {
          const Icon = getIcon(item.tipo);

          return (
            <article
              key={item.id}
              className="result-item bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6 hover:shadow-md dark:hover:shadow-dark transition-shadow focus-within:ring-2 focus-within:ring-isla-primary cursor-pointer"
              aria-labelledby={`result-title-${item.id}`}
              onClick={() => onViewDetails?.(item.id)}
            >
              {/* Mobile Layout - Horizontal */}
              <div className="flex items-start space-x-3 md:hidden">
                <div className="flex-shrink-0">
                  {item.imagens && item.imagens.length > 0 ? (
                    <img
                      src={item.imagens[0]}
                      alt={item.titulo}
                      className="w-16 h-24 object-cover rounded-md shadow-sm"
                      width="64"
                      height="96"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const parent = (e.target as HTMLImageElement).parentElement;
                        if (parent) {
                          parent.innerHTML = `<div class="w-16 h-24 bg-isla-primary rounded-md flex items-center justify-center shadow-sm"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-white"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg></div>`;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-16 h-24 bg-isla-primary rounded-md flex items-center justify-center shadow-sm">
                      <Icon size={24} className="text-white" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                  <div>
                    <h2 id={`result-title-${item.id}`} className="text-sm font-semibold text-gray-900 dark:text-dark-text mb-1.5 line-clamp-2 leading-tight">
                      {item.titulo}
                    </h2>

                    <div id={`result-meta-${item.id}`} className="text-xs text-gray-600 dark:text-dark-text-secondary space-y-1 mb-2">
                      {(item as any).codigo && <p><strong>Código:</strong> {(item as any).codigo}</p>}
                      <p className="line-clamp-1"><strong>{t('common.authors')}:</strong> {item.autores.join(', ')}</p>
                      <p className="truncate"><strong>{t('common.year')}:</strong> {item.ano} | <strong>{t('common.area')}:</strong> {translateValue(item.area, 'area')}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-1">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] sm:text-xs font-semibold whitespace-nowrap ${
                      item.stock !== undefined && item.stock > 0
                        ? 'text-green-800 bg-green-100 dark:text-green-200 dark:bg-green-900/40'
                        : 'text-red-800 bg-red-100 dark:text-red-200 dark:bg-red-900/40'
                    }`}>
                      {item.stock !== undefined && item.stock > 0
                        ? `${t('common.available')} (${item.stock})`
                        : t('common.unavailable') || 'Indisponível'}
                    </span>

                    {/* Botões com alvos de toque aumentados para Mobile */}
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleFavorite(item.id, item.titulo)}
                        className={`p-2 transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary rounded-full min-h-[36px] min-w-[36px] flex items-center justify-center ${
                          isFavorite(item.id)
                            ? 'text-red-500 hover:text-red-600'
                            : 'text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent'
                        }`}
                        aria-label={`${isFavorite(item.id) ? t('action.removeFromFavorites') : t('action.addToFavorites')} ${item.titulo}`}
                      >
                        <Heart size={16} fill={isFavorite(item.id) ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        onClick={() => handleCopyLink(item.id, item.titulo)}
                        className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded-full min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
                        aria-label={`${t('action.copyLink') || 'Copiar link'} ${item.titulo}`}
                      >
                        <LinkIcon size={16} />
                      </button>
                      <button
                        onClick={() => handleOpenCitation(item)}
                        className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded-full min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
                        aria-label={`${t('action.cite')} ${item.titulo}`}
                      >
                        <Quote size={16} />
                      </button>
                      {item.formatosDisponiveis.includes('PDF') && (
                        <button
                          className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded-full min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
                          aria-label={`${t('action.downloadPDF')} ${item.titulo}`}
                        >
                          <Download size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop Layout - Original */}
              <div className="hidden md:flex items-start space-x-4">
                <div className="flex-shrink-0">
                  {item.imagens && item.imagens.length > 0 ? (
                    <img
                      src={item.imagens[0]}
                      alt={item.titulo}
                      className="w-24 h-32 object-cover rounded-lg shadow-lg hover:shadow-xl transition-shadow"
                      width="96"
                      height="128"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const parent = (e.target as HTMLImageElement).parentElement;
                        if (parent) {
                          parent.innerHTML = `<div class="w-24 h-32 bg-isla-primary rounded-lg flex items-center justify-center shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-white"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg></div>`;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-24 h-32 bg-isla-primary rounded-lg flex items-center justify-center shadow-lg">
                      <Icon size={36} className="text-white" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h2 id={`result-title-${item.id}-desktop`} className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-2">
                    {item.titulo}
                  </h2>

                  <div id={`result-meta-${item.id}-desktop`} className="text-sm text-gray-600 dark:text-dark-text-secondary space-y-1">
                    {(item as any).codigo && <p><strong>Código:</strong> {(item as any).codigo}</p>}
                    <p><strong>{t('common.authors')}:</strong> {item.autores.join(', ')}</p>
                    <p><strong>{t('common.year')}:</strong> {item.ano} | <strong>{t('common.area')}:</strong> {translateValue(item.area, 'area')}</p>
                    <p><strong>{t('common.language')}:</strong> {translateValue(item.idioma, 'idioma')}</p>
                  </div>

                  <p className="text-sm text-gray-700 dark:text-dark-text-secondary mt-3 line-clamp-3">
                    {item.resumo || t('common.noSummary')}
                  </p>

                  <div className="flex items-center justify-between mt-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      item.stock !== undefined && item.stock > 0
                        ? 'text-green-800 bg-green-50 dark:text-green-300 dark:bg-green-900/30'
                        : 'text-red-800 bg-red-50 dark:text-red-300 dark:bg-red-900/30'
                    }`}>
                      {item.stock !== undefined && item.stock > 0
                        ? `${t('common.available')} (${item.stock})`
                        : t('common.unavailable') || 'Indisponível'}
                    </span>

                    <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleFavorite(item.id, item.titulo)}
                        className={`p-2 transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary rounded ${
                          isFavorite(item.id)
                            ? 'text-red-500 hover:text-red-600'
                            : 'text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent'
                        }`}
                        aria-label={`${isFavorite(item.id) ? t('action.removeFromFavorites') : t('action.addToFavorites')} ${item.titulo}`}
                      >
                        <Heart size={16} fill={isFavorite(item.id) ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        onClick={() => handleCopyLink(item.id, item.titulo)}
                        className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`${t('action.copyLink') || 'Copiar link'} ${item.titulo}`}
                      >
                        <LinkIcon size={16} />
                      </button>
                      <button
                        onClick={() => handleOpenCitation(item)}
                        className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`${t('action.cite')} ${item.titulo}`}
                      >
                        <Quote size={16} />
                      </button>
                      {item.formatosDisponiveis.includes('PDF') && (
                        <button
                          className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                          aria-label={`${t('action.downloadPDF')} ${item.titulo}`}
                        >
                          <Download size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* No Results */}
      {results.length === 0 && (
        <div className="text-center py-12">
          <BookOpen size={48} className="mx-auto text-gray-400 dark:text-dark-text-muted mb-4" />
          <h2 className="text-lg font-medium text-gray-900 dark:text-dark-text mb-2">{t('results.noResultsFound')}</h2>
          <p className="text-gray-600 dark:text-dark-text-secondary">
            {t('results.noResultsFoundDesc')}
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          className="mt-8 flex flex-col items-center gap-3"
          aria-label="Navegação de páginas"
        >
          {/* Container dos Botões */}
          <div className="flex items-center justify-center gap-2">
            
            {/* Botão Anterior */}
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 dark:border-dark-border transition-colors ${
                currentPage === 1
                  ? 'cursor-not-allowed opacity-50 bg-gray-50 dark:bg-dark-bg-tertiary text-gray-400'
                  : 'bg-white dark:bg-dark-bg-secondary text-gray-700 dark:text-dark-text hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary hover:border-isla-primary dark:hover:border-isla-accent'
              }`}
              aria-label={t('action.previousPage')}
            >
              <ChevronLeft size={20} />
            </button>

            {/* Números das Páginas */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                // Lógica simples para mostrar páginas próximas se houver muitas
                // (Podes manter a tua lógica original de loop se preferires, aqui ajustei o estilo)
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    aria-current={currentPage === page ? 'page' : undefined}
                    aria-label={`${t('action.page')} ${page}`}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg text-sm font-medium transition-all ${
                      currentPage === page
                        ? 'bg-isla-primary text-white shadow-md transform scale-105'
                        : 'bg-white dark:bg-dark-bg-secondary text-gray-700 dark:text-dark-text border border-transparent hover:border-gray-200 dark:hover:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
            </div>

            {/* Botão Próximo */}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 dark:border-dark-border transition-colors ${
                currentPage === totalPages
                  ? 'cursor-not-allowed opacity-50 bg-gray-50 dark:bg-dark-bg-tertiary text-gray-400'
                  : 'bg-white dark:bg-dark-bg-secondary text-gray-700 dark:text-dark-text hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary hover:border-isla-primary dark:hover:border-isla-accent'
              }`}
              aria-label={t('action.nextPage')}
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Texto Informativo */}
          <span className="text-xs font-medium text-gray-500 dark:text-dark-text-secondary">
            {t('action.page')} {currentPage} {t('results.of')} {totalPages}
          </span>
        </nav>
      )}

      {/* Citation Modal */}
      {selectedBookForCitation && (
        <CitationModal
          isOpen={citationModalOpen}
          onClose={handleCloseCitation}
          book={selectedBookForCitation}
          announce={announce}
        />
      )}
    </div>
  );
};