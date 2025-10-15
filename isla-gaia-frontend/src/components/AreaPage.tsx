import React from 'react';
import {
  Briefcase,
  Monitor,
  Plane,
  MessageCircle,
  TrendingUp,
  Users,
  Globe,
  Lightbulb,
  BookOpen,
  Award,
  Target,
  BarChart3
} from 'lucide-react';
import { SearchFilters } from './SearchFilters';
import { SearchResults } from './SearchResults';
import { ResourceItem } from '../types/library';
import { AppBreadcrumb } from './AppBreadcrumb';

interface AreaPageProps {
  area: string;
  results: ResourceItem[];
  query: string;
  selectedFilters: any;
  setSelectedFilters: (filters: any) => void;
  announce: (message: string) => void;
  isLoading?: boolean;
}

export const AreaPage: React.FC<AreaPageProps> = ({
  area,
  results,
  query,
  selectedFilters,
  setSelectedFilters,
  announce,
  isLoading = false
}) => {
  const getAreaInfo = (areaName: string) => {
    switch (areaName) {
      case 'Gestão e Economia':
        return {
          icon: Briefcase,
          gradient: 'bg-gradient-to-br from-isla-primary to-isla-secondary',
          description: 'Recursos especializados em gestão empresarial, economia, finanças, marketing e empreendedorismo.',
          highlights: [
            { icon: TrendingUp, title: 'Análise Financeira', count: '245 recursos' },
            { icon: Users, title: 'Gestão de Recursos Humanos', count: '189 recursos' },
            { icon: Target, title: 'Estratégia Empresarial', count: '156 recursos' },
            { icon: BarChart3, title: 'Marketing Digital', count: '203 recursos' }
          ],
          featuredTopics: [
            'Gestão Estratégica',
            'Economia Digital',
            'Finanças Corporativas',
            'Empreendedorismo',
            'Marketing e Vendas',
            'Recursos Humanos',
            'Análise de Mercado',
            'Inovação Empresarial'
          ],
          recentAdditions: [
            'Transformação Digital nas PME',
            'Sustentabilidade Empresarial',
            'Economia Comportamental',
            'Gestão da Inovação'
          ]
        };

      case 'Tecnologia e Multimédia':
        return {
          icon: Monitor,
          gradient: 'bg-gradient-to-br from-isla-primary to-isla-secondary',
          description: 'Coleção abrangente de recursos em tecnologias emergentes, desenvolvimento de software, design digital e multimédia.',
          highlights: [
            { icon: Monitor, title: 'Desenvolvimento Web', count: '312 recursos' },
            { icon: Lightbulb, title: 'Inteligência Artificial', count: '178 recursos' },
            { icon: Globe, title: 'Cibersegurança', count: '134 recursos' },
            { icon: Award, title: 'Design UX/UI', count: '267 recursos' }
          ],
          featuredTopics: [
            'Inteligência Artificial',
            'Desenvolvimento Web',
            'Design UX/UI',
            'Cibersegurança',
            'Blockchain',
            'Internet das Coisas',
            'Realidade Virtual',
            'Análise de Dados'
          ],
          recentAdditions: [
            'Machine Learning Aplicado',
            'Desenvolvimento Mobile',
            'Cloud Computing',
            'Ethical Hacking'
          ]
        };

      case 'Turismo e Hotelaria':
        return {
          icon: Plane,
          gradient: 'bg-gradient-to-br from-isla-primary to-isla-secondary',
          description: 'Recursos especializados em gestão turística, hotelaria, património cultural e turismo sustentável.',
          highlights: [
            { icon: Plane, title: 'Gestão Turística', count: '198 recursos' },
            { icon: Users, title: 'Hotelaria e Restauração', count: '156 recursos' },
            { icon: Globe, title: 'Turismo Cultural', count: '123 recursos' },
            { icon: TrendingUp, title: 'Turismo Digital', count: '89 recursos' }
          ],
          featuredTopics: [
            'Gestão Hoteleira',
            'Turismo Sustentável',
            'Património Cultural',
            'Turismo Digital',
            'Eventos e Congressos',
            'Gastronomia',
            'Turismo Rural',
            'Animação Turística'
          ],
          recentAdditions: [
            'Turismo Pós-Pandemia',
            'Tecnologia na Hotelaria',
            'Turismo Acessível',
            'Ecoturismo'
          ]
        };

      case 'Comunicação':
        return {
          icon: MessageCircle,
          gradient: 'bg-gradient-to-br from-isla-primary to-isla-secondary',
          description: 'Recursos em comunicação organizacional, jornalismo, relações públicas e comunicação digital.',
          highlights: [
            { icon: MessageCircle, title: 'Comunicação Digital', count: '234 recursos' },
            { icon: Users, title: 'Relações Públicas', count: '167 recursos' },
            { icon: Globe, title: 'Jornalismo', count: '145 recursos' },
            { icon: TrendingUp, title: 'Marketing de Conteúdo', count: '189 recursos' }
          ],
          featuredTopics: [
            'Comunicação Digital',
            'Jornalismo Online',
            'Relações Públicas',
            'Marketing de Conteúdo',
            'Redes Sociais',
            'Comunicação Organizacional',
            'Produção Audiovisual',
            'Comunicação de Crise'
          ],
          recentAdditions: [
            'Comunicação em Tempos de Crise',
            'Influencer Marketing',
            'Podcast e Áudio Digital',
            'Comunicação Inclusiva'
          ]
        };

      default:
        return {
          icon: BookOpen,
          gradient: 'bg-gradient-to-br from-gray-600 to-gray-800',
          description: 'Recursos académicos especializados.',
          highlights: [],
          featuredTopics: [],
          recentAdditions: []
        };
    }
  };

  // Determinar currentView baseado na área
  const getCurrentView = (areaName: string) => {
    switch (areaName) {
      case 'Gestão e Economia': return 'management';
      case 'Tecnologia e Multimédia': return 'technology';
      case 'Turismo e Hotelaria': return 'tourism';
      case 'Comunicação': return 'communication';
      default: return 'catalog';
    }
  };

  const areaInfo = getAreaInfo(area);
  const AreaIcon = areaInfo.icon;
  const currentView = getCurrentView(area);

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
            />

            {/* Featured Topics */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Tópicos em Destaque</h2>
              <div className="space-y-2">
                {areaInfo.featuredTopics.map((topic, index) => (
                  <button
                    key={index}
                    className="block w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                    onClick={() => {
                      // Simulate topic search
                      announce(`Pesquisando por ${topic}`);
                    }}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Additions */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Adições Recentes</h2>
              <div className="space-y-3">
                {areaInfo.recentAdditions.map((addition, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-isla-accent rounded-full mt-2 flex-shrink-0" aria-hidden="true"></div>
                    <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{addition}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Results Area */}
          <div className="lg:col-span-3">
            <SearchResults
              results={results}
              query={query}
              announce={announce}
              isLoading={isLoading}
            />
          </div>
        </div>
      </div>
    </div>
  );
};