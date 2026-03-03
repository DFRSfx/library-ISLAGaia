import React, { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Database,
  ExternalLink,
  Search,
  Lock,
  Unlock,
  Star,
  Clock,
  Users,
  TrendingUp,
  HelpCircle
} from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';

interface BasesDadosContext {
  user: any;
  announce: (message: string) => void;
}

// Static data — defined outside component so it's never recreated on render
const databases = [
    {
      id: 1,
      name: 'EBSCO Academic Search Complete',
      category: 'multidisciplinary',
      description: 'Base de dados multidisciplinar com mais de 7.000 publicações académicas em texto completo.',
      access: 'institutional',
      subjects: ['Gestão', 'Tecnologia', 'Turismo', 'Comunicação'],
      contentTypes: ['Artigos', 'Revistas', 'Relatórios'],
      url: 'https://search.ebscohost.com',
      featured: true,
      usage: 'high',
      lastUpdated: '2024-01-15'
    },
    {
      id: 2,
      name: 'IEEE Xplore Digital Library',
      category: 'technology',
      description: 'Biblioteca digital líder em engenharia elétrica, ciência da computação e tecnologias relacionadas.',
      access: 'institutional',
      subjects: ['Tecnologia', 'Engenharia', 'Ciência da Computação'],
      contentTypes: ['Artigos', 'Conferências', 'Normas'],
      url: 'https://ieeexplore.ieee.org',
      featured: true,
      usage: 'high',
      lastUpdated: '2024-01-12'
    },
    {
      id: 3,
      name: 'Business Source Premier',
      category: 'business',
      description: 'Base de dados especializada em negócios com cobertura de revistas académicas e profissionais.',
      access: 'institutional',
      subjects: ['Gestão', 'Economia', 'Marketing', 'Finanças'],
      contentTypes: ['Artigos', 'Relatórios', 'Análises de Mercado'],
      url: 'https://www.ebsco.com/products/research-databases/business-source-premier',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-10'
    },
    {
      id: 4,
      name: 'Tourism & Hospitality Complete',
      category: 'tourism',
      description: 'Recurso abrangente para investigação em turismo, hotelaria e gestão de lazer.',
      access: 'institutional',
      subjects: ['Turismo', 'Hotelaria', 'Gestão de Eventos'],
      contentTypes: ['Artigos', 'Estudos de Caso', 'Relatórios'],
      url: 'https://about.ebsco.com/products/research-databases/hospitality-tourism-complete',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-08'
    },
    {
      id: 5,
      name: 'Communication & Mass Media Complete',
      category: 'communication',
      description: 'Base de dados especializada em comunicação, jornalismo e estudos de media.',
      access: 'institutional',
      subjects: ['Comunicação', 'Jornalismo', 'Media', 'Relações Públicas'],
      contentTypes: ['Artigos', 'Dissertações', 'Livros'],
      url: 'https://www.ebsco.com/products/research-databases/communication-mass-media-complete',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-05'
    },
    {
      id: 6,
      name: 'RCAAP - Repositório Científico de Acesso Aberto',
      category: 'open',
      description: 'Repositório nacional português com acesso livre a produção científica nacional.',
      access: 'open',
      subjects: ['Multidisciplinar'],
      contentTypes: ['Teses', 'Dissertações', 'Artigos'],
      url: 'https://www.rcaap.pt',
      featured: true,
      usage: 'high',
      lastUpdated: '2024-01-14'
    },
    {
      id: 7,
      name: 'DOAJ - Directory of Open Access Journals',
      category: 'open',
      description: 'Extenso índice de revistas de acesso aberto de todo o mundo, assegurando que conteúdo de qualidade esteja livremente disponível online.',
      access: 'open',
      subjects: ['Multidisciplinar'],
      contentTypes: ['Artigos', 'Revistas'],
      url: 'https://www.doaj.org',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-13'
    },
    {
      id: 8,
      name: 'Repositório Institucional ISLA Gaia',
      category: 'institutional',
      description: 'Repositório da produção científica e académica do ISLA Gaia.',
      access: 'open',
      subjects: ['Gestão', 'Tecnologia', 'Turismo', 'Comunicação'],
      contentTypes: ['Teses', 'Dissertações', 'Artigos', 'Trabalhos'],
      url: 'https://repositorio.islagaia.pt',
      featured: true,
      usage: 'high',
      lastUpdated: '2024-01-16'
    },
    {
      id: 9,
      name: 'Biblioteca Virtual em Saúde Enfermagem',
      category: 'health',
      description: 'Esta rede promove e difunde o conhecimento científico da Enfermagem em Portugal.',
      access: 'open',
      subjects: ['Saúde', 'Enfermagem'],
      contentTypes: ['Artigos', 'Revistas'],
      url: 'https://bvsenfermeria.bvsalud.org/pt/portugal/',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-18'
    },
    {
      id: 10,
      name: 'OpenEdition',
      category: 'social_sciences',
      description: 'Portal de recursos digitais na área das Ciências Humanas e Sociais.',
      access: 'open',
      subjects: ['Ciências Sociais', 'Humanidades'],
      contentTypes: ['Livros', 'Revistas', 'Blogs Científicos'],
      url: 'https://www.openedition.org',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-12'
    },
    {
      id: 11,
      name: 'Isidore Science',
      category: 'social_sciences',
      description: 'Plataforma de pesquisa na área das Ciências Sociais.',
      access: 'open',
      subjects: ['Ciências Sociais'],
      contentTypes: ['Artigos', 'Dados', 'Recursos'],
      url: 'https://isidore.science',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-10'
    },
    {
      id: 12,
      name: 'BASE - Bielefeld Academic Search Engine',
      category: 'multidisciplinary',
      description: 'Um dos motores de busca mais completos do mundo para recursos académicos na web.',
      access: 'open',
      subjects: ['Multidisciplinar'],
      contentTypes: ['Artigos', 'Teses', 'Repositórios'],
      url: 'https://www.base-search.net',
      featured: false,
      usage: 'high',
      lastUpdated: '2024-01-18'
    },
    {
      id: 13,
      name: 'Biblioteca Digital Mundial',
      category: 'multidisciplinary',
      description: 'Projeto da UNESCO que reúne mapas, textos, fotos, gravações e filmes.',
      access: 'open',
      subjects: ['História', 'Cultura', 'Multidisciplinar'],
      contentTypes: ['Imagens', 'Mapas', 'Documentos'],
      url: 'https://www.loc.gov/collections/world-digital-library/about-this-collection/',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-09'
    },
    {
      id: 14,
      name: 'arXiv',
      category: 'science',
      description: 'Arquivo de acesso livre para milhões de artigos académicos em física, matemática, informática, estatística e mais.',
      access: 'open',
      subjects: ['Física', 'Matemática', 'Informática', 'Economia'],
      contentTypes: ['Artigos'],
      url: 'https://arxiv.org',
      featured: true,
      usage: 'high',
      lastUpdated: '2024-01-17'
    },
    {
      id: 15,
      name: 'CECS e-Books',
      category: 'communication',
      description: 'E-books do Centro de Estudos de Comunicação e Sociedade da Universidade do Minho.',
      access: 'open',
      subjects: ['Comunicação', 'Sociologia'],
      contentTypes: ['Livros'],
      url: 'http://www.lasics.uminho.pt/ojs/index.php/cecs_ebooks/issue/archive',
      featured: false,
      usage: 'low',
      lastUpdated: '2024-01-05'
    },
    {
      id: 16,
      name: 'CiteSeerX',
      category: 'technology',
      description: 'Artigos na área das Ciências da Computação e das Bibliotecas Digitais.',
      access: 'open',
      subjects: ['Ciência da Computação'],
      contentTypes: ['Artigos'],
      url: 'https://citeseerx.ist.psu.edu',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-11'
    },
    {
      id: 17,
      name: 'dblp',
      category: 'technology',
      description: 'Referência bibliográfica online nas principais publicações de informática.',
      access: 'open',
      subjects: ['Informática'],
      contentTypes: ['Artigos', 'Conferências'],
      url: 'https://dblp.uni-trier.de/',
      featured: false,
      usage: 'high',
      lastUpdated: '2024-01-15'
    },
    {
      id: 18,
      name: 'DOAB - Directory of Open Access Books',
      category: 'open',
      description: 'Diretório global de e-books de acesso aberto.',
      access: 'open',
      subjects: ['Multidisciplinar'],
      contentTypes: ['Livros'],
      url: 'https://www.doabooks.org',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-16'
    },
    {
      id: 19,
      name: 'IDEAS / RePEc',
      category: 'business',
      description: 'A maior base de dados bibliográfica dedicada à Economia.',
      access: 'open',
      subjects: ['Economia'],
      contentTypes: ['Artigos', 'Relatórios', 'Working Papers'],
      url: 'https://ideas.repec.org',
      featured: false,
      usage: 'high',
      lastUpdated: '2024-01-18'
    },
    {
      id: 20,
      name: 'INTECH Open',
      category: 'technology',
      description: 'E-books e periódicos dedicados à investigação interdisciplinar em tecnologia.',
      access: 'open',
      subjects: ['Tecnologia', 'Engenharia'],
      contentTypes: ['Livros', 'Revistas'],
      url: 'https://www.intechopen.com',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-13'
    },
    {
      id: 21,
      name: 'OAPEN Library',
      category: 'open',
      description: 'Plataforma com artigos relevantes sobre a publicação de livros de acesso aberto, explorando questões frequentes e pesquisa por palavras-chave.',
      access: 'open',
      subjects: ['Multidisciplinar'],
      contentTypes: ['Livros'],
      url: 'https://www.oapen.org/home',
      featured: false,
      usage: 'medium',
      lastUpdated: '2024-01-14'
    }
];

