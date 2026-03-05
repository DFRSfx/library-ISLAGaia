import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CatalogoPage } from './pages/CatalogoPage';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { ROUTES } from './routes';
import { getStorageItem, setStorageItem } from './utils/storage';

// Lazy load pages not needed on initial render
const NovidadesPage = lazy(() => import('./pages/NovidadesPage').then(m => ({ default: m.NovidadesPage })));
const LivroPage = lazy(() => import('./pages/LivroPage').then(m => ({ default: m.LivroPage })));
const PerfilPage = lazy(() => import('./pages/PerfilPage').then(m => ({ default: m.PerfilPage })));
const AreaPageWrapper = lazy(() => import('./pages/AreaPageWrapper').then(m => ({ default: m.AreaPageWrapper })));

// Lazy load heavy pages
const BasesDadosPage = lazy(() => import('./pages/BasesDadosPage'));
const AjudaPage = lazy(() => import('./pages/AjudaPage'));
const TermosCondicoesPage = lazy(() => import('./pages/TermosCondicoesPage'));
const PoliticaPrivacidadePage = lazy(() => import('./pages/PoliticaPrivacidadePage'));
const PoliticaCookiesPage = lazy(() => import('./pages/PoliticaCookiesPage'));
const MapaSitePage = lazy(() => import('./pages/MapaSitePage'));

