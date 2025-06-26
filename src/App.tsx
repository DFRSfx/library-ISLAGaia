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
  const [highContrast, setHighContrast] = useState(false);
  const [user, setUser] = useState(null);
  const [announcements, setAnnouncements] = useState('');
  const mainContentRef = useRef<HTMLDivElement>(null);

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
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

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
                  <li><a href="#" className="text-isla-blue hover:text-isla-light">Início</a></li>
                  <li aria-hidden="true" className="text-gray-400">/</li>
                  <li aria-current="page" className="text-gray-600">Catálogo Geral</li>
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

      default:
        return (
          <div className="container mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Página em Desenvolvimento</h1>
            <p className="text-gray-600">Esta secção estará disponível em breve.</p>
          </div>
        );
    }
  };

  return (
    <div className={`min-h-screen ${highContrast ? 'high-contrast' : ''}`}>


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
        highContrast={highContrast}
        setHighContrast={setHighContrast}
        announce={announce}
      />

      <main
        ref={mainContentRef}
        tabIndex={-1}
        className="main-content"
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