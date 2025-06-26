import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { SearchFilters } from './components/SearchFilters';
import { SearchResults } from './components/SearchResults';
import { Footer } from './components/Footer';
import { UserProfile } from './components/UserProfile';
import { AccessibilityControls } from './components/AccessibilityControls';
import { AreaPage } from './components/AreaPage';
import { DatabasesPage } from './components/DatabasesPage';
import { mockData } from './data/mockData';
import { ResourceItem } from './types/library';

function App() {
  const [currentView, setCurrentView] = useState('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({
    area: '',
    type: '',
    availability: '',
    language: '',
    year: ''
  });
  const [searchResults, setSearchResults] = useState<ResourceItem[]>(mockData);
  const [darkMode, setDarkMode] = useState(() => {
    // Check for saved theme preference or default to light mode
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });
  const [highContrast, setHighContrast] = useState(false);
  const [user, setUser] = useState(null);
  const [announcements, setAnnouncements] = useState('');
  const mainContentRef = useRef<HTMLDivElement>(null);

  // Apply theme to document
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const root = document.documentElement;
      if (darkMode) {
        root.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        root.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
    }
  }, [darkMode]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + K for search focus
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('global-search');
        searchInput?.focus();
        announce('Campo de pesquisa focado');
      }

      // Ctrl/Cmd + H for accessibility help
      if ((e.ctrlKey || e.metaKey) && e.key === 'h') {
        e.preventDefault();
        announce('Ajuda de acessibilidade: Use Tab para navegar, Enter para ativar, Escape para fechar');
      }

      // Ctrl/Cmd + M for main menu
      if ((e.ctrlKey || e.metaKey) && e.key === 'm') {
        e.preventDefault();
        const mainNav = document.getElementById('main-navigation');
        const firstLink = mainNav?.querySelector('a, button');
        (firstLink as HTMLElement)?.focus();
        announce('Menu principal focado');
      }

      // Ctrl/Cmd + D for dark mode toggle
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        setDarkMode(!darkMode);
        announce(darkMode ? 'Modo claro ativado' : 'Modo escuro ativado');
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [darkMode]);

  // Search functionality
  useEffect(() => {
    let filtered = mockData;

    // Filter by current view area if it's an area-specific view
    const areaMapping: { [key: string]: string } = {
      'management': 'Gestão e Economia',
      'technology': 'Tecnologia e Multimédia',
      'tourism': 'Turismo e Hotelaria',
      'communication': 'Comunicação'
    };

    if (areaMapping[currentView]) {
      filtered = filtered.filter(item => item.area === areaMapping[currentView]);
    }

    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.autores.some(author => author.toLowerCase().includes(searchQuery.toLowerCase())) ||
        item.palavrasChave.some(keyword => keyword.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    if (selectedFilters.area) {
      filtered = filtered.filter(item => item.area === selectedFilters.area);
    }

    if (selectedFilters.type) {
      filtered = filtered.filter(item => item.tipo === selectedFilters.type);
    }

    if (selectedFilters.availability) {
      filtered = filtered.filter(item => item.disponibilidade === selectedFilters.availability);
    }

    if (selectedFilters.language) {
      filtered = filtered.filter(item => item.idioma === selectedFilters.language);
    }

    if (selectedFilters.year) {
      filtered = filtered.filter(item => item.ano.toString() === selectedFilters.year);
    }

    setSearchResults(filtered);
    announce(`${filtered.length} resultados encontrados`);
  }, [searchQuery, selectedFilters, currentView]);

  const announce = (message: string) => {
    setAnnouncements(message);
    setTimeout(() => setAnnouncements(''), 100);
  };



  const renderMainContent = () => {
    switch (currentView) {
      case 'catalog':
        return (
          <div className="catalog-container">
            <div className="container mx-auto px-4 py-6">
              <nav aria-label="Breadcrumb" className="breadcrumb mb-6">
                <ol className="flex items-center space-x-2 text-sm">
                  <li><a href="#" className="text-isla-primary hover:text-isla-accent transition-colors">Início</a></li>
                  <li aria-hidden="true" className="text-gray-400">/</li>
                  <li aria-current="page" className="text-gray-600 dark:text-dark-text-secondary">Catálogo Geral</li>
                </ol>
              </nav>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <aside className="lg:col-span-1" role="complementary" aria-label="Filtros de pesquisa">
                  <SearchFilters
                    selectedFilters={selectedFilters}
                    setSelectedFilters={setSelectedFilters}
                    announce={announce}
                  />
                </aside>

                <div className="lg:col-span-3">
                  <SearchResults
                    results={searchResults}
                    query={searchQuery}
                    announce={announce}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'management':
        return (
          <AreaPage
            area="Gestão e Economia"
            results={searchResults}
            query={searchQuery}
            selectedFilters={selectedFilters}
            setSelectedFilters={setSelectedFilters}
            announce={announce}
          />
        );

      case 'technology':
        return (
          <AreaPage
            area="Tecnologia e Multimédia"
            results={searchResults}
            query={searchQuery}
            selectedFilters={selectedFilters}
            setSelectedFilters={setSelectedFilters}
            announce={announce}
          />
        );

      case 'tourism':
        return (
          <AreaPage
            area="Turismo e Hotelaria"
            results={searchResults}
            query={searchQuery}
            selectedFilters={selectedFilters}
            setSelectedFilters={setSelectedFilters}
            announce={announce}
          />
        );

      case 'communication':
        return (
          <AreaPage
            area="Comunicação"
            results={searchResults}
            query={searchQuery}
            selectedFilters={selectedFilters}
            setSelectedFilters={setSelectedFilters}
            announce={announce}
          />
        );

      case 'databases':
        return <DatabasesPage announce={announce} />;

      case 'profile':
        return <UserProfile user={user} announce={announce} />;

      case 'help':
        return (
          <div className="container mx-auto px-4 py-8">
            <div className="max-w-4xl mx-auto">
              <nav aria-label="Breadcrumb" className="breadcrumb mb-6">
                <ol className="flex items-center space-x-2 text-sm">
                  <li><a href="#" className="text-isla-primary hover:text-isla-accent transition-colors">Início</a></li>
                  <li aria-hidden="true" className="text-gray-400">/</li>
                  <li aria-current="page" className="text-gray-600 dark:text-dark-text-secondary">Tutorial e Suporte</li>
                </ol>
              </nav>

              <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text mb-6">Tutorial e Suporte</h1>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">Como Usar a Biblioteca</h2>
                    <ul className="space-y-3 text-gray-600 dark:text-dark-text-secondary">
                      <li>• Utilize a barra de pesquisa para encontrar recursos</li>
                      <li>• Aplique filtros para refinar os resultados</li>
                      <li>• Navegue pelas diferentes áreas de conhecimento</li>
                      <li>• Aceda às bases de dados especializadas</li>
                      <li>• Faça login para gerir os seus empréstimos</li>
                    </ul>
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">Atalhos de Teclado</h2>
                    <ul className="space-y-3 text-gray-600 dark:text-dark-text-secondary">
                      <li>• <kbd className="px-2 py-1 bg-gray-100 dark:bg-dark-bg-tertiary rounded text-xs">Ctrl+K</kbd> - Focar pesquisa</li>
                      <li>• <kbd className="px-2 py-1 bg-gray-100 dark:bg-dark-bg-tertiary rounded text-xs">Ctrl+D</kbd> - Alternar modo escuro</li>
                      <li>• <kbd className="px-2 py-1 bg-gray-100 dark:bg-dark-bg-tertiary rounded text-xs">Ctrl+M</kbd> - Focar menu principal</li>
                      <li>• <kbd className="px-2 py-1 bg-gray-100 dark:bg-dark-bg-tertiary rounded text-xs">Ctrl+H</kbd> - Ajuda de acessibilidade</li>
                      <li>• <kbd className="px-2 py-1 bg-gray-100 dark:bg-dark-bg-tertiary rounded text-xs">Tab</kbd> - Navegar entre elementos</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-8 p-6 bg-isla-primary/5 dark:bg-isla-primary/10 rounded-lg border border-isla-primary/20">
                  <h3 className="text-lg font-semibold text-isla-primary mb-3">Precisa de Mais Ajuda?</h3>
                  <p className="text-gray-600 dark:text-dark-text-secondary mb-4">
                    A nossa equipa está disponível para o ajudar com qualquer questão sobre a biblioteca digital.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href="mailto:biblioteca@islagaia.pt"
                      className="inline-flex items-center px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors"
                    >
                      Contactar por Email
                    </a>
                    <a
                      href="tel:+351223456789"
                      className="inline-flex items-center px-4 py-2 border border-isla-primary text-isla-primary hover:bg-isla-primary hover:text-white rounded-lg transition-colors"
                    >
                      Contactar por Telefone
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-4">Página em Desenvolvimento</h1>
              <p className="text-gray-600 dark:text-dark-text-secondary">Esta secção estará disponível em breve.</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${highContrast ? 'high-contrast' : ''} ${darkMode ? 'dark' : ''}`}>
      {/* Screen Reader Announcements */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcements}
      </div>

      <Header
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        user={user}
        setUser={setUser}
        announce={announce}
      />

      <Navigation
        currentView={currentView}
        setCurrentView={setCurrentView}
        announce={announce}
      />

      <AccessibilityControls
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        highContrast={highContrast}
        setHighContrast={setHighContrast}
        announce={announce}
      />

      <main
        ref={mainContentRef}
        tabIndex={-1}
        className="main-content bg-gray-50 dark:bg-dark-bg transition-colors duration-300"
        role="main"
        aria-label="Conteúdo principal"
      >
        {renderMainContent()}
      </main>

      <Footer />
    </div>
  );
}

export default App;