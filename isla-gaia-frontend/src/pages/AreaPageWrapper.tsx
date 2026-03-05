import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useOutletContext, useNavigate, useLocation } from 'react-router-dom';
import { Layers, Library, FileText } from 'lucide-react';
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
    const location = useLocation();
    const { t, language } = useLanguage();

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
    // Map of translated name → original PT name, used for navigation when area filter changes
    const [categoryOriginalMap, setCategoryOriginalMap] = useState<Record<string, string>>({});
    const abortControllerRef = useRef<AbortController | null>(null);
    const locationRef = useRef(location);
    useEffect(() => { locationRef.current = location; }, [location]);

    // Fetch category data and books
    const fetchData = useCallback(async () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        abortControllerRef.current = new AbortController();
        setIsLoading(true);

        try {
            const categoriesData = await api.get<any>(`/categories?lang=${language}`);

            // Build map: translated name → original PT name (for area filter navigation)
            const origMap: Record<string, string> = {};
            for (const cat of categoriesData) {
                if (cat.nome && cat.nome_original) origMap[cat.nome] = cat.nome_original;
            }
            setCategoryOriginalMap(origMap);

            const currentCategory = categoriesData.find((cat: any) => cat.nome_original === decodedAreaName);
            let categoryNameToMatch = decodedAreaName;
            if (currentCategory) {
                setTranslatedCategoryName(currentCategory.nome);
                categoryNameToMatch = currentCategory.nome;
                // Sync router state so Navigation.tsx dynamicAreaItem reads the correct translated label
                if ((locationRef.current.state as any)?.translatedCategoryName !== currentCategory.nome) {
                    navigate(locationRef.current.pathname, {
                        replace: true,
                        state: { ...(locationRef.current.state as object), translatedCategoryName: currentCategory.nome }
                    });
                }
            }

            const data = await api.get<any>('/books');

            if (data) {
                const transformedResults = data.data
                    .filter((item: any) => {
                        if (!item.categorias) return false;
                        const categories = item.categorias.split(',').map((cat: string) => cat.trim());
                        return categories.includes(decodedAreaName) ||
                               categories.includes(categoryNameToMatch) ||
                               categories.some((cat: string) => cat.toLowerCase() === decodedAreaName.toLowerCase()) ||
                               categories.some((cat: string) => cat.toLowerCase() === categoryNameToMatch.toLowerCase());
                    })
                    .map((item: any) => {
                        const tipoMap: { [key: string]: string } = {
                            'book': 'Livro', 'article': 'Artigo', 'thesis': 'Tese', 'multimedia': 'Multimédia'
                        };
                        const idiomaMap: { [key: string]: string } = {
                            'Português': 'Português', 'português': 'Português', 'English': 'Inglês', 'english': 'Inglês',
                            'Espanhol': 'Espanhol', 'espanhol': 'Espanhol'
                        };
                        const dispMap: { [key: string]: string } = {
                            'disponivel': 'Disponível', 'available': 'Disponível', 'emprestado': 'Emprestado', 'digital_only': 'Só Digital'
                        };

                        let imagens: string[] = [];
                        if (item.imagens) {
                            try { imagens = typeof item.imagens === 'string' ? JSON.parse(item.imagens) : item.imagens; } catch { imagens = []; }
                        }

                        return {
                            id: item.id.toString(),
                            tipo: tipoMap[item.tipo] || 'Documento',
                            titulo: item.titulo,
                            autores: item.autores ? (Array.isArray(item.autores) ? item.autores : item.autores.split(',')) : [],
                            ano: item.ano,
                            area: categoryNameToMatch,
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
                // Sync the area filter to reflect the current page's category in SearchFilters dropdown
                setSelectedFilters(prev => ({ ...prev, area: categoryNameToMatch }));
                setCategoryData({
                    nome: categoryNameToMatch,
                    descricao: `${t('areaPage.academicResources')} ${categoryNameToMatch}`,
                    resourceCount: transformedResults.length
                });
                announce(`${transformedResults.length} resources found`);
            }
        } catch (error: any) {
            if (error.name !== 'AbortError') console.error('Error fetching data:', error);
        } finally {
            setIsLoading(false);
        }
    }, [decodedAreaName, t, language]);

    useLanguageRefetch(fetchData);

    useEffect(() => {
        fetchData();
        return () => { if (abortControllerRef.current) abortControllerRef.current.abort(); };
    }, [fetchData]);

    const handleViewDetails = (bookId: string) => navigate(`/livro/${bookId}`);

    // When a different area is selected in filters, navigate to that area page instead of
    // trying to filter within the current category's results (which would always give 0 results)
    const handleSetSelectedFilters = (newFilters: typeof selectedFilters) => {
        const newArea = newFilters.area;
        if (newArea && newArea !== translatedCategoryName) {
            const originalName = categoryOriginalMap[newArea] ?? newArea;
            // Pass translated name in router state so Navigation can display the correct label
            navigate(`/area/${encodeURIComponent(originalName)}`, {
                state: { translatedCategoryName: newArea }
            });
            return;
        }
        setSelectedFilters(newFilters);
    };

    const filteredResults = searchResults.filter((item) => {
        // Area filter navigates to a new page (handled in handleSetSelectedFilters), not filtered here
        if (selectedFilters.type && item.tipo !== selectedFilters.type) return false;
        if (selectedFilters.availability && item.disponibilidade !== selectedFilters.availability) return false;
        if (selectedFilters.language && item.idioma !== selectedFilters.language) return false;
        if (selectedFilters.year) {
            const [start, end] = selectedFilters.year.split('-').map(Number);
            if (item.ano < start || item.ano > end) return false;
        }
        return true;
    });

    const areaInfo = {
        description: categoryData?.descricao || t('areaPage.specializedAcademicResources'),
        resourceCount: filteredResults.length
    };

    return (
        <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#121212] transition-colors duration-200">
            
            {/* HERO SECTION */}
            <div className="relative bg-gradient-to-r from-[#c7072c] to-[#5c202f] dark:from-[#5A1228] dark:to-[#2a0810] text-white shadow-lg overflow-hidden transition-colors duration-300">
                {/* Texture Pattern */}
                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
                
                {/* Reduzido o padding vertical de py-8 para py-6 no mobile */}
                <div className="relative container mx-auto px-4 py-6 sm:py-10 z-10">
                    
                    {/* BREADCRUMB */}
                    <div className="mb-4 opacity-90 [&_nav]:text-white [&_ol]:text-white [&_li]:!text-white [&_span]:!text-white [&_a]:!text-white/80 hover:[&_a]:!text-white [&_svg]:!text-white/70">
                        <AppBreadcrumb currentView="area" area={translatedCategoryName} variant="light" />
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6">
                        
                        {/* Title Column */}
                        <div className="max-w-3xl">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-2">
                                <Layers size={14} />
                                <span>{t('areaPage.category')}</span>
                            </div>
                            
                            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight mb-2">
                                {translatedCategoryName}
                            </h1>
                            <p className="text-sm sm:text-base md:text-lg text-white/80 font-light leading-relaxed">
                                {areaInfo.description}
                            </p>
                        </div>

                        {/* Stats Row */}
                        {categoryData && (
                            <div className="flex items-center gap-3 bg-black/20 rounded-xl p-3 md:pr-6 border border-white/10 backdrop-blur-sm w-full md:w-auto mt-1 md:mt-0">
                                <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-lg bg-white/10 flex items-center justify-center text-white">
                                    <Library size={20} className="sm:w-6 sm:h-6" />
                                </div>
                                <div className="flex flex-col justify-center">
                                    <p className="text-xl sm:text-2xl font-bold leading-none mb-0.5">{filteredResults.length}</p>
                                    <p className="text-[10px] sm:text-xs text-white/70 uppercase font-semibold tracking-wide">
                                        {t('areaPage.availableResources') || 'Recursos'}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    
                    {/* SIDEBAR FILTERS */}
                    <aside className="lg:col-span-1">
                        <div className="bg-white dark:bg-[#1E1E1E] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm sticky top-20 z-[50]">
                            {/* Barra decorativa removida conforme pedido */}
                            
                                <SearchFilters
                                    selectedFilters={selectedFilters}
                                    setSelectedFilters={handleSetSelectedFilters}
                                    announce={announce}
                                    user={user}
                                />
                            
                        </div>
                    </aside>

                    {/* RESULTS AREA */}
                    <div className="lg:col-span-3 space-y-6">
                        {/* Results Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 dark:border-gray-800">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <FileText className="text-isla-primary w-5 h-5" />
                                {t('results.catalog')} {translatedCategoryName}
                            </h2>
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                {filteredResults.length} {filteredResults.length === 1 ? t('result.found') : t('results.found')}
                            </span>
                        </div>

                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center min-h-[400px] bg-white dark:bg-[#1E1E1E] rounded-xl border border-gray-200 dark:border-gray-800">
                                <div className="w-10 h-10 border-4 border-gray-200 border-t-isla-primary rounded-full animate-spin mb-4"></div>
                                <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">{t('areaPage.loadingResources')}</p>
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-[#1E1E1E] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-4 sm:p-6 min-h-[500px]">
                                <SearchResults
                                    results={filteredResults}
                                    query=""
                                    announce={announce}
                                    onViewDetails={handleViewDetails}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};