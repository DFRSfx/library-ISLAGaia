import React from 'react';
import { useState, useEffect } from 'react';
import { BookOpen } from 'lucide-react';
import { SearchFilters } from './SearchFilters';
import { SearchResults } from './SearchResults';
import { ResourceItem } from '../types/library';
import { AppBreadcrumb } from './AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';
import { BookDetailPage } from './BookDetailPage';

interface AreaPageProps {
  area: string;
  results: ResourceItem[];
  query: string;
  selectedFilters: any;
  setSelectedFilters: (filters: any) => void;
  announce: (message: string) => void;
  isLoading?: boolean;
  categoryData?: {
    id: number;
    nome: string;
    descricao: string;
    resourceCount?: number;
  };
  user?: any;
}

export const AreaPage: React.FC<AreaPageProps> = ({
  area,
  results,
  query,
  selectedFilters,
  setSelectedFilters,
  announce,
  isLoading = false,
  categoryData,
  user
}) => {
  const { t } = useLanguage();

  // Sempre usar dados dinâmicos do backend
  const getAreaInfo = () => {
    return {
      icon: BookOpen,
      gradient: 'bg-gradient-to-br from-isla-primary to-isla-secondary dark:from-isla-secondary dark:via-[#3d1520] dark:to-isla-secondary',
      description: categoryData?.descricao || 'Recursos académicos especializados.',
      highlights: categoryData?.resourceCount ? [
        { icon: BookOpen, title: categoryData.nome, count: `${categoryData.resourceCount} ${categoryData.resourceCount === 1 ? 'recurso' : 'recursos'}` }
      ] : [],
      featuredTopics: [],
      recentAdditions: []
    };
  };

  const areaInfo = getAreaInfo();
  const AreaIcon = areaInfo.icon;

  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState('catalog');

  // Reset book detail view when area changes
  useEffect(() => {
    setSelectedBookId(null);
    setCurrentView('catalog');
  }, [area, categoryData?.id]);

  const handleViewBookDetails = (bookId: string) => {
    setSelectedBookId(bookId);
    setCurrentView('book-detail');
  };

  const handleBackFromBookDetail = () => {
    setSelectedBookId(null);
    setCurrentView('catalog');
  };

  // Render Book Detail View
  if (currentView === 'book-detail' && selectedBookId) {
    return (
      <BookDetailPage
        bookId={selectedBookId}
        onBack={handleBackFromBookDetail}
        announce={announce}
      />
    );
  }

  // Render Area Catalog View
  return (
    <div className="area-page">
      {/* Area Header */}
      <div className={`${areaInfo.gradient} text-white py-12`}>
        <div className="container mx-auto px-4">
          <AppBreadcrumb currentView={currentView} area={area} />

          <div className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
              <AreaIcon size={32} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">{area}</h1>
              <p className="text-lg text-white/90 max-w-3xl">
                {areaInfo.description}
              </p>
            </div>
          </div>

          {/* Area Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {areaInfo.highlights.map((highlight, index) => {
              const HighlightIcon = highlight.icon;
              return (
                <div key={index} className="bg-white/10 backdrop-blur-sm rounded-lg p-4 text-center hover:bg-white/20 transition-all">
                  <HighlightIcon size={24} className="mx-auto mb-2 text-white/80" aria-hidden="true" />
                  <h3 className="font-semibold text-sm mb-1">{highlight.title}</h3>
                  <p className="text-xs text-white/70">{highlight.count}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 bg-gray-50 dark:bg-dark-bg">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-1 space-y-6" role="complementary">
            {/* Search Filters */}
            <SearchFilters
              selectedFilters={selectedFilters}
              setSelectedFilters={setSelectedFilters}
              announce={announce}
              user={user}
            />

            {/* Featured Topics - Apenas mostrar se houver dados */}
            {areaInfo.featuredTopics.length > 0 && (
              <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">{t('areaPage.featuredTopics')}</h2>
                <div className="space-y-2">
                  {areaInfo.featuredTopics.map((topic, index) => (
                    <button
                      key={index}
                      className="block w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                      onClick={() => {
                        // Simulate topic search
                        announce(`${t('areaPage.searchingFor')} ${topic}`);
                      }}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Additions - Apenas mostrar se houver dados */}
            {areaInfo.recentAdditions.length > 0 && (
              <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">{t('areaPage.recentAdditions')}</h2>
                <div className="space-y-3">
                  {areaInfo.recentAdditions.map((addition, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-isla-accent rounded-full mt-2 flex-shrink-0" aria-hidden="true"></div>
                      <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{addition}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Results Area */}
          <div className="lg:col-span-3">
            <SearchResults
              results={results}
              query={query}
              announce={announce}
              isLoading={isLoading}
              onViewDetails={handleViewBookDetails}
            />
          </div>
        </div>
      </div>
    </div>
  );
};