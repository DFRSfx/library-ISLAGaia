import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CatalogoPage } from './pages/CatalogoPage';
import { LivroPage } from './pages/LivroPage';
import { PerfilPage } from './pages/PerfilPage';
import { AdminPage } from './pages/AdminPage';
import { AreaPageWrapper } from './pages/AreaPageWrapper';
import { BasesDadosPage } from './pages/BasesDadosPage';
import { AjudaPage } from './pages/AjudaPage';
import { RecuperarSenhaPage } from './pages/RecuperarSenhaPage';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { useLanguage } from './contexts/LanguageContext';
import { ROUTES } from './routes';

function AppContent() {
  const navigate = useNavigate();
  const { t, onLanguageChange, offLanguageChange } = useLanguage();
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });
  const [user, setUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  // Map role types using translation system
  const mapRoles = (roles: string | string[]): string => {
    const roleKeyMap: { [key: string]: string } = {
      'ADMIN': 'accountType.admin',
      'STUDENT': 'accountType.student',
      'PROFESSOR': 'accountType.professor',
      'TEACHER': 'accountType.teacher',
      'LIBRARIAN': 'accountType.librarian',
      'STAFF': 'accountType.staff',
      'RESEARCHER': 'accountType.researcher'
    };

    // If roles is a string, split by comma or space
    let rolesArray: string[] = [];
    if (typeof roles === 'string') {
      rolesArray = roles.split(/[,\s]+/).map(r => r.trim().toUpperCase()).filter(r => r.length > 0);
    } else if (Array.isArray(roles)) {
      rolesArray = roles.map(r => r.trim().toUpperCase());
    }

    // Map each role using translation system
    const mappedRoles = rolesArray
      .map(role => {
        const translationKey = roleKeyMap[role];
        return translationKey ? t(translationKey) : role;
      })
      .filter((value, index, self) => self.indexOf(value) === index); // Remove duplicates

    // Join with '/'
    return mappedRoles.length > 0 ? mappedRoles.join('/') : t('accountType.student');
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

  const fetchUserProfile = async (token: string, isRetry = false) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const normalizedUser = normalizeUserData(data.user || data);
        setUser(normalizedUser);
        localStorage.setItem('userData', JSON.stringify(normalizedUser));
      } else if (response.status === 401 && !isRetry) {
        const newToken = await refreshAccessToken();
        if (newToken) {
          return fetchUserProfile(newToken, true);
        } else {
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('userData');
          setUser(null);
        }
      } else {
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userData');
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userData');
    setUser(null);
    navigate('/');
  };

  // Check for existing authentication on app load
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      fetchUserProfile(token);
    }
  }, []);

  // Update user type translation when language changes
  useEffect(() => {
    const handleLanguageChange = () => {
      if (user) {
        const newType = mapRoles(user.accountType || 'STUDENT');
        // Only update if the type actually changed to avoid unnecessary re-renders
        if (newType !== user.type) {
          setUser((prevUser: any) => ({
            ...prevUser,
            type: newType
          }));
        }
      }
    };

    onLanguageChange(handleLanguageChange);

    return () => {
      offLanguageChange(handleLanguageChange);
    };
  }, [user?.accountType, onLanguageChange, offLanguageChange]); // Only re-register if accountType changes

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
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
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
          <Route path={ROUTES.LIVRO} element={<LivroPage />} />
          <Route path={ROUTES.PERFIL} element={<PerfilPage />} />
          <Route path={ROUTES.ADMIN} element={<AdminPage />} />
          <Route path={ROUTES.AREA} element={<AreaPageWrapper />} />
          <Route path={ROUTES.BASES_DADOS} element={<BasesDadosPage />} />
          <Route path={ROUTES.AJUDA} element={<AjudaPage />} />
          <Route path={ROUTES.RECUPERAR_SENHA} element={<RecuperarSenhaPage />} />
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
