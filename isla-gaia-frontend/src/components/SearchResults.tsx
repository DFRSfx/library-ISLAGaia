import { useState } from 'react';
import {
  BookOpen,
  FileText,
  GraduationCap,
  Monitor,
  File,
  Download,
  Heart,
  Share2,
  Quote,
  ChevronLeft,
  ChevronRight,
  Grid,
  List,
  Link as LinkIcon
} from 'lucide-react';
import { ResourceItem } from '../types/library';
import { useLanguage } from '../contexts/LanguageContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { CitationModal } from './CitationModal';
import { useToast } from '../hooks/useToast';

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
  const { t } = useLanguage();
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const toast = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [sortBy, setSortBy] = useState('relevance');
  const [citationModalOpen, setCitationModalOpen] = useState(false);
  const [selectedBookForCitation, setSelectedBookForCitation] = useState<ResourceItem | null>(null);
  const itemsPerPage = 10;

  // Função para ordenar os resultados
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

  // Helper function to translate raw values from the database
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
      area: {
        'general': t('category.geral'),
        'geral': t('category.geral'),
        'gestão e economia': t('nav.management'),
        'tecnologia e multimédia': t('nav.technology'),
        'turismo e hotelaria': t('nav.tourism'),
        'comunicação': t('nav.communication'),
        'multidisciplinar': t('category.multidisciplinar'),
        'direito': t('category.direito'),
        'ficção': t('category.ficcao'),
        'literatura portuguesa': t('category.literatura portuguesa'),
        'poesia': t('category.poesia'),
        'programação': t('category.programacao'),
        'tecnologia': t('category.tecnologia')
      },
      localizacao: {
        'library': t('common.library'),
        'physical': t('common.physical')
      }
    };

    return translations[type]?.[value.toLowerCase()] || value;
  };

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

  const getAvailabilityColor = (availability: string) => {
    // Normaliza o texto para comparação (remove acentos e converte para lowercase)
    const normalize = (str: string) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const normalizedAvailability = normalize(availability);

    // Verifica por palavras-chave ao invés de strings exatas
    if (normalizedAvailability.includes('disponivel') || normalizedAvailability.includes('available')) {
      return 'text-green-800 bg-green-50 dark:text-green-300 dark:bg-green-900/30';
    }
    if (normalizedAvailability.includes('emprestado') || normalizedAvailability.includes('borrowed')) {
      return 'text-red-800 bg-red-50 dark:text-red-300 dark:bg-red-900/30';
    }
    if (normalizedAvailability.includes('digital')) {
      return 'text-blue-800 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/30';
    }
    if (normalizedAvailability.includes('reservado') || normalizedAvailability.includes('reserved')) {
      return 'text-yellow-800 bg-yellow-50 dark:text-yellow-300 dark:bg-yellow-900/30';
    }
    return 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-800';
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    announce(`${t('action.page')} ${page} ${t('results.of')} ${totalPages}`);

    // Scroll to top of results
    const resultsContainer = document.getElementById('search-results');
    resultsContainer?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    announce(`${t('results.sortChanged')} ${newSort}`);
  };

  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    announce(`${t('results.viewModeChanged')} ${mode === 'grid' ? t('results.grid') : t('results.list')}`);
  };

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

  const handleOpenCitation = (book: ResourceItem) => {
    setSelectedBookForCitation(book);
    setCitationModalOpen(true);
    announce(t('citation.modalOpened'));
  };

  const handleCloseCitation = () => {
    setCitationModalOpen(false);
    setSelectedBookForCitation(null);
  };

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
            {query ? `${t('results.found').split(' ')[0]} ${query}` : t('results.generalCatalog')}
          </h1>
          <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
            {results.length} {results.length === 1 ? t('results.resourceFound') : t('results.resourcesFound')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          {/* Sort Controls */}
          <div className="flex items-center space-x-2">
            <label htmlFor="sort-select" className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary">
              {t('results.sortBy')}:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="px-3 py-1 text-sm border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary"
            >
              <option value="relevance">{t('results.relevance')}</option>
              <option value="title">{t('common.title')}</option>
              <option value="author">{t('results.author')}</option>
              <option value="year-desc">{t('results.yearDesc')}</option>
              <option value="year-asc">{t('results.yearAsc')}</option>
            </select>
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
              className="result-item bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6 hover:shadow-md dark:hover:shadow-dark transition-all focus-within:ring-2 focus-within:ring-isla-primary cursor-pointer"
              aria-labelledby={`result-title-${item.id}`}
              onClick={() => onViewDetails?.(item.id)}
            >
              {/* Mobile Layout - Horizontal */}
              <div className="flex items-start space-x-4 md:hidden">
                <div className="flex-shrink-0">
                  {item.imagens && item.imagens.length > 0 ? (
                    <img
                      src={item.imagens[0]}
                      alt={item.titulo}
                      className="w-16 h-24 object-cover rounded-lg shadow-md"
                      onError={(e) => {
                        const parent = (e.target as HTMLImageElement).parentElement;
                        if (parent) {
                          parent.innerHTML = `<div class="w-16 h-24 bg-isla-primary rounded-lg flex items-center justify-center shadow-md"><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-white"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg></div>`;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-16 h-24 bg-isla-primary rounded-lg flex items-center justify-center shadow-md">
                      <Icon size={28} className="text-white" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h2 id={`result-title-${item.id}`} className="text-base font-semibold text-gray-900 dark:text-dark-text mb-2 line-clamp-2">
                    {item.titulo}
                  </h2>

                  <div id={`result-meta-${item.id}`} className="text-xs text-gray-600 dark:text-dark-text-secondary space-y-1 mb-2">
                    {(item as any).codigo && <p><strong>Código:</strong> {(item as any).codigo}</p>}
                    <p><strong>{t('common.authors')}:</strong> {item.autores.join(', ')}</p>
                    <p><strong>{t('common.year')}:</strong> {item.ano} | <strong>{t('common.area')}:</strong> {translateValue(item.area, 'area')}</p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold ${
                      item.stock !== undefined && item.stock > 0
                        ? 'text-green-800 bg-green-100 dark:text-green-200 dark:bg-green-900/40'
                        : 'text-red-800 bg-red-100 dark:text-red-200 dark:bg-red-900/40'
                    }`}>
                      {item.stock !== undefined && item.stock > 0
                        ? `${t('common.available')} (${item.stock})`
                        : t('common.unavailable') || 'Indisponível'}
                    </span>

                    <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleFavorite(item.id, item.titulo)}
                        className={`p-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary rounded ${
                          isFavorite(item.id)
                            ? 'text-red-500 hover:text-red-600'
                            : 'text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent'
                        }`}
                        aria-label={`${isFavorite(item.id) ? t('action.removeFromFavorites') : t('action.addToFavorites')} ${item.titulo}`}
                      >
                        <Heart size={14} fill={isFavorite(item.id) ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        onClick={() => handleCopyLink(item.id, item.titulo)}
                        className="p-1.5 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`${t('action.copyLink') || 'Copiar link'} ${item.titulo}`}
                      >
                        <LinkIcon size={14} />
                      </button>
                      <button
                        onClick={() => handleOpenCitation(item)}
                        className="p-1.5 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`${t('action.cite')} ${item.titulo}`}
                      >
                        <Quote size={14} />
                      </button>
                      {item.formatosDisponiveis.includes('PDF') && (
                        <button
                          className="p-1.5 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                          aria-label={`${t('action.downloadPDF')} ${item.titulo}`}
                        >
                          <Download size={14} />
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
          <h2 className="text-lg font-medium text-gray-900 dark:text-dark-text mb-2">Nenhum resultado encontrado</h2>
          <p className="text-gray-600 dark:text-dark-text-secondary">
            Tente ajustar os filtros ou termo de pesquisa.
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          className="pagination mt-8 flex flex-col items-center space-y-4 md:flex-row md:justify-center md:space-y-0"
          aria-label="Navegação de páginas"
        >
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-2 text-gray-500 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
              aria-label={t('action.previousPage')}
            >
              <ChevronLeft size={16} />
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const page = i + 1;
              return (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-2 text-sm font-medium rounded transition-colors ${currentPage === page
                    ? 'bg-isla-primary text-white'
                    : 'text-gray-700 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent focus:text-isla-primary dark:focus:text-isla-accent'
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
              <ChevronRight size={16} />
            </button>
          </div>

          <p className="text-sm text-gray-600 dark:text-dark-text-secondary md:ml-4">
            {t('action.page')} {currentPage} {t('results.of')} {totalPages}
          </p>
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