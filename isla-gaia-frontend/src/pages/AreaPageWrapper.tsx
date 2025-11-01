import React, { useState, useEffect, useRef } from 'react';
import { useParams, useOutletContext, useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { SearchFilters } from '../components/SearchFilters';
import { SearchResults } from '../components/SearchResults';
import { ResourceItem } from '../types/library';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';

interface AreaContext {
  user: any;
  announce: (message: string) => void;
}

export const AreaPageWrapper: React.FC = () => {
  const { areaName } = useParams<{ areaName: string }>();
  const { user, announce } = useOutletContext<AreaContext>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [selectedFilters, setSelectedFilters] = useState({
    area: '',
    type: '',
    availability: '',
    language: '',
    year: ''
  });
  const [searchResults, setSearchResults] = useState<ResourceItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [categoryData, setCategoryData] = useState<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  if (!areaName) {
    navigate('/');
    return null;
  }

  const decodedAreaName = decodeURIComponent(areaName);

  // Fetch category data and books
  useEffect(() => {
    const fetchData = async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();
      setIsLoading(true);

      try {
        // Fetch all books
        const response = await fetch(`${API_BASE_URL}/books`, {
          signal: abortControllerRef.current.signal,
        });

        if (response.ok) {
          const data = await response.json();

          // Transform and filter by category
          const transformedResults = data.data
            .filter((item: any) => item.categorias === decodedAreaName)
            .map((item: any) => {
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
          setCategoryData({
            nome: decodedAreaName,
            descricao: `Recursos académicos de ${decodedAreaName}`,
            resourceCount: transformedResults.length
          });
          announce(`${transformedResults.length} recursos encontrados em ${decodedAreaName}`);
        }
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('Failed to fetch area data:', error);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [decodedAreaName]);

  const handleViewDetails = (bookId: string) => {
    navigate(`/livro/${bookId}`);
  };

  const areaInfo = {
    icon: BookOpen,
    gradient: 'bg-gradient-to-br from-isla-primary to-isla-secondary',
    description: categoryData?.descricao || 'Recursos académicos especializados.',
    resourceCount: categoryData?.resourceCount || 0
  };

  return (
    <div className="area-page">
      {/* Header */}
      <div className="bg-gradient-to-br from-isla-primary to-isla-secondary text-white py-12">
        <div className="container mx-auto px-4">
          <AppBreadcrumb currentView="area" area={decodedAreaName} />

          <div className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
              <BookOpen size={32} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">{decodedAreaName}</h1>
              <p className="text-lg text-white/90 max-w-3xl">
                {areaInfo.description}
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          {categoryData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/10 rounded-lg p-4 text-center">
                <BookOpen size={24} className="mx-auto mb-2 text-white/80" aria-hidden="true" />
                <h3 className="font-semibold text-sm mb-1">Recursos Disponíveis</h3>
                <p className="text-xs text-white/70">{areaInfo.resourceCount} {areaInfo.resourceCount === 1 ? 'recurso' : 'recursos'}</p>
              </div>
              <div className="bg-white/10 rounded-lg p-4 text-center">
                <BookOpen size={24} className="mx-auto mb-2 text-white/80" aria-hidden="true" />
                <h3 className="font-semibold text-sm mb-1">Categoria</h3>
                <p className="text-xs text-white/70">{decodedAreaName}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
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
                  <p className="text-gray-600 dark:text-dark-text-secondary">A carregar recursos...</p>
                </div>
              </div>
            ) : (
              <SearchResults
                results={searchResults}
                query=""
                announce={announce}
                onViewDetails={handleViewDetails}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