const getAccessIcon = (access: string) => access === 'open' ? Unlock : Lock;

const getUsageColor = (usage: string) => {
  switch (usage) {
    case 'high': return 'text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-300 dark:border-emerald-700';
    case 'medium': return 'text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700';
    default: return 'text-gray-700 dark:text-gray-400 bg-gray-100 dark:bg-gray-800/30 border border-gray-300 dark:border-gray-600';
  }
};

export const BasesDadosPage: React.FC = () => {
  const { announce } = useOutletContext<BasesDadosContext>();
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOpenOnly, setShowOpenOnly] = useState(false);

  const categories = useMemo(() => [
    { id: 'all', label: t('databases.allDatabases'), count: databases.length },
    { id: 'multidisciplinary', label: t('databases.multidisciplinary'), count: databases.filter(db => db.category === 'multidisciplinary').length },
    { id: 'business', label: t('databases.businessEconomics'), count: databases.filter(db => db.category === 'business').length },
    { id: 'technology', label: t('databases.technology'), count: databases.filter(db => db.category === 'technology').length },
    { id: 'tourism', label: t('databases.tourism'), count: databases.filter(db => db.category === 'tourism').length },
    { id: 'communication', label: t('databases.communication'), count: databases.filter(db => db.category === 'communication').length },
    { id: 'science', label: t('databases.science'), count: databases.filter(db => db.category === 'science').length },
    { id: 'health', label: t('databases.health'), count: databases.filter(db => db.category === 'health').length },
    { id: 'social_sciences', label: t('databases.socialSciences'), count: databases.filter(db => db.category === 'social_sciences').length },
    { id: 'open', label: t('databases.openAccess'), count: databases.filter(db => db.access === 'open').length },
    { id: 'institutional', label: t('databases.institutional'), count: databases.filter(db => db.access === 'institutional').length }
  ], [t]);

  const filteredDatabases = useMemo(() => databases.filter(db => {
    const matchesCategory = selectedCategory === 'all' || db.category === selectedCategory;
    const matchesSearch = searchQuery === '' ||
      db.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      db.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      db.subjects.some(subject => subject.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesOpenFilter = !showOpenOnly || db.access === 'open';
    return matchesCategory && matchesSearch && matchesOpenFilter;
  }), [selectedCategory, searchQuery, showOpenOnly]);

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    if (window.innerWidth < 768) {
      setTimeout(() => {
        window.scrollTo({ top: 400, behavior: 'smooth' });
      }, 0);
    }
    const category = categories.find(cat => cat.id === categoryId);
    announce(`${t('databases.categoryChanged')} ${category?.label}. ${filteredDatabases.length} ${t('databases.found')}.`);
  };

  const handleDatabaseAccess = (database: any) => {
    announce(`${t('databases.opening')} ${database.name} ${t('databases.inNewTab')}`);
    window.open(database.url, '_blank', 'noopener,noreferrer');
  };

  const handleToggleOpenOnly = () => {
    const newValue = !showOpenOnly;
    setShowOpenOnly(newValue);
    announce(newValue ? t('databases.filterActive') : t('databases.filterInactive'));
  };

  return (
    <div className="databases-page">
      {/* Header */}
      <div className="bg-gradient-to-br from-isla-primary to-isla-secondary dark:from-isla-secondary dark:via-[#3d1520] dark:to-isla-secondary text-white py-8 sm:py-12 lg:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <AppBreadcrumb currentView="databases" />

          <div className="flex items-center space-x-4 sm:space-x-6 mb-8">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg ring-2 ring-white/30">
              <Database size={36} className="text-white" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl sm:text-4xl font-bold mb-2 tracking-tight">{t('databases.title')}</h1>
              <p className="text-base sm:text-lg text-white/90 max-w-3xl leading-relaxed">
                {t('databases.subtitle')}
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-[#a0364a] dark:bg-[#5a2433] backdrop-blur-sm rounded-xl p-4 sm:p-5 text-center hover:bg-[#8b4a57] dark:hover:bg-[#6b2d3f] transition-all duration-200 border border-[#a0364a] dark:border-[#5a2433]">
              <Database size={28} className="mx-auto mb-3 text-white drop-shadow-lg" aria-hidden="true" />
              <h3 className="font-bold text-sm sm:text-base mb-1">{t('databases.totalBases')}</h3>
              <p className="text-xl sm:text-2xl font-bold text-white">{databases.length}</p>
              <p className="text-xs text-white/70 mt-1">{t('databases.available')}</p>
            </div>
            <div className="bg-[#a0364a] dark:bg-[#5a2433] backdrop-blur-sm rounded-xl p-4 sm:p-5 text-center hover:bg-[#8b4a57] dark:hover:bg-[#6b2d3f] transition-all duration-200 border border-[#a0364a] dark:border-[#5a2433]">
              <Unlock size={28} className="mx-auto mb-3 text-green-300 drop-shadow-lg" aria-hidden="true" />
              <h3 className="font-bold text-sm sm:text-base mb-1">{t('databases.openAccess')}</h3>
              <p className="text-xl sm:text-2xl font-bold text-green-300">{databases.filter(db => db.access === 'open').length}</p>
              <p className="text-xs text-white/70 mt-1">{t('databases.bases')}</p>
            </div>
            <div className="bg-[#a0364a] dark:bg-[#5a2433] backdrop-blur-sm rounded-xl p-4 sm:p-5 text-center hover:bg-[#8b4a57] dark:hover:bg-[#6b2d3f] transition-all duration-200 border border-[#a0364a] dark:border-[#5a2433]">
              <Star size={28} className="mx-auto mb-3 text-isla-gold drop-shadow-lg" aria-hidden="true" />
              <h3 className="font-bold text-sm sm:text-base mb-1">{t('databases.featured')}</h3>
              <p className="text-xl sm:text-2xl font-bold text-isla-gold">{databases.filter(db => db.featured).length}</p>
              <p className="text-xs text-white/70 mt-1">{t('databases.bases')}</p>
            </div>
            <div className="bg-[#a0364a] dark:bg-[#5a2433] backdrop-blur-sm rounded-xl p-4 sm:p-5 text-center hover:bg-[#8b4a57] dark:hover:bg-[#6b2d3f] transition-all duration-200 border border-[#a0364a] dark:border-[#5a2433]">
              <TrendingUp size={28} className="mx-auto mb-3 text-blue-300 drop-shadow-lg" aria-hidden="true" />
              <h3 className="font-bold text-sm sm:text-base mb-1">{t('databases.highUsage')}</h3>
              <p className="text-xl sm:text-2xl font-bold text-blue-300">{databases.filter(db => db.usage === 'high').length}</p>
              <p className="text-xs text-white/70 mt-1">{t('databases.bases')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 sm:py-12 bg-gray-50 dark:bg-dark-bg min-h-screen">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-1 space-y-6" role="complementary">
            {/* Search */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-md border-2 border-gray-100 dark:border-dark-border p-6 hover:shadow-lg transition-shadow">
              <h2 className="text-base font-bold text-gray-900 dark:text-dark-text mb-4 flex items-center gap-2">
                <Search size={18} className="text-isla-primary" aria-hidden="true" />
                {t('databases.searchDatabases')}
              </h2>
              <div className="relative">
                <label htmlFor="database-search" className="sr-only">
                  {t('databases.searchDatabases')}
                </label>
                <input
                  id="database-search"
                  name="database-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('databases.searchPlaceholder')}
                  className="w-full px-4 py-2.5 pl-10 border-2 border-gray-200 dark:border-dark-border rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-isla-primary bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text placeholder:text-gray-400 dark:placeholder:text-dark-text-muted transition-all"
                />
                <Search
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted"
                  size={18}
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Categories */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-md border-2 border-gray-100 dark:border-dark-border p-6 hover:shadow-lg transition-shadow">
              <h2 className="text-base font-bold text-gray-900 dark:text-dark-text mb-4 flex items-center gap-2">
                <Database size={18} className="text-isla-primary" aria-hidden="true" />
                {t('databases.categories')}
              </h2>
              <div className="space-y-2">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryChange(category.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-isla-primary ${selectedCategory === category.id
                      ? 'bg-gradient-to-r from-isla-primary to-isla-primary-dark text-white shadow-md'
                      : 'text-gray-700 dark:text-dark-text-secondary hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary hover:text-isla-primary dark:hover:text-isla-accent'
                      }`}
                    aria-pressed={selectedCategory === category.id}
                  >
                    <div className="flex justify-between items-center">
                      <span>{category.label}</span>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${selectedCategory === category.id
                        ? 'bg-white/25 text-white'
                        : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-muted'
                        }`}>
                        {category.count}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Help */}
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl shadow-md border-2 border-blue-100 dark:border-blue-800/50 p-6 hover:shadow-lg transition-shadow">
              <h2 className="text-base font-bold text-gray-900 dark:text-dark-text mb-3 flex items-center gap-2">
                <HelpCircle size={18} className="text-isla-primary" aria-hidden="true" />
                {t('databases.needHelp')}
              </h2>
              <div className="space-y-4 text-sm">
                <p className="text-gray-700 dark:text-dark-text-secondary leading-relaxed font-medium">
                  {t('databases.helpText')}
                </p>
                <div className="space-y-2 pt-2 border-t-2 border-blue-200 dark:border-blue-700/50">
                  <a href="#" className="flex items-center gap-2 text-isla-primary dark:text-isla-accent hover:text-isla-secondary dark:hover:text-isla-primary font-medium hover:translate-x-1 transition-all">
                    <ExternalLink size={14} />
                    {t('databases.searchTutorial')}
                  </a>
                  <a href="#" className="flex items-center gap-2 text-isla-primary dark:text-isla-accent hover:text-isla-secondary dark:hover:text-isla-primary font-medium hover:translate-x-1 transition-all">
                    <ExternalLink size={14} />
                    {t('databases.citationGuide')}
                  </a>
                  <a href="#" className="flex items-center gap-2 text-isla-primary dark:text-isla-accent hover:text-isla-secondary dark:hover:text-isla-primary font-medium hover:translate-x-1 transition-all">
                    <ExternalLink size={14} />
                    {t('databases.contactLibrary')}
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className="lg:col-span-3">
            {/* Header with Title and Filter Toggle */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-2">
                  {selectedCategory === 'all' ? t('databases.allDatabases') : categories.find(cat => cat.id === selectedCategory)?.label}
                </h2>
                <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                  {filteredDatabases.length} {t('databases.found')}
                </p>
              </div>

              {/* Open Access Filter Toggle */}
              <div className="flex items-center gap-2 sm:gap-3 bg-white dark:bg-dark-bg-secondary border-2 border-gray-200 dark:border-dark-border rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 shadow-sm hover:shadow-md transition-all">
                <Unlock
                  size={18}
                  className={`flex-shrink-0 transition-colors ${showOpenOnly ? 'text-green-600 dark:text-green-400' : 'text-gray-400 dark:text-dark-text-muted'}`}
                  aria-hidden="true"
                />
                <label
                  htmlFor="open-access-toggle"
                  className="text-xs sm:text-sm font-bold text-gray-700 dark:text-dark-text-secondary cursor-pointer select-none whitespace-nowrap"
                >
                  {t('databases.onlyOpenAccess')}
                </label>
                <button
                  id="open-access-toggle"
                  role="switch"
                  aria-checked={showOpenOnly}
                  onClick={handleToggleOpenOnly}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-2 ${
                    showOpenOnly
                      ? 'bg-green-600 dark:bg-green-500'
                      : 'bg-gray-200 dark:bg-gray-600'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      showOpenOnly ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {filteredDatabases.map((database) => {
                const AccessIcon = getAccessIcon(database.access);
                const isOpenAccess = database.access === 'open';

                return (
                  <article
                    key={database.id}
                    className={`database-item rounded-xl shadow-md border-2 p-6 hover:shadow-xl transition-all duration-200 relative overflow-hidden ${
                      isOpenAccess
                        ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700 hover:border-green-400 dark:hover:border-green-600'
                        : 'bg-white dark:bg-dark-bg-secondary border-gray-200 dark:border-dark-border hover:border-gray-300 dark:hover:border-dark-border'
                    }`}
                  >
                    {/* Open Access Badge */}
                    {isOpenAccess && (
                      <div className="absolute top-0 right-0">
                        <div className="bg-gradient-to-br from-green-600 to-green-700 dark:from-green-500 dark:to-green-600 text-white px-4 py-1.5 rounded-bl-xl shadow-lg">
                          <div className="flex items-center gap-1.5">
                            <Unlock size={14} aria-hidden="true" />
                            <span className="text-xs font-bold uppercase tracking-wide">{t('databases.freeAccess')}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start justify-between mb-4 gap-4 mt-2">
                      <div className="flex items-start space-x-4 flex-1">
                        <div className={`w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md ${
                          isOpenAccess
                            ? 'bg-gradient-to-br from-green-500 to-green-600 dark:from-green-600 dark:to-green-700'
                            : 'bg-gradient-to-br from-isla-primary to-isla-primary-dark'
                        }`}>
                          <Database size={28} className="text-white" aria-hidden="true" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-dark-text">
                              {database.name}
                            </h3>
                            {database.featured && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-isla-gold/10 dark:bg-isla-gold/20 border border-isla-gold/30 rounded-full">
                                <Star size={14} className="text-isla-gold" aria-hidden="true" />
                                <span className="text-xs font-bold text-isla-gold">{t('databases.highlight')}</span>
                              </span>
                            )}
                          </div>

                          <p className="text-gray-600 dark:text-dark-text-secondary mb-3">
                            {database.description}
                          </p>

                          <div className="flex flex-wrap gap-2 mb-4">
                            {database.subjects.map((subject, index) => (
                              <span
                                key={index}
                                className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold border ${
                                  isOpenAccess
                                    ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700'
                                    : 'bg-gray-50 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text border-gray-200 dark:border-dark-border'
                                }`}
                              >
                                {subject}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-dark-text-muted">
                            <div className={`flex items-center space-x-1 ${isOpenAccess ? 'text-green-700 dark:text-green-300 font-medium' : ''}`}>
                              <AccessIcon size={14} aria-hidden="true" className={isOpenAccess ? 'text-green-700 dark:text-green-300' : ''} />
                              <span>{database.access === 'open' ? t('databases.openAccess') : t('databases.institutionalAccess')}</span>
                            </div>
                            <div className="flex items-center space-x-1.5">
                              <Users size={14} aria-hidden="true" className="text-gray-500 dark:text-dark-text-muted" />
                              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getUsageColor(database.usage)}`}>
                                {database.usage === 'high' ? t('databases.highUsageLabel') :
                                  database.usage === 'medium' ? t('databases.mediumUsageLabel') : t('databases.lowUsageLabel')}
                              </span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock size={14} aria-hidden="true" />
                              <span>{t('databases.updated')}: {new Date(database.lastUpdated).toLocaleDateString('pt-PT')}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDatabaseAccess(database)}
                        className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all hover:scale-105 active:scale-95 ${
                          isOpenAccess
                            ? 'bg-gradient-to-r from-green-600 to-green-700 dark:from-green-500 dark:to-green-600 text-white focus:ring-green-500'
                            : 'bg-gradient-to-r from-isla-primary to-isla-primary-dark text-white focus:ring-isla-primary'
                        }`}
                        aria-label={`${t('databases.access')} ${database.name}`}
                      >
                        <span>{t('databases.access')}</span>
                        <ExternalLink size={16} aria-hidden="true" />
                      </button>
                    </div>

                    <div className={`border-t pt-4 mt-4 ${
                      isOpenAccess
                        ? 'border-green-200 dark:border-green-800'
                        : 'border-gray-200 dark:border-dark-border'
                    }`}>
                      <div className="flex items-start flex-wrap gap-3 text-sm">
                        <span className="font-semibold text-gray-700 dark:text-dark-text-secondary">{t('databases.content')}:</span>
                        <div className="flex flex-wrap gap-2">
                          {database.contentTypes.map((type, index) => (
                            <span
                              key={index}
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                isOpenAccess
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-700'
                                  : 'bg-isla-primary/10 dark:bg-isla-primary/20 text-isla-primary dark:text-isla-accent border border-isla-primary/30 dark:border-isla-primary/40'
                              }`}
                            >
                              {type}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredDatabases.length === 0 && (
              <div className="bg-white dark:bg-dark-bg-secondary rounded-xl border-2 border-gray-200 dark:border-dark-border shadow-sm p-12 text-center">
                <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 dark:bg-dark-bg-tertiary rounded-full flex items-center justify-center">
                  <Database size={40} className="text-gray-400 dark:text-dark-text-muted" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-3">{t('databases.noDatabasesFound')}</h3>
                <p className="text-gray-600 dark:text-dark-text-secondary max-w-md mx-auto leading-relaxed">
                  {t('databases.noResultsMessage')}
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setShowOpenOnly(false);
                    announce(t('databases.filtersCleared'));
                  }}
                  className="mt-6 px-6 py-3 bg-gradient-to-r from-isla-primary to-isla-primary-dark text-white font-bold rounded-xl shadow-md hover:shadow-lg hover:scale-105 transition-all focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-2"
                >
                  {t('databases.clearFilters')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasesDadosPage;
