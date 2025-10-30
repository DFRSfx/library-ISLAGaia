import React, { useState } from 'react';
import {
  Database,
  ExternalLink,
  Search,
  BookOpen,
  FileText,
  Globe,
  Lock,
  Unlock,
  Star,
  Clock,
  Users,
  TrendingUp
} from 'lucide-react';
import { AppBreadcrumb } from './AppBreadcrumb';

interface DatabasesPageProps {
  announce: (message: string) => void;
}

export const DatabasesPage: React.FC<DatabasesPageProps> = ({ announce }) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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
      url: 'https://www.ebsco.com/products/research-databases/tourism-hospitality-complete',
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
      name: 'Directory of Open Access Journals (DOAJ)',
      category: 'open',
      description: 'Diretório de revistas académicas de acesso aberto de alta qualidade.',
      access: 'open',
      subjects: ['Multidisciplinar'],
      contentTypes: ['Artigos', 'Revistas'],
      url: 'https://doaj.org',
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
    }
  ];

  const categories = [
    { id: 'all', label: 'Todas as Bases', count: databases.length },
    { id: 'multidisciplinary', label: 'Multidisciplinares', count: databases.filter(db => db.category === 'multidisciplinary').length },
    { id: 'business', label: 'Gestão e Economia', count: databases.filter(db => db.category === 'business').length },
    { id: 'technology', label: 'Tecnologia', count: databases.filter(db => db.category === 'technology').length },
    { id: 'tourism', label: 'Turismo', count: databases.filter(db => db.category === 'tourism').length },
    { id: 'communication', label: 'Comunicação', count: databases.filter(db => db.category === 'communication').length },
    { id: 'open', label: 'Acesso Aberto', count: databases.filter(db => db.category === 'open').length },
    { id: 'institutional', label: 'Institucionais', count: databases.filter(db => db.category === 'institutional').length }
  ];

  const filteredDatabases = databases.filter(db => {
    const matchesCategory = selectedCategory === 'all' || db.category === selectedCategory;
    const matchesSearch = searchQuery === '' ||
      db.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      db.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      db.subjects.some(subject => subject.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const getAccessIcon = (access: string) => {
    return access === 'open' ? Unlock : Lock;
  };

  const getUsageColor = (usage: string) => {
    switch (usage) {
      case 'high': return 'text-green-600 bg-green-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-gray-600 bg-gray-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    const category = categories.find(cat => cat.id === categoryId);
    announce(`Categoria alterada para ${category?.label}. ${filteredDatabases.length} bases de dados encontradas.`);
  };

  const handleDatabaseAccess = (database: any) => {
    announce(`Abrindo ${database.name} em nova janela`);
    // In a real implementation, this would open the database URL
  };

  return (
    <div className="databases-page">
      {/* Header */}
      <div className="bg-gradient-to-br from-isla-primary to-isla-secondary text-white py-12">
        <div className="container mx-auto px-4">
          <AppBreadcrumb currentView="databases" />

          <div className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
              <Database size={32} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">Bases de Dados</h1>
              <p className="text-lg text-white/90 max-w-3xl">
                Acesso a recursos eletrónicos especializados para apoio à investigação e estudo académico.
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4 text-center">
              <Database size={24} className="mx-auto mb-2 text-white/80" aria-hidden="true" />
              <h3 className="font-semibold text-sm mb-1">Total de Bases</h3>
              <p className="text-xs text-white/70">{databases.length} disponíveis</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4 text-center">
              <Unlock size={24} className="mx-auto mb-2 text-white/80" aria-hidden="true" />
              <h3 className="font-semibold text-sm mb-1">Acesso Aberto</h3>
              <p className="text-xs text-white/70">{databases.filter(db => db.access === 'open').length} bases</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4 text-center">
              <Star size={24} className="mx-auto mb-2 text-white/80" aria-hidden="true" />
              <h3 className="font-semibold text-sm mb-1">Em Destaque</h3>
              <p className="text-xs text-white/70">{databases.filter(db => db.featured).length} bases</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4 text-center">
              <TrendingUp size={24} className="mx-auto mb-2 text-white/80" aria-hidden="true" />
              <h3 className="font-semibold text-sm mb-1">Mais Utilizadas</h3>
              <p className="text-xs text-white/70">{databases.filter(db => db.usage === 'high').length} bases</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-1 space-y-6" role="complementary">
            {/* Search */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Pesquisar Bases</h2>
              <div className="relative">
                <label htmlFor="database-search" className="sr-only">
                  Pesquisar bases de dados
                </label>
                <input
                  id="database-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nome ou assunto..."
                  className="w-full px-4 py-2 pl-10 border border-gray-300 dark:border-dark-border rounded-md focus:outline-none focus:ring-2 focus:ring-isla-gold focus:border-transparent bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text"
                />
                <Search
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted"
                  size={16}
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Categories */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Categorias</h2>
              <div className="space-y-2">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryChange(category.id)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-isla-gold ${selectedCategory === category.id
                      ? 'bg-isla-blue text-white'
                      : 'text-gray-600 dark:text-dark-text-secondary hover:text-isla-blue dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary'
                      }`}
                    aria-pressed={selectedCategory === category.id}
                  >
                    <div className="flex justify-between items-center">
                      <span>{category.label}</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${selectedCategory === category.id
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-500 dark:text-dark-text-muted'
                        }`}>
                        {category.count}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Help */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Precisa de Ajuda?</h2>
              <div className="space-y-3 text-sm">
                <p className="text-gray-600 dark:text-dark-text-secondary">
                  Para aceder às bases de dados institucionais, utilize as suas credenciais do ISLA Gaia.
                </p>
                <div className="space-y-2">
                  <a href="#" className="block text-isla-blue hover:text-isla-secondary dark:text-isla-accent dark:hover:text-isla-primary">
                    Tutorial de Pesquisa
                  </a>
                  <a href="#" className="block text-isla-blue hover:text-isla-secondary dark:text-isla-accent dark:hover:text-isla-primary">
                    Guia de Citação
                  </a>
                  <a href="#" className="block text-isla-blue hover:text-isla-secondary dark:text-isla-accent dark:hover:text-isla-primary">
                    Contactar Biblioteca
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className="lg:col-span-3">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-2">
                {selectedCategory === 'all' ? 'Todas as Bases de Dados' : categories.find(cat => cat.id === selectedCategory)?.label}
              </h2>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                {filteredDatabases.length} bases de dados encontradas
              </p>
            </div>

            <div className="space-y-6">
              {filteredDatabases.map((database) => {
                const AccessIcon = getAccessIcon(database.access);

                return (
                  <article
                    key={database.id}
                    className="database-item bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start space-x-4 flex-1">
                        <div className="w-12 h-12 bg-isla-light rounded-lg flex items-center justify-center flex-shrink-0">
                          <Database size={24} className="text-white" aria-hidden="true" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                              {database.name}
                            </h3>
                            {database.featured && (
                              <Star size={16} className="text-isla-gold" aria-label="Base em destaque" />
                            )}
                          </div>

                          <p className="text-gray-600 dark:text-dark-text-secondary mb-3">
                            {database.description}
                          </p>

                          <div className="flex flex-wrap gap-2 mb-3">
                            {database.subjects.map((subject, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-dark-bg-tertiary text-gray-800 dark:text-dark-text"
                              >
                                {subject}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-dark-text-muted">
                            <div className="flex items-center space-x-1">
                              <AccessIcon size={14} aria-hidden="true" />
                              <span>{database.access === 'open' ? 'Acesso Aberto' : 'Acesso Institucional'}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Users size={14} aria-hidden="true" />
                              <span className={`px-2 py-1 rounded-full text-xs ${getUsageColor(database.usage)}`}>
                                {database.usage === 'high' ? 'Alta utilização' :
                                  database.usage === 'medium' ? 'Média utilização' : 'Baixa utilização'}
                              </span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock size={14} aria-hidden="true" />
                              <span>Atualizada: {new Date(database.lastUpdated).toLocaleDateString('pt-PT')}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDatabaseAccess(database)}
                        className="flex items-center space-x-2 px-4 py-2 bg-isla-blue text-white rounded-lg hover:bg-isla-secondary focus:outline-none focus:ring-2 focus:ring-isla-gold transition-colors"
                        aria-label={`Aceder a ${database.name}`}
                      >
                        <span>Aceder</span>
                        <ExternalLink size={16} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-dark-border pt-4">
                      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-dark-text-muted">
                        <div className="flex items-center space-x-4">
                          <span>Tipos de conteúdo:</span>
                          <div className="flex space-x-2">
                            {database.contentTypes.map((type, index) => (
                              <span key={index} className="text-isla-blue dark:text-isla-accent">
                                {type}{index < database.contentTypes.length - 1 ? ',' : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredDatabases.length === 0 && (
              <div className="text-center py-12">
                <Database size={48} className="mx-auto text-gray-400 dark:text-dark-text-muted mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-dark-text mb-2">Nenhuma base de dados encontrada</h3>
                <p className="text-gray-600 dark:text-dark-text-secondary">
                  Tente ajustar os filtros ou termo de pesquisa.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};