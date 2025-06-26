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
      case 'Disponível': return 'text-green-600 bg-green-50';
      case 'Emprestado': return 'text-red-600 bg-red-50';
      case 'Só Digital': return 'text-blue-600 bg-blue-50';
      case 'Reservado': return 'text-yellow-600 bg-yellow-50';
      default: return 'text-gray-600 bg-gray-50';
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            {query ? `Resultados para "${query}"` : 'Catálogo Geral'}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {results.length} recursos encontrados
          </p>
        </div>

        <div className="flex items-center space-x-4">
          {/* Sort Controls */}
          <div className="flex items-center space-x-2">
            <label htmlFor="sort-select" className="text-sm font-medium text-gray-700">
              Ordenar por:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-isla-gold"
            >
              <option value="relevance">Relevância</option>
              <option value="title">Título</option>
              <option value="author">Autor</option>
              <option value="year">Ano</option>
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center border border-gray-300 rounded-md overflow-hidden">
            <button
              onClick={() => handleViewModeChange('list')}
              className={`p-2 ${viewMode === 'list' ? 'bg-isla-blue text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              aria-label="Visualização em lista"
              aria-pressed={viewMode === 'list'}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => handleViewModeChange('grid')}
              className={`p-2 ${viewMode === 'grid' ? 'bg-isla-blue text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              aria-label="Visualização em grade"
              aria-pressed={viewMode === 'grid'}
            >
              <Grid size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className={`results-container ${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : 'space-y-6'}`}>
        {currentResults.map((item, index) => {
          const Icon = getIcon(item.tipo);
          
          return (
            <article
              key={item.id}
              className="result-item bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow focus-within:ring-2 focus-within:ring-isla-gold"
              aria-labelledby={`result-title-${item.id}`}
            >
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-isla-light rounded-lg flex items-center justify-center">
                    <Icon size={24} className="text-white" aria-hidden="true" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 id={`result-title-${item.id}`} className="text-lg font-semibold text-gray-900 mb-2">
                    <a 
                      href="#" 
                      className="hover:text-isla-blue focus:text-isla-blue focus:outline-none"
                      aria-describedby={`result-meta-${item.id}`}
                    >
                      {item.titulo}
                    </a>
                  </h3>

                  <div id={`result-meta-${item.id}`} className="text-sm text-gray-600 space-y-1">
                    <p><strong>Autores:</strong> {item.autores.join(', ')}</p>
                    <p><strong>Ano:</strong> {item.ano} | <strong>Área:</strong> {item.area}</p>
                    <p><strong>Idioma:</strong> {item.idioma}</p>
                  </div>

                  <p className="text-sm text-gray-700 mt-3 line-clamp-3">
                    {item.resumo}
                  </p>

                  <div className="flex items-center justify-between mt-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getAvailabilityColor(item.disponibilidade)}`}>
                      {item.disponibilidade}
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        className="p-2 text-gray-400 hover:text-isla-blue focus:outline-none focus:ring-2 focus:ring-isla-gold rounded"
                        aria-label={`Adicionar ${item.titulo} aos favoritos`}
                      >
                        <Heart size={16} />
                      </button>
                      <button
                        className="p-2 text-gray-400 hover:text-isla-blue focus:outline-none focus:ring-2 focus:ring-isla-gold rounded"
                        aria-label={`Partilhar ${item.titulo}`}
                      >
                        <Share2 size={16} />
                      </button>
                      <button
                        className="p-2 text-gray-400 hover:text-isla-blue focus:outline-none focus:ring-2 focus:ring-isla-gold rounded"
                        aria-label={`Citar ${item.titulo}`}
                      >
                        <Quote size={16} />
                      </button>
                      {item.formatosDisponiveis.includes('PDF') && (
                        <button
                          className="p-2 text-gray-400 hover:text-isla-blue focus:outline-none focus:ring-2 focus:ring-isla-gold rounded"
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

      {/* Pagination */}
      {totalPages > 1 && (
        <nav 
          className="pagination mt-8 flex items-center justify-center"
          aria-label="Navegação de páginas"
        >
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-2 text-gray-500 hover:text-isla-blue disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-isla-gold rounded"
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
                  className={`px-3 py-2 text-sm font-medium rounded ${
                    currentPage === page
                      ? 'bg-isla-blue text-white'
                      : 'text-gray-700 hover:text-isla-blue focus:text-isla-blue'
                  } focus:outline-none focus:ring-2 focus:ring-isla-gold`}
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
              className="p-2 text-gray-500 hover:text-isla-blue disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-isla-gold rounded"
              aria-label="Próxima página"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <p className="text-sm text-gray-600 ml-4">
            Página {currentPage} de {totalPages}
          </p>
        </nav>
      )}
    </div>
  );
};