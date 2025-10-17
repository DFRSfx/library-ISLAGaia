import { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { SearchFilters } from './components/SearchFilters';
import { SearchResults } from './components/SearchResults';
import { Footer } from './components/Footer';
import { UserProfile } from './components/UserProfile';
import { AccessibilityControls } from './components/AccessibilityControls';
import { ScrollToTop } from './components/ScrollToTop';
import { AreaPage } from './components/AreaPage';
import { DatabasesPage } from './components/DatabasesPage';
import { AdminPanel } from './components/AdminPanel';
import { LoginModal } from './components/LoginModal';
import { ResetPasswordPage } from './components/ResetPasswordPage';
import { AppBreadcrumb } from './components/AppBreadcrumb';
import { useLanguage } from './contexts/LanguageContext';
import { mockData } from './data/mockData';
import { ResourceItem } from './types/library';

function App() {
  const { t, language } = useLanguage(); 
  const [currentView, setCurrentView] = useState('catalog');
  const [showResetPassword, setShowResetPassword] = useState(false);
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
  const [user, setUser] = useState<any>(null);
  const [announcements, setAnnouncements] = useState('');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const mainContentRef = useRef<HTMLDivElement>(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  // Refresh access token using refresh token
  const refreshAccessToken = async (): Promise<string | null> => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        return null;
      }

      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refreshToken })
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('authToken', data.token);
        return data.token;
      } else {
        // Refresh token is invalid, clear everything
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userData');
        setUser(null);
        return null;
      }
    } catch (error) {
      console.error('Failed to refresh token:', error);
      return null;
    }
  };

  // Check for existing authentication on app load
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      // Verify token and get user profile
      fetchUserProfile(token);
    }
  }, []);

  // Auto logout after 15 minutes of inactivity
  useEffect(() => {
    let inactivityTimeout: NodeJS.Timeout;
    const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes

    const resetInactivityTimer = () => {
      // Clear existing timeout
      clearTimeout(inactivityTimeout);

      // Set new timeout to logout user after 15 minutes of inactivity
      inactivityTimeout = setTimeout(() => {
        if (user) {
          console.log('User inactive for 15 minutes, logging out...');
          handleLogout();
          announce('Sessão expirada por inatividade. Por favor, faça login novamente.');
        }
      }, INACTIVITY_TIMEOUT);
    };

    // Add event listeners for user activity
    if (user) {
      const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];

      events.forEach(event => {
        window.addEventListener(event, resetInactivityTimer);
      });

      // Initial timer start
      resetInactivityTimer();

      return () => {
        clearTimeout(inactivityTimeout);
        events.forEach(event => {
          window.removeEventListener(event, resetInactivityTimer);
        });
      };
    }
  }, [user]);

  const fetchUserProfile = async (token: string, isRetry = false) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setUser({
          id: userData.id,
          name: userData.nome,
          type: userData.role === 'STUDENT' ? 'Estudante' :
            userData.role === 'LIBRARIAN' ? 'Bibliotecário' :
              userData.role === 'ADMIN' ? 'Administrador' : 'Utilizador',
          email: userData.email,
          accountType: userData.role,
          role: userData.role
        });
      } else if ((response.status === 401 || response.status === 403) && !isRetry) {
        // Token expired, try to refresh
        const newToken = await refreshAccessToken();
        if (newToken) {
          // Retry with new token
          await fetchUserProfile(newToken, true);
        } else {
          // Refresh failed, clear everything
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('userData');
          setUser(null);
        }
      } else {
        // Token is invalid, remove it
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userData');
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      if (!isRetry) {
        // Try refreshing token on error
        const newToken = await refreshAccessToken();
        if (newToken) {
          await fetchUserProfile(newToken, true);
        } else {
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('userData');
          setUser(null);
        }
      }
    }
  };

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

  // Check if we're on the reset password page
  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/reset-password') {
      setShowResetPassword(true);
    }
  }, []);

  // Fetch resources from backend or use mock data as fallback
  const fetchResources = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();

      if (searchQuery) params.append('search', searchQuery);
      if (selectedFilters.type) params.append('type', selectedFilters.type.toLowerCase());
      if (selectedFilters.language) {
        const langMap: { [key: string]: string } = {
          'Português': 'portuguese',
          'Inglês': 'english',
          'Espanhol': 'spanish',
          'Francês': 'french'
        };
        params.append('language', langMap[selectedFilters.language] || 'portuguese');
      }
      if (selectedFilters.availability) {
        const availMap: { [key: string]: string } = {
          'Disponível': 'available',
          'Emprestado': 'borrowed',
          'Só Digital': 'digital_only',
          'Reservado': 'reserved'
        };
        params.append('availability', availMap[selectedFilters.availability] || 'available');
      }
      if (selectedFilters.year) params.append('year', selectedFilters.year);

      // Map current view to area filter
      const areaMapping: { [key: string]: number } = {
        'management': 1, // Gestão e Economia
        'technology': 2, // Tecnologia e Multimédia
        'tourism': 3,    // Turismo e Hotelaria
        'communication': 4 // Comunicação
      };

      if (areaMapping[currentView]) {
        params.append('area', areaMapping[currentView].toString());
      } else if (selectedFilters.area) {
        // Map area name to ID - you'll need to implement this mapping
        params.append('area', selectedFilters.area);
      }

      const response = await fetch(`${API_BASE_URL}/books?${params}`);

      if (response.ok) {
        const data = await response.json();
        // Transform backend data to frontend format
        const transformedResults = data.data.map((item: any) => {
          // Map tipo to readable format
          const tipoMap: { [key: string]: string } = {
            'book': 'Livro',
            'article': 'Artigo',
            'thesis': 'Tese',
            'multimedia': 'Multimédia'
          };

          // Map idioma to readable format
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

          // Map disponibilidade_status to readable format
          const dispMap: { [key: string]: string } = {
            'disponivel': 'Disponível',
            'available': 'Disponível',
            'emprestado': 'Emprestado',
            'borrowed': 'Emprestado',
            'reservado': 'Reservado',
            'reserved': 'Reservado',
            'digital_only': 'Só Digital'
          };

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
            avaliacaoAcessibilidade: 'N/A'
          };
        });

        setSearchResults(transformedResults);
        announce(`${transformedResults.length} resultados encontrados`);
      } else {
        // Fallback to mock data if backend is not available
        console.warn('Backend not available, using mock data');
        applyMockFilters();
      }
    } catch (error) {
      console.error('Failed to fetch resources:', error);
      // Fallback to mock data
      applyMockFilters();
    } finally {
      setIsLoading(false);
    }
  };

  // Fallback function to filter mock data
  const applyMockFilters = () => {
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
  };

  // Search functionality
  useEffect(() => {
    const debounceTimeout = setTimeout(() => {
      fetchResources();
    }, 300); // Debounce search requests

    return () => clearTimeout(debounceTimeout);
  }, [searchQuery, selectedFilters, currentView]);

  const announce = (message: string) => {
    setAnnouncements(message);
    setTimeout(() => setAnnouncements(''), 100);
  };

  // Handle search query changes - clear filters when starting a new search
  const handleSearchQueryChange = (query: string) => {
    setSearchQuery(query);

    // If starting a new search, clear area-specific filters to show global results
    if (query.trim() && selectedFilters.area) {
      setSelectedFilters(prev => ({
        ...prev,
        area: ''
      }));
    }
  };

  const handleLogin = (userData: any) => {
    setUser(userData);
    setIsLoginModalOpen(false);

    // Redirect admin users to admin panel
    if (userData.accountType === 'admin') {
      setCurrentView('admin');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userData');
    setUser(null);
    announce('Logout realizado com sucesso');

    // Redirect to catalog if in admin area
    if (currentView === 'admin') {
      setCurrentView('catalog');
    }
  };

  const handleLoginClick = () => {
    setIsLoginModalOpen(true);
  };

  const renderMainContent = () => {
    switch (currentView) {
      case 'catalog':
        return (
          <div className="catalog-container">
            <div className="container mx-auto px-4 py-6">
              <AppBreadcrumb currentView={currentView} />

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
                    isLoading={isLoading}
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
            isLoading={isLoading}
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
            isLoading={isLoading}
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
            isLoading={isLoading}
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
            isLoading={isLoading}
          />
        );

      case 'databases':
        return <DatabasesPage announce={announce} />;

      case 'profile':
        return <UserProfile user={user} setUser={setUser} announce={announce} />;

      case 'admin':
        return <AdminPanel user={user} announce={announce} />;

      case 'help':
        return (
          <div className="container mx-auto px-4 py-8">
            <div className="max-w-4xl mx-auto">
              <AppBreadcrumb currentView={currentView} />

              <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text mb-6">{t('help.title')}</h1>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">{t('help.tutorialTitle')}</h2>
                    <ul className="space-y-3 text-gray-600 dark:text-dark-text-secondary">
                      <li>• {t('help.step1')}</li>
                      <li>• {t('help.step2')}</li>
                      <li>• {t('help.step3')}</li>
                      <li>• {t('help.step4')}</li>
                      <li>• {t('help.step5')}</li>
                    </ul>
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">{t('help.featuresTitle')}</h2>
                    <ul className="space-y-3 text-gray-600 dark:text-dark-text-secondary">
                      <li>• {t('help.feature1')}</li>
                      <li>• {t('help.feature2')}</li>
                      <li>• {t('help.feature3')}</li>
                      <li>• {t('help.feature4')}</li>
                      <li>• {t('help.feature5')}</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-8 p-6 bg-isla-primary/5 dark:bg-isla-primary/10 rounded-lg border border-isla-primary/20">
                  <h3 className="text-lg font-semibold text-isla-primary mb-3">{t('help.needHelpTitle')}</h3>
                  <p className="text-gray-600 dark:text-dark-text-secondary mb-6">
                    {t('help.needHelpDescription')}
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Email Contact */}
                    <div className="bg-white dark:bg-dark-bg-tertiary p-4 rounded-lg border border-gray-200 dark:border-dark-border">
                      <div className="flex items-center mb-2">
                        <svg className="w-5 h-5 text-isla-primary mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span className="font-semibold text-gray-900 dark:text-dark-text">{t('help.email')}</span>
                      </div>
                      <p className="text-isla-primary font-mono text-sm mb-3 select-all cursor-pointer">
                        {t('help.emailContact')}
                      </p>
                      {/* Mobile only button */}
                      <a
                        href={`mailto:${t('help.emailContact')}`}
                        className="md:hidden inline-flex items-center justify-center w-full px-4 py-3 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors font-medium"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        {t('help.sendEmail')}
                      </a>
                      {/* Desktop instruction */}
                      <p className="hidden md:block text-xs text-gray-500 dark:text-dark-text-muted italic">
                        {language === 'pt' ? 'Clique no email acima para copiar' : 'Click the email above to copy'}
                      </p>
                    </div>

                    {/* Phone Contact */}
                    <div className="bg-white dark:bg-dark-bg-tertiary p-4 rounded-lg border border-gray-200 dark:border-dark-border">
                      <div className="flex items-center mb-2">
                        <svg className="w-5 h-5 text-isla-primary mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        <span className="font-semibold text-gray-900 dark:text-dark-text">{t('help.telephone')}</span>
                      </div>
                      <p className="text-isla-primary font-mono text-sm mb-3 select-all cursor-pointer">
                        {'+351 227 155 853'}
                      </p>
                      {/* Mobile only button */}
                      <a
                        href={`tel:+351 227 155 853`}
                        className="md:hidden inline-flex items-center justify-center w-full px-4 py-3 border-2 border-isla-primary text-isla-primary hover:bg-isla-primary hover:text-white rounded-lg transition-colors font-medium mb-3"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        {t('help.callNow')}
                      </a>
                      {/* Legal disclaimer */}
                      <p className="text-xs text-gray-500 dark:text-dark-text-muted italic">
                        {t('help.phoneDisclaimer')}
                      </p>
                    </div>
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

  // Handle closing reset password page
  const handleCloseResetPassword = () => {
    setShowResetPassword(false);
    // Navigate back to home/catalog
    window.history.pushState({}, '', '/');
  };

  // If we're on the reset password page, show only that
  if (showResetPassword) {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <ResetPasswordPage onClose={handleCloseResetPassword} />
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'dark' : ''}`}>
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
        setSearchQuery={handleSearchQueryChange}
        user={user}
        onLogin={handleLoginClick}
        onLogout={handleLogout}
        announce={announce}
        currentView={currentView}
        setCurrentView={setCurrentView}
      />

      <Navigation
        currentView={currentView}
        setCurrentView={setCurrentView}
        announce={announce}
        user={user}
      />

      <AccessibilityControls
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        announce={announce}
      />

      <ScrollToTop announce={announce} />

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

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLogin={handleLogin}
        announce={announce}
      />

      {/* Global Loading Overlay */}
      {isLoading && (
        <div className="fixed top-0 left-0 right-0 z-40 bg-gray-100 dark:bg-dark-bg-secondary border-b border-gray-200 dark:border-dark-border">
          <div className="h-1 bg-isla-primary animate-pulse"></div>
        </div>
      )}
    </div>
  );
}

export default App;