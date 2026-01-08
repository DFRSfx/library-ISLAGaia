import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CatalogoPage } from './pages/CatalogoPage';
import { NovidadesPage } from './pages/NovidadesPage';
import { LivroPage } from './pages/LivroPage';
import { PerfilPage } from './pages/PerfilPage';
import { AdminPage } from './pages/AdminPage';
import { AreaPageWrapper } from './pages/AreaPageWrapper';
import { BasesDadosPage } from './pages/BasesDadosPage';
import { AjudaPage } from './pages/AjudaPage';
import { RecuperarSenhaPage } from './pages/RecuperarSenhaPage';
import { TermosCondicoesPage } from './pages/TermosCondicoesPage';
import { PoliticaPrivacidadePage } from './pages/PoliticaPrivacidadePage';
import { PoliticaCookiesPage } from './pages/PoliticaCookiesPage';
import { MapaSitePage } from './pages/MapaSitePage';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { ROUTES } from './routes';
import { getStorageItem, setStorageItem } from './utils/storage';

function AppContent() {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = getStorageItem('theme');
      return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });
  const [user, setUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  // Map role types to translation keys (without translating)
  const mapRoles = (roles: string | string[]): string => {
    const roleKeyMap: { [key: string]: string } = {
      'ADMIN': 'admin',
      'STUDENT': 'student',
      'PROFESSOR': 'professor',
      'TEACHER': 'teacher',
      'LIBRARIAN': 'librarian',
      'STAFF': 'staff',
      'RESEARCHER': 'researcher'
    };

    // If roles is a string, split by comma or space
    let rolesArray: string[] = [];
    if (typeof roles === 'string') {
      rolesArray = roles.split(/[,\s]+/).map(r => r.trim().toUpperCase()).filter(r => r.length > 0);
    } else if (Array.isArray(roles)) {
      rolesArray = roles.map(r => r.trim().toUpperCase());
    }

    // Map each role to its key
    const mappedRoles = rolesArray
      .map(role => {
        const key = roleKeyMap[role];
        return key || role.toLowerCase();
      })
      .filter((value, index, self) => self.indexOf(value) === index); // Remove duplicates

    // Join with '/'
    return mappedRoles.length > 0 ? mappedRoles.join('/') : 'student';
  };

  // Normalize user data from backend to frontend format
  const normalizeUserData = (backendUser: any) => {
    if (!backendUser) return null;

    return {
      ...backendUser,
      name: backendUser.nome || backendUser.name,
      accountType: backendUser.role || backendUser.accountType,
      type: mapRoles(backendUser.role || backendUser.accountType || 'STUDENT')
    };
  };

  // Refresh access token using refresh token cookie
  const refreshAccessToken = async (): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include', // Include cookies in request
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        // Cookie was set by backend, no need to do anything else
        return true;
      } else {
        // Token refresh failed, user needs to login again
        setUser(null);
        return false;
      }
    } catch (error) {
      console.error('Failed to refresh token:', error);
      setUser(null);
      return false;
    }
  };

  const fetchUserProfile = async (isRetry = false) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        credentials: 'include', // Include cookies in request
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const normalizedUser = normalizeUserData(data.user || data);
        setUser(normalizedUser);
      } else if (response.status === 401 && !isRetry) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          return fetchUserProfile(true);
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
    }
  };

  const handleLogout = async () => {
    try {
      // Call logout endpoint to clear cookies on backend
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      // Clear local state regardless of API response
      setUser(null);
      navigate('/');
    }
  };

  // Check for existing authentication on app load
  useEffect(() => {
    // Try to fetch user profile using cookie if it exists
    // If user is not authenticated, this will silently fail and user stays logged out
    fetchUserProfile();
  }, []);

  // Check for book parameter in URL and redirect
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get('book');

    if (bookId) {
      navigate(`/livro/${bookId}`, { replace: true });
    }
  }, []);

  // Auto logout after 15 minutes of inactivity
  useEffect(() => {
    let inactivityTimeout: ReturnType<typeof setTimeout>;
    const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes

    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimeout);

      inactivityTimeout = setTimeout(() => {
        if (user) {
          console.log('User inactive for 15 minutes, logging out...');
          handleLogout();
        }
      }, INACTIVITY_TIMEOUT);
    };

    if (user) {
      const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];

      events.forEach(event => {
        window.addEventListener(event, resetInactivityTimer);
      });

      resetInactivityTimer();

      return () => {
        clearTimeout(inactivityTimeout);
        events.forEach(event => {
          window.removeEventListener(event, resetInactivityTimer);
        });
      };
    }
  }, [user]);

  // Apply dark mode class to body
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
          />
        }>
          <Route index element={<CatalogoPage />} />
          <Route path={ROUTES.NOVIDADES} element={<NovidadesPage />} />
          <Route path={ROUTES.LIVRO} element={<LivroPage />} />
          <Route path={ROUTES.PERFIL} element={<PerfilPage />} />
          <Route path={ROUTES.ADMIN} element={<AdminPage />} />
          <Route path={ROUTES.AREA} element={<AreaPageWrapper />} />
          <Route path={ROUTES.BASES_DADOS} element={<BasesDadosPage />} />
          <Route path={ROUTES.AJUDA} element={<AjudaPage />} />
          <Route path={ROUTES.RECUPERAR_SENHA} element={<RecuperarSenhaPage />} />
          <Route path={ROUTES.TERMOS_CONDICOES} element={<TermosCondicoesPage />} />
          <Route path={ROUTES.POLITICA_PRIVACIDADE} element={<PoliticaPrivacidadePage />} />
          <Route path={ROUTES.POLITICA_COOKIES} element={<PoliticaCookiesPage />} />
          <Route path={ROUTES.MAPA_SITE} element={<MapaSitePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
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
