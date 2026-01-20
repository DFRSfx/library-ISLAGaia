import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useOutletContext, useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { SearchFilters } from '../components/SearchFilters';
import { SearchResults } from '../components/SearchResults';
import { ResourceItem } from '../types/library';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';
import { useLanguageRefetch } from '../hooks/useLanguageRefetch';
import api from '../services/api';

interface AreaContext {
  user: any;
  announce: (message: string) => void;
}

export const AreaPageWrapper: React.FC = () => {
  const { areaName } = useParams<{ areaName: string }>();
  const { user, announce } = useOutletContext<AreaContext>();
  const navigate = useNavigate();
  const { t } = useLanguage();

  if (!areaName) {
    navigate('/');
    return null;
  }

  const decodedAreaName = decodeURIComponent(areaName);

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
  const [translatedCategoryName, setTranslatedCategoryName] = useState<string>(decodedAreaName);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Fetch category data and books (will refetch when language changes)
  const fetchData = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setIsLoading(true);

    try {
      // Fetch categories to get translated name
      const categoriesData = await api.get<any>('/categories');
      const currentCategory = categoriesData.find((cat: any) => cat.nome_original === decodedAreaName);
      let categoryNameToMatch = decodedAreaName;
      if (currentCategory) {
        setTranslatedCategoryName(currentCategory.nome); // Use translated name for display
        categoryNameToMatch = currentCategory.nome; // Use for filtering
      }

      // Use api service that sends cookies automatically
      const data = await api.get<any>('/books');

      if (data) {

          // Transform and filter by category
          const transformedResults = data.data
            .filter((item: any) => {
              // Handle multiple categories separated by comma
              if (!item.categorias) return false;
              const categories = item.categorias.split(',').map((cat: string) => cat.trim());
              // Check if matches original name or translated name
              return categories.includes(decodedAreaName) ||
                     categories.includes(categoryNameToMatch) ||
                     categories.some((cat: string) => cat.toLowerCase() === decodedAreaName.toLowerCase()) ||
                     categories.some((cat: string) => cat.toLowerCase() === categoryNameToMatch.toLowerCase());
            })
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
          setCategoryData({
            nome: categoryNameToMatch, // Use translated name
            descricao: `${t('areaPage.academicResources')} ${categoryNameToMatch}`,
            resourceCount: transformedResults.length
          });
          announce(`${transformedResults.length} ${transformedResults.length === 1 ? t('areaPage.resource') : t('areaPage.resources')} ${t('results.found')} ${categoryNameToMatch}`);
        }
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('❌ [AREA PAGE] Failed to fetch area data:', error);
        }
      } finally {
        setIsLoading(false);
      }
    }, [decodedAreaName]); // announce should be stable from context

  // ✅ Refetch books when language changes
  useLanguageRefetch(fetchData);

  // Set the area filter when page loads
  useEffect(() => {
    // When navigating to /area/Contabilidade, automatically check the Contabilidade checkbox
    setSelectedFilters(prev => ({
      ...prev,
      area: decodedAreaName
    }));
  }, [decodedAreaName]);

  // Initial fetch
  useEffect(() => {
    fetchData();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchData]);

  const handleViewDetails = (bookId: string) => {
    navigate(`/livro/${bookId}`);
  };

  // Filter results based on selected filters
  const filteredResults = searchResults.filter((item) => {
    // Area filter (skip for area pages since already filtered by area)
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

  const areaInfo = {
    icon: BookOpen,
    gradient: 'bg-gradient-to-br from-isla-primary to-isla-secondary dark:from-isla-secondary dark:via-[#3d1520] dark:to-isla-secondary',
    description: categoryData?.descricao || t('areaPage.specializedAcademicResources'),
    resourceCount: filteredResults.length // Use filtered results count
  };

  return (
    <div className="area-page">
      {/* Header - Optimized for Mobile */}
      <div className={`${areaInfo.gradient} text-white py-4 md:py-12`}>
        <div className="container mx-auto px-4">
          <AppBreadcrumb currentView="area" area={translatedCategoryName} />

          {/* Compact Mobile Header: Icon + Title side-by-side */}
          <div className="flex flex-row items-center gap-3 md:gap-4 mb-4 md:mb-6 mt-2">
            <div className="w-10 h-10 md:w-16 md:h-16 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm flex-shrink-0">
              <BookOpen size={20} className="text-white md:w-8 md:h-8" aria-hidden="true" />
            </div>
            
            <div className="flex-1 min-w-0">
              <h1 className="text-xl md:text-3xl font-bold mb-0.5 md:mb-2 truncate">{translatedCategoryName}</h1>
              <p className="text-xs md:text-lg text-white/90 max-w-3xl line-clamp-1 md:line-clamp-none">
                {areaInfo.description}
              </p>
            </div>
          </div>

          {/* Quick Stats - Grid 2x1 on mobile */}
          {categoryData && (
            <div className="grid grid-cols-2 md:grid-cols-2 gap-2 md:gap-4">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2 md:p-4 text-center hover:bg-white/20 transition-all">
                <BookOpen size={16} className="mx-auto mb-1 md:mb-2 text-white/80 md:w-6 md:h-6" aria-hidden="true" />
                <h3 className="font-semibold text-[10px] md:text-sm uppercase tracking-wide opacity-80 mb-0 md:mb-1 truncate">
                  {t('areaPage.availableResources')}
                </h3>
                <p className="text-sm md:text-base font-bold text-white">
                  {areaInfo.resourceCount} {areaInfo.resourceCount === 1 ? t('areaPage.resource') : t('areaPage.resources')}
                </p>
              </div>
              
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2 md:p-4 text-center hover:bg-white/20 transition-all">
                <BookOpen size={16} className="mx-auto mb-1 md:mb-2 text-white/80 md:w-6 md:h-6" aria-hidden="true" />
                <h3 className="font-semibold text-[10px] md:text-sm uppercase tracking-wide opacity-80 mb-0 md:mb-1 truncate">
                  {t('areaPage.category')}
                </h3>
                <p className="text-sm md:text-base font-bold text-white truncate px-1">
                  {translatedCategoryName}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 md:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="lg:col-span-1">
            <SearchFilters
              selectedFilters={selectedFilters}
              setSelectedFilters={setSelectedFilters}
              announce={announce}
              user={user}
            />
          </aside>

          <div className="lg:col-span-3">
            {isLoading ? (
              <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-isla-primary mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-dark-text-secondary">{t('areaPage.loadingResources')}</p>
                </div>
              </div>
            ) : (
              <SearchResults
                results={filteredResults}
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