// Admin layout and pages
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const UsersPage = lazy(() => import('./pages/admin/UsersPage'));
const BooksPage = lazy(() => import('./pages/admin/BooksPage'));
const LoansPage = lazy(() => import('./pages/admin/LoansPage'));
const ReservationsPage = lazy(() => import('./pages/admin/ReservationsPage'));
const RequirementsPage = lazy(() => import('./pages/admin/RequirementsPage'));
const OverdueLoansPage = lazy(() => import('./pages/admin/OverdueLoansPage'));
const AuditLogsPage = lazy(() => import('./pages/admin/AuditLogsPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));

// Define the key used to track if we should attempt to fetch user data
const AUTH_STORAGE_KEY = 'is_authenticated';

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-gray-600 dark:text-gray-400">Carregando...</p>
    </div>
  </div>
);

function AppContent() {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = getStorageItem('theme');
      // Default to light mode - only use dark if explicitly saved as 'dark'
      return saved === 'dark';
    }
    return false;
  });
  
  const [user, setUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  // Add a loading state to prevent flash of content while checking auth
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  const mapRoles = (roles: string | string[]): string => {
    const roleKeyMap: { [key: string]: string } = {
      'ADMIN': 'admin',
      'STUDENT': 'student',
      'PROFESSOR': 'professor',
      'TEACHER': 'teacher',
      'LIBRARIAN': 'librarian',
      'STAFF': 'staff'
    };

    let rolesArray: string[] = [];
    if (typeof roles === 'string') {
      rolesArray = roles.split(/[,\s]+/).map(r => r.trim().toUpperCase()).filter(r => r.length > 0);
    } else if (Array.isArray(roles)) {
      rolesArray = roles.map(r => r.trim().toUpperCase());
    }

    const mappedRoles = rolesArray
      .map(role => {
        const key = roleKeyMap[role];
        return key || role.toLowerCase();
      })
      .filter((value, index, self) => self.indexOf(value) === index);

    return mappedRoles.length > 0 ? mappedRoles.join('/') : 'student';
  };

  const normalizeUserData = (backendUser: any) => {
    if (!backendUser) return null;
    return {
      ...backendUser,
      name: backendUser.nome || backendUser.name,
      accountType: backendUser.role || backendUser.accountType,
      type: mapRoles(backendUser.role || backendUser.accountType || 'STUDENT')
    };
  };

  const refreshAccessToken = async (): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        return true;
      } else {
        // Refresh failed, user session is definitely invalid
        setUser(null);
        // Important: Remove the flag so we don't try again
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return false;
      }
    } catch (error) {
      setUser(null);
      return false;
    }
  };

  const fetchUserProfile = async (isRetry = false) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        const normalizedUser = normalizeUserData(data.user || data);
        setUser(normalizedUser);
        // Confirmed valid session, ensure flag is set
        setStorageItem(AUTH_STORAGE_KEY, 'true');
      } else if (response.status === 401 && !isRetry) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          return fetchUserProfile(true);
        } else {
          // 401 after refresh failed: clear user and flag
          setUser(null);
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      } else {
        // 401/403 or other errors: clear user and flag
        setUser(null);
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (error) {
      setUser(null);
      // On network error, we generally don't remove the key immediately 
      // in case it's just a temporary connection loss
    } finally {
      setIsAuthChecking(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      setUser(null);
      // Remove the auth flag
      localStorage.removeItem(AUTH_STORAGE_KEY);
      navigate('/');
    }
  };


  // Check for existing authentication on app load
  useEffect(() => {
    // FIX: Only attempt to fetch profile if we have a hint that the user is logged in.
    // This prevents 401/403 errors in the console for anonymous visitors.
    const isLikelyAuthenticated = getStorageItem(AUTH_STORAGE_KEY);

    if (isLikelyAuthenticated) {
      // Refresh token first to ensure it's valid before fetching profile
      // This prevents the initial 401 error on page load
      refreshAccessToken().then((success) => {
        if (success) {
          fetchUserProfile();
        } else {
          // Refresh failed, don't fetch profile
          setIsAuthChecking(false);
        }
      });
    } else {
      setIsAuthChecking(false);
      setUser(null);
    }
  }, []);

  // Listen for storage changes (e.g., logout from admin panel)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // If auth key was removed (logout), clear user state
      if (e.key === AUTH_STORAGE_KEY && e.newValue === null) {
        setUser(null);
      }
    };

    // Also listen for custom events from same window (since storage events don't fire in same tab)
    const handleAuthChange = () => {
      const isAuthenticated = getStorageItem(AUTH_STORAGE_KEY);
      if (!isAuthenticated) {
        setUser(null);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('auth-change', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, []);

  // Check for book parameter in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get('book');
    if (bookId) {
      navigate(`/livro/${bookId}`, { replace: true });
    }
  }, []);

  // Auto logout on inactivity
  // Concurrent login detection happens via the refreshAccessToken and fetchUserProfile flow
  // when tokens expire and refresh fails with 401
  useEffect(() => {
    let inactivityTimeout: ReturnType<typeof setTimeout>;
    const INACTIVITY_TIMEOUT = 15 * 60 * 1000;

    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimeout);
      inactivityTimeout = setTimeout(() => {
        if (user) {
          console.log('User inactive, logging out...');
          handleLogout();
        }
      }, INACTIVITY_TIMEOUT);
    };

    if (user) {
      const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
      events.forEach(event => window.addEventListener(event, resetInactivityTimer));
      resetInactivityTimer();
      return () => {
        clearTimeout(inactivityTimeout);
        events.forEach(event => window.removeEventListener(event, resetInactivityTimer));
      };
    }
  }, [user]);

  // Dark mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      setStorageItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      setStorageItem('theme', 'light');
    }
  }, [darkMode]);

  return (
    <FavoritesProvider user={user}>
      <Routes>
        {/* Public site */}
        <Route path="/" element={
          <Layout
            user={user}
            setUser={setUser}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            handleLogout={handleLogout}
            fetchUserProfile={fetchUserProfile}
            isAuthChecking={isAuthChecking}
          />
        }>
          <Route index element={<CatalogoPage />} />
          <Route path={ROUTES.NOVIDADES} element={
            <Suspense fallback={<PageLoader />}>
              <NovidadesPage />
            </Suspense>
          } />
          <Route path={ROUTES.LIVRO} element={
            <Suspense fallback={<PageLoader />}>
              <LivroPage />
            </Suspense>
          } />
          <Route path={ROUTES.PERFIL} element={
            <Suspense fallback={<PageLoader />}>
              <PerfilPage />
            </Suspense>
          } />
          <Route path={ROUTES.AREA} element={
            <Suspense fallback={<PageLoader />}>
              <AreaPageWrapper />
            </Suspense>
          } />
          <Route path={ROUTES.BASES_DADOS} element={
            <Suspense fallback={<PageLoader />}>
              <BasesDadosPage />
            </Suspense>
          } />
          <Route path={ROUTES.AJUDA} element={
            <Suspense fallback={<PageLoader />}>
              <AjudaPage />
            </Suspense>
          } />
          <Route path={ROUTES.TERMOS_CONDICOES} element={
            <Suspense fallback={<PageLoader />}>
              <TermosCondicoesPage />
            </Suspense>
          } />
          <Route path={ROUTES.POLITICA_PRIVACIDADE} element={
            <Suspense fallback={<PageLoader />}>
              <PoliticaPrivacidadePage />
            </Suspense>
          } />
          <Route path={ROUTES.POLITICA_COOKIES} element={
            <Suspense fallback={<PageLoader />}>
              <PoliticaCookiesPage />
            </Suspense>
          } />
          <Route path={ROUTES.MAPA_SITE} element={
            <Suspense fallback={<PageLoader />}>
              <MapaSitePage />
            </Suspense>
          } />
        </Route>

        {/* Admin panel - separate layout */}
        <Route path="/admin" element={
          <Suspense fallback={<PageLoader />}>
            <AdminLayout />
          </Suspense>
        }>
          <Route index element={<DashboardPage />} />
          <Route path="utilizadores" element={<UsersPage />} />
          <Route path="livros" element={<BooksPage />} />
          <Route path="emprestimos" element={<LoansPage />} />
          <Route path="reservas" element={<ReservationsPage />} />
          <Route path="requisicoes" element={<RequirementsPage />} />
          <Route path="atrasos" element={<OverdueLoansPage />} />
          <Route path="registos" element={<AuditLogsPage />} />
          <Route path="definicoes" element={<SettingsPage />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </FavoritesProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;