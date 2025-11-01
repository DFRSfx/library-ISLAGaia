import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { SearchFilters } from '../components/SearchFilters';
import { SearchResults } from '../components/SearchResults';
import { ResourceItem } from '../types/library';

interface CatalogoContext {
  user: any;
  announce: (message: string) => void;
}

export const CatalogoPage: React.FC = () => {
  const { user, announce } = useOutletContext<CatalogoContext>();
  const navigate = useNavigate();
  const [selectedFilters, setSelectedFilters] = useState({
    area: '',
    type: '',
    availability: '',
    language: '',
    year: ''
  });
  const [searchResults, setSearchResults] = useState<ResourceItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  // Get search query from URL
  const urlParams = new URLSearchParams(window.location.search);
  const searchQuery = urlParams.get('q') || '';

  // Fetch books from API
  useEffect(() => {
    const fetchBooks = async () => {
      // Cancel previous request if exists
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create new abort controller
      abortControllerRef.current = new AbortController();

      setIsLoading(true);

      try {
        const response = await fetch(`${API_BASE_URL}/books`, {
          signal: abortControllerRef.current.signal,
        });

        if (response.ok) {
          const data = await response.json();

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
              titulo: item.titulo,
              autores: item.autores ? (Array.isArray(item.autores) ? item.autores : item.autores.split(',').map((a: string) => a.trim())) : [],
              ano: item.ano,
              area: item.categorias || 'Geral',
              idioma: idiomaMap[item.idioma] || item.idioma || 'Português',
              disponibilidade: dispMap[item.disponibilidade_status] || 'Disponível',
              localizacao: 'Biblioteca',
              resumo: item.resumo || '',
              palavrasChave: [],
              formatosDisponiveis: ['Físico'],
              avaliacaoAcessibilidade: 'N/A',
              stock: item.stock !== undefined ? item.stock : 0,
              imagens: imagens
            };
          });

          setSearchResults(transformedResults);
          announce(`${transformedResults.length} resultados encontrados`);
        } else {
          console.error('Failed to fetch books');
        }
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('Failed to fetch books:', error);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchBooks();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleViewDetails = (bookId: string) => {
    navigate(`/livro/${bookId}`);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <SearchFilters
            selectedFilters={selectedFilters}
            setSelectedFilters={setSelectedFilters}
            announce={announce}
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
            <SearchResults
              results={searchResults}
              query={searchQuery}
              announce={announce}
              onViewDetails={handleViewDetails}
            />
          )}
        </div>
      </div>
    </div>
  );
};
