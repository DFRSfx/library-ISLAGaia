import React, { useState } from 'react';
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
  List
} from 'lucide-react';
import { ResourceItem } from '../types/library';

interface SearchResultsProps {
  results: ResourceItem[];
  query: string;
  announce: (message: string) => void;
}

export const SearchResults: React.FC<SearchResultsProps> = ({
  results,
  query,
  announce
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [sortBy, setSortBy] = useState('relevance');
  const itemsPerPage = 10;

  const totalPages = Math.ceil(results.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentResults = results.slice(startIndex, startIndex + itemsPerPage);

  const getIcon = (type: string) => {
    switch (type) {
      case 'Livro': return BookOpen;
      case 'Artigo': return FileText;
      case 'Tese': return GraduationCap;
      case 'Multimédia': return Monitor;
      default: return File;
    }
  };

  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case 'Disponível': return 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20';
      case 'Emprestado': return 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20';
      case 'Só Digital': return 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/20';
      case 'Reservado': return 'text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-900/20';
      default: return 'text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800';
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    announce(`Página ${page} de ${totalPages}`);

    // Scroll to top of results
    const resultsContainer = document.getElementById('search-results');
    resultsContainer?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    announce(`Ordenação alterada para ${newSort}`);
  };

  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    announce(`Modo de visualização alterado para ${mode === 'grid' ? 'grade' : 'lista'}`);
  };

  return (
    <div id="search-results" className="search-results">
      {/* Results Header */}
      <div className="flex flex-col space-y-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text">
            {query ? `Resultados para "${query}"` : 'Catálogo Geral'}
          </h2>
          <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
            {results.length} recursos encontrados
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          {/* Sort Controls */}
          <div className="flex items-center space-x-2">
            <label htmlFor="sort-select" className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary">
              Ordenar por:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="px-3 py-1 text-sm border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary"
            >
              <option value="relevance">Relevância</option>
              <option value="title">Título</option>
              <option value="author">Autor</option>
              <option value="year">Ano</option>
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
        {currentResults.map((item, index) => {
          const Icon = getIcon(item.tipo);

          return (
            <article
              key={item.id}
              className="result-item bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6 hover:shadow-md dark:hover:shadow-dark transition-all focus-within:ring-2 focus-within:ring-isla-primary"
              aria-labelledby={`result-title-${item.id}`}
            >
              {/* Mobile Layout - Horizontal */}
              <div className="flex items-start space-x-4 md:hidden">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-isla-primary rounded-lg flex items-center justify-center">
                    <Icon size={20} className="text-white" aria-hidden="true" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 id={`result-title-${item.id}`} className="text-base font-semibold text-gray-900 dark:text-dark-text mb-2 line-clamp-2">
                    <a
                      href="#"
                      className="hover:text-isla-primary dark:hover:text-isla-accent focus:text-isla-primary dark:focus:text-isla-accent focus:outline-none transition-colors"
                      aria-describedby={`result-meta-${item.id}`}
                    >
                      {item.titulo}
                    </a>
                  </h3>

                  <div id={`result-meta-${item.id}`} className="text-xs text-gray-600 dark:text-dark-text-secondary space-y-1 mb-2">
                    <p><strong>Autores:</strong> {item.autores.join(', ')}</p>
                    <p><strong>Ano:</strong> {item.ano} | <strong>Área:</strong> {item.area}</p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getAvailabilityColor(item.disponibilidade)}`}>
                      {item.disponibilidade}
                    </span>

                    <div className="flex items-center space-x-1">
                      <button
                        className="p-1.5 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`Adicionar ${item.titulo} aos favoritos`}
                      >
                        <Heart size={14} />
                      </button>
                      <button
                        className="p-1.5 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`Partilhar ${item.titulo}`}
                      >
                        <Share2 size={14} />
                      </button>
                      <button
                        className="p-1.5 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`Citar ${item.titulo}`}
                      >
                        <Quote size={14} />
                      </button>
                      {item.formatosDisponiveis.includes('PDF') && (
                        <button
                          className="p-1.5 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                          aria-label={`Descarregar ${item.titulo} em PDF`}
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
                  <div className="w-12 h-12 bg-isla-primary rounded-lg flex items-center justify-center">
                    <Icon size={24} className="text-white" aria-hidden="true" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 id={`result-title-${item.id}-desktop`} className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-2">
                    <a
                      href="#"
                      className="hover:text-isla-primary dark:hover:text-isla-accent focus:text-isla-primary dark:focus:text-isla-accent focus:outline-none transition-colors"
                      aria-describedby={`result-meta-${item.id}-desktop`}
                    >
                      {item.titulo}
                    </a>
                  </h3>

                  <div id={`result-meta-${item.id}-desktop`} className="text-sm text-gray-600 dark:text-dark-text-secondary space-y-1">
                    <p><strong>Autores:</strong> {item.autores.join(', ')}</p>
                    <p><strong>Ano:</strong> {item.ano} | <strong>Área:</strong> {item.area}</p>
                    <p><strong>Idioma:</strong> {item.idioma}</p>
                  </div>

                  <p className="text-sm text-gray-700 dark:text-dark-text-secondary mt-3 line-clamp-3">
                    {item.resumo}
                  </p>

                  <div className="flex items-center justify-between mt-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getAvailabilityColor(item.disponibilidade)}`}>
                      {item.disponibilidade}
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`Adicionar ${item.titulo} aos favoritos`}
                      >
                        <Heart size={16} />
                      </button>
                      <button
                        className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`Partilhar ${item.titulo}`}
                      >
                        <Share2 size={16} />
                      </button>
                      <button
                        className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                        aria-label={`Citar ${item.titulo}`}
                      >
                        <Quote size={16} />
                      </button>
                      {item.formatosDisponiveis.includes('PDF') && (
                        <button
                          className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                          aria-label={`Descarregar ${item.titulo} em PDF`}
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
          <h3 className="text-lg font-medium text-gray-900 dark:text-dark-text mb-2">Nenhum resultado encontrado</h3>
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
              aria-label="Página anterior"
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
                  aria-label={`Página ${page}`}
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
              aria-label="Próxima página"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <p className="text-sm text-gray-600 dark:text-dark-text-secondary md:ml-4">
            Página {currentPage} de {totalPages}
          </p>
        </nav>
      )}
    </div>
  );
};