import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { SearchFilters } from '../components/SearchFilters';
import { ResourceItem } from '../types/library';
import { useLanguageRefetch } from '../hooks/useLanguageRefetch';
import { useLanguage } from '../contexts/LanguageContext';
import api from '../services/api';

// SearchResults is large and not needed until API data arrives (page starts with isLoading: true).
// Lazy-loading removes it from the critical entry bundle; the chunk fetches in the background
// during the API call and is ready by the time results are available.
const SearchResults = lazy(() => import('../components/SearchResults').then(m => ({ default: m.SearchResults })));

interface CatalogoContext {
  user: any;
  announce: (message: string) => void;
}

export const CatalogoPage: React.FC = () => {
  const { user, announce } = useOutletContext<CatalogoContext>();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [selectedFilters, setSelectedFilters] = useState({
    area: '',
    type: '',
    availability: '',
    language: '',
    year: ''
  });
  const [categoryOriginalMap, setCategoryOriginalMap] = useState<Record<string, string>>({});
  const [searchResults, setSearchResults] = useState<ResourceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Get search query from URL
  const urlParams = new URLSearchParams(window.location.search);
  const searchQuery = urlParams.get('q') || '';

  // Fetch books from API (will refetch when language changes)
  const fetchBooks = useCallback(async () => {
    // Cancel previous request if exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    setIsLoading(true);

    try {
      // Use lightweight catalog endpoint - optimized for initial page load
      // Excludes heavy fields (resumo) to reduce bandwidth on slow networks
      const data = await api.get<any>('/books/catalog');

      if (data) {

          // Transform backend data to frontend format
          const transformedResults = data.data.map((item: any) => {
            const tipoMap: { [key: string]: string } = {
              'book': 'Livro',
              'article': 'Artigo',
              'thesis': 'Tese',
              'multimedia': 'Multimédia'
            };

            const idiomaMap: { [key: string]: string } = {
              'Português': 'Português',
              'português': 'Português',
              'Portuguese': 'Português',
              'portuguese': 'Português',
              'Inglês': 'Inglês',
              'inglês': 'Inglês',
              'English': 'Inglês',
              'english': 'Inglês',
              'Espanhol': 'Espanhol',
              'espanhol': 'Espanhol',
              'Spanish': 'Espanhol',
              'spanish': 'Espanhol'
            };

            const dispMap: { [key: string]: string } = {
              'disponivel': 'Disponível',
              'available': 'Disponível',
              'emprestado': 'Emprestado',
              'borrowed': 'Emprestado',
              'reservado': 'Reservado',
              'reserved': 'Reservado',
              'digital_only': 'Só Digital'
            };

            let imagens: string[] = [];
            if (item.imagens) {
              if (typeof item.imagens === 'string') {
                try {
                  imagens = JSON.parse(item.imagens);
                } catch {
                  imagens = [];
                }
              } else if (Array.isArray(item.imagens)) {
                imagens = item.imagens;
              }
            }

            return {
              id: item.id.toString(),
              tipo: tipoMap[item.tipo] || 'Documento',
              titulo: item.titulo, // Already translated by backend
              autores: item.autores ? (Array.isArray(item.autores) ? item.autores : item.autores.split(',').map((a: string) => a.trim())) : [],
              ano: item.ano,
              area: item.categorias || 'Geral', // Already translated by backend
              idioma: idiomaMap[item.idioma] || item.idioma || 'Português',
              disponibilidade: dispMap[item.disponibilidade_status] || 'Disponível',
              localizacao: 'Biblioteca',
              resumo: item.resumo || '', // Already translated by backend
              palavrasChave: [],
              formatosDisponiveis: ['Físico'],
              avaliacaoAcessibilidade: 'N/A',
              stock: item.stock !== undefined ? item.stock : 0,
              imagens: imagens
            };
          });

          setSearchResults(transformedResults);
          announce(`${transformedResults.length} ${t('results.found')}`);
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
      }
    } finally {
      setIsLoading(false);
    }
  }, []); // announce should be stable from context

  // ✅ Refetch books when language changes
  useLanguageRefetch(fetchBooks);

  // Defer initial fetch to after render to avoid blocking critical path
  useEffect(() => {
    // Use setTimeout to defer to next macrotask, allowing page to render first
    const timeoutId = setTimeout(() => {
      fetchBooks();
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchBooks]);

  // Build translated → original-Portuguese map so area navigation uses the correct URL slug
  useEffect(() => {
    api.get<any>(`/categories?lang=${language}`)
      .then((data) => {
        const raw = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        const map: Record<string, string> = {};
        for (const cat of raw) {
          const translated = (cat?.nome || cat?.name || '').trim();
          const original = (cat?.nome_original || translated).trim();
          if (translated) map[translated] = original;
        }
        setCategoryOriginalMap(map);
      })
      .catch(() => {});
  }, [language]);

  const handleSetSelectedFilters = (newFilters: typeof selectedFilters) => {
    if (newFilters.area) {
      const originalName = categoryOriginalMap[newFilters.area] ?? newFilters.area;
      navigate(`/area/${encodeURIComponent(originalName)}`);
      return;
    }
    setSelectedFilters(newFilters);
  };

  const handleViewDetails = (bookId: string) => {
    navigate(`/livro/${bookId}`);
  };

  // Filter results based on selected filters and search query
  const filteredResults = searchResults.filter((item) => {
    // Search query filter - search in title, authors, area, and summary
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = item.titulo.toLowerCase().includes(query);
      const matchesAuthors = item.autores.some(author => author.toLowerCase().includes(query));
      const matchesArea = item.area.toLowerCase().includes(query);
      const matchesSummary = item.resumo?.toLowerCase().includes(query) || false;

      if (!matchesTitle && !matchesAuthors && !matchesArea && !matchesSummary) {
        return false;
      }
    }

    // Area filter
    if (selectedFilters.area && item.area !== selectedFilters.area) {
      return false;
    }

    // Type filter
    if (selectedFilters.type && item.tipo !== selectedFilters.type) {
      return false;
    }

    // Availability filter
    if (selectedFilters.availability && item.disponibilidade !== selectedFilters.availability) {
      return false;
    }

    // Language filter
    if (selectedFilters.language && item.idioma !== selectedFilters.language) {
      return false;
    }

    // Year filter (year range format: "2020-2025")
    if (selectedFilters.year) {
      const [startYear, endYear] = selectedFilters.year.split('-').map(Number);
      if (item.ano < startYear || item.ano > endYear) {
        return false;
      }
    }

    return true;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <SearchFilters
            selectedFilters={selectedFilters}
            setSelectedFilters={handleSetSelectedFilters}
            announce={announce}
            user={user}
          />
        </aside>

        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-isla-primary mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-dark-text-secondary">A carregar...</p>
              </div>
            </div>
          ) : (
            <Suspense fallback={
              <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-isla-primary"></div>
              </div>
            }>
              <SearchResults
                results={filteredResults}
                query={searchQuery}
                announce={announce}
                onViewDetails={handleViewDetails}
              />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
};
