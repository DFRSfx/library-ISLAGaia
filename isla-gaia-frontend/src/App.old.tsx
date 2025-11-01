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
import { HelpPage } from './components/HelpPage';
import { BookDetailPage } from './components/BookDetailPage';
import { AppBreadcrumb } from './components/AppBreadcrumb';
import { ToastConfig } from './components/ToastConfig';
import { useLanguage } from './contexts/LanguageContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { ResourceItem } from './types/library';

function App() {
  const { t, language } = useLanguage();
  const [currentView, setCurrentView] = useState('catalog');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({
    area: '',
    type: '',
    availability: '',
    language: '',
    year: ''
  });
  const [searchResults, setSearchResults] = useState<ResourceItem[]>([]);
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
  const [categoryData, setCategoryData] = useState<any>(null);
  const mainContentRef = useRef<HTMLDivElement>(null);
  const prevFiltersRef = useRef(selectedFilters);
  const prevSearchRef = useRef(searchQuery);
  const prevViewRef = useRef(currentView);
  const hasFetchedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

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

  // Check for book parameter in URL and open book details
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get('book');

    if (bookId) {
      // Open the book detail page
      setSelectedBookId(bookId);
      setCurrentView('book-detail');

      // Remove the query parameter from URL without refreshing the page
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);

      announce(t('bookDetail.loading') || 'Carregando detalhes do livro...');
    }
  }, []);

  // Auto logout after 15 minutes of inactivity
  useEffect(() => {
  let inactivityTimeout: ReturnType<typeof setTimeout>;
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
          role: userData.role,
          profile_img: userData.profile_img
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

  // Initial data fetch on mount
  useEffect(() => {
    fetchResources();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch category data when viewing a dynamic category
  useEffect(() => {
    if (currentView.startsWith('category-')) {
      const categoryId = currentView.replace('category-', '');
      // Only fetch if categoryId is numeric (dynamic category)
      if (/^\d+$/.test(categoryId)) {
        fetchCategoryData(categoryId);
        // Update the area filter to match the selected category
        setSelectedFilters(prev => ({
          ...prev,
          area: categoryId
        }));
      }
    } else {
      // Clear category data and area filter when not viewing a category
      setCategoryData(null);
      if (currentView === 'catalog') {
        // Clear area filter when returning to catalog
        setSelectedFilters(prev => ({
          ...prev,
          area: ''
        }));
      }
    }
  }, [currentView]);

  // Fetch category data from backend
  const fetchCategoryData = async (categoryId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/categories/${categoryId}`);

      if (response.ok) {
        const category = await response.json();

        // Fetch resource count for this category
        const countResponse = await fetch(`${API_BASE_URL}/books?category_id=${categoryId}`);
        let resourceCount = 0;
        if (countResponse.ok) {
          const countData = await countResponse.json();
          resourceCount = countData.data?.length || 0;
        }

        setCategoryData({
          id: category.id,
          nome: category.nome,
          descricao: category.descricao,
          resourceCount
        });
      }
    } catch (error) {
      console.error('Failed to fetch category data:', error);
    }
  };

  // Fetch resources from backend
  const fetchResources = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    try {
      setIsLoading(true);
      const params = new URLSearchParams();

      if (searchQuery) params.append('search', searchQuery);
      if (selectedFilters.type) {
        const typeMap: { [key: string]: string } = {
          'Livro': 'book',
          'Artigo': 'article',
          'Tese': 'thesis',
          'Multimédia': 'multimedia',
          'Documento': 'document'
        };
        params.append('type', typeMap[selectedFilters.type] || selectedFilters.type.toLowerCase());
      }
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

      // Map current view to category filter
      if (currentView.startsWith('category-')) {
        // Extract category ID from the view
        const categoryId = currentView.replace('category-', '');
        // Only filter if categoryId is numeric (dynamic category)
        if (/^\d+$/.test(categoryId)) {
          params.append('category_id', categoryId);
        }
      } else if (selectedFilters.area) {
        if (/^\d+$/.test(selectedFilters.area)) {
          params.append('category_id', selectedFilters.area);
        } else {
          // Fallback to name-based filter when only a label is available
          params.append('categorias', selectedFilters.area);
        }
      }

      const url = `${API_BASE_URL}/books?${params}`;

      const response = await fetch(url, { signal: controller.signal });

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

          // Parse imagens if it's a JSON string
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
        announce(`${transformedResults.length} resultados encontrados`);
      } else {
        // Se o backend retornar erro, limpar resultados
        console.warn('Backend returned an error');
        setSearchResults([]);
        if (!controller.signal.aborted) {
          announce('Erro ao carregar resultados');
        }
      }
    } catch (error) {
      if ((error as any)?.name === 'AbortError') {
        return;
      }
      console.error('Failed to fetch resources:', error);
      // Em caso de erro, limpar resultados
      setSearchResults([]);
      announce('Erro ao conectar com o servidor');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  // Search functionality - handle changes after mount
  useEffect(() => {
    // Skip the first run - it's handled by the mount effect
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      prevFiltersRef.current = selectedFilters;
      prevViewRef.current = currentView;
      prevSearchRef.current = searchQuery;
      return;
    }

    const filtersChanged = JSON.stringify(prevFiltersRef.current) !== JSON.stringify(selectedFilters);
    const viewChanged = prevViewRef.current !== currentView;
    const searchChanged = prevSearchRef.current !== searchQuery;

    // Debounce search query changes
    if (searchChanged && !filtersChanged && !viewChanged) {
      const debounceTimeout = setTimeout(() => {
        fetchResources();
        prevFiltersRef.current = selectedFilters;
        prevViewRef.current = currentView;
        prevSearchRef.current = searchQuery;
      }, 300);

      return () => clearTimeout(debounceTimeout);
    }

    // Fetch immediately for filter or view changes
    if (filtersChanged || viewChanged || searchChanged) {
      fetchResources();
      prevFiltersRef.current = selectedFilters;
      prevViewRef.current = currentView;
      prevSearchRef.current = searchQuery;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedFilters, currentView]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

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

  const handleViewBookDetails = (bookId: string) => {
    setSelectedBookId(bookId);
    setCurrentView('book-detail');
  };

  const handleBackFromBookDetail = () => {
    setSelectedBookId(null);
    setCurrentView('catalog');
  };

  const renderMainContent = () => {
    // Book Detail View
    if (currentView === 'book-detail' && selectedBookId) {
      return (
        <BookDetailPage
          bookId={selectedBookId}
          onBack={handleBackFromBookDetail}
          announce={announce}
        />
      );
    }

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
                    onViewDetails={handleViewBookDetails}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'databases':
        return <DatabasesPage announce={announce} />;

      case 'profile':
        return <UserProfile user={user} setUser={setUser} announce={announce} onNavigateToHelp={() => setCurrentView('help')} />;

      case 'admin':
        return <AdminPanel user={user} announce={announce} />;

      case 'help':
        return <HelpPage />;

      default:
        // Handle dynamic category views
        if (currentView.startsWith('category-')) {
          const categoryId = currentView.replace('category-', '');
          const categoryName = categoryData?.nome || categoryId
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');

          return (
            <AreaPage
              area={categoryName}
              results={searchResults}
              query={searchQuery}
              selectedFilters={selectedFilters}
              setSelectedFilters={setSelectedFilters}
              announce={announce}
              isLoading={isLoading}
              categoryData={categoryData}
            />
          );
        }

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

  const skipToMainContent = () => {
    mainContentRef.current?.focus();
    announce('Navegado para o conteúdo principal');
  };

  return (
    <FavoritesProvider user={user}>
      <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'dark' : ''}`}>
        {/* Skip to Main Content Link */}
        <a
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            skipToMainContent();
          }}
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-isla-primary focus:text-white focus:rounded focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-2"
        >
          Saltar para o conteúdo principal
        </a>

        {/* Toast Notifications */}
        <ToastConfig darkMode={darkMode} />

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
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />

        <Navigation
          currentView={currentView}
          setCurrentView={setCurrentView}
          announce={announce}
          user={user}
        />

        <aside role="complementary" aria-label="Controlos auxiliares">
          <AccessibilityControls
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            announce={announce}
          />

          <ScrollToTop announce={announce} />
        </aside>

        <main
          id="main-content"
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
    </FavoritesProvider>
  );
}

export default App;