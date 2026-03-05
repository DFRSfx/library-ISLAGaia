import React, { useState, lazy, Suspense } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Navigation } from './Navigation';
import { ToastConfig } from './ToastConfig';
import { useLanguage } from '../contexts/LanguageContext';

// Lazy-load below-the-fold and on-demand components to shrink the entry JS bundle.
// None of these are needed for the initial above-the-fold paint.
const Footer = lazy(() => import('./Footer').then(m => ({ default: m.Footer })));
const AccessibilityControls = lazy(() => import('./AccessibilityControls').then(m => ({ default: m.AccessibilityControls })));
const ScrollToTop = lazy(() => import('./ScrollToTop').then(m => ({ default: m.ScrollToTop })));
const LoginModal = lazy(() => import('./LoginModal').then(m => ({ default: m.LoginModal })));

interface LayoutProps {
  user: any;
  setUser: (user: any) => void;
  darkMode: boolean;
  setDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  handleLogout: () => void;
  fetchUserProfile: () => void;
  isAuthChecking: boolean;
}

/**
 * Main application layout wrapper component
 *
 * Provides the core application structure with header, navigation, main content area,
 * footer, and auxiliary components like accessibility controls and scroll-to-top button.
 * Manages login modal state and coordinates view navigation.
 *
 * @param {any} user - Authenticated user object
 * @param {Function} setUser - Function to update user state
 * @param {boolean} darkMode - Current dark mode state
 * @param {Function} setDarkMode - Function to toggle dark mode
 * @param {string} searchQuery - Current global search query
 * @param {Function} setSearchQuery - Function to update search query
 * @param {Function} handleLogout - Callback to handle user logout
 * @param {Function} fetchUserProfile - Function to fetch user profile data with auth token
 *
 * @returns {JSX.Element} Complete application layout with nested routes
 *
 * @remarks
 * - Uses React Router's Outlet for nested route rendering
 * - Manages login modal visibility and success handling
 * - Coordinates navigation between different views/pages
 * - Provides announce function for screen reader accessibility
 * - Maps URL paths to view identifiers for Navigation component
 * - Includes ToastConfig for global toast notifications
 */
export const Layout: React.FC<LayoutProps> = ({
  user,
  setUser,
  darkMode,
  setDarkMode,
  searchQuery,
  setSearchQuery,
  handleLogout,
  fetchUserProfile,
  isAuthChecking,
}) => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [announcements, setAnnouncements] = useState('');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  /**
   * Announces a message to screen readers for accessibility
   *
   * @param {string} message - Message to be announced
   * @returns {void}
   *
   * @remarks
   * - Sets message in ARIA live region for screen reader detection
   * - Automatically clears message after 1 second to prevent repetition
   */
  const announce = (message: string) => {
    setAnnouncements(message);
    setTimeout(() => setAnnouncements(''), 1000);
  };

  /**
   * Opens the login modal
   *
   * @returns {void}
   *
   * @remarks
   * Announces modal opening to screen readers for accessibility
   */
  const handleLoginClick = () => {
    setIsLoginModalOpen(true);
    announce(t('auth.loginModalOpened'));
  };

  /**
   * Handles successful user login
   *
   * @async
   * @param {string} token - JWT authentication token (now stored in HTTP-only cookies on backend)
   * @param {string} refreshToken - JWT refresh token (now stored in HTTP-only cookies on backend)
   * @returns {Promise<void>}
   *
   * @remarks
   * - Tokens are now automatically stored as HTTP-only cookies by backend
   * - No longer need to store tokens in localStorage
   * - Fetches user profile data using cookie-based authentication
   * - Closes login modal
   * - Announces successful login to screen readers
   */
  const handleLoginSuccess = async (_token: string, _refreshToken: string) => {
    // Tokens are now in HTTP-only cookies, no need to store in localStorage
    await fetchUserProfile();
    setIsLoginModalOpen(false);
    announce(t('auth.loginSuccess'));
  };

  /**
   * Handles changes to the global search query
   *
   * @param {string} query - New search query value
   * @returns {void}
   *
   * @remarks
   * - Updates search query state
   * - Auto-navigates to home/catalog page when search is performed
   * - Includes search query in URL as query parameter for proper filtering
   * - Only navigates if query is non-empty and user is on a different page
   */
  const handleSearchQueryChange = (query: string) => {
    setSearchQuery(query);
    // If there's a search query, navigate to catalog with query parameter
    if (query.trim()) {
      if (location.pathname !== '/') {
        navigate(`/?q=${encodeURIComponent(query)}`);
      } else {
        // Already on catalog page, just update the URL
        navigate(`/?q=${encodeURIComponent(query)}`, { replace: true });
      }
    } else if (location.pathname === '/') {
      // Clear the query parameter if search is empty and on catalog
      navigate('/', { replace: true });
    }
  };

  /**
   * Maps current URL pathname to view identifier for Navigation component
   *
   * @returns {string} View identifier (catalog, book-detail, profile, admin, area, databases, help, reset-password)
   *
   * @remarks
   * Analyzes current URL path and returns corresponding view name used
   * by Navigation component to highlight active menu item
   */
  const getCurrentView = () => {
    if (location.pathname.startsWith('/livro/')) return 'book-detail';
    if (location.pathname === '/perfil') return 'profile';
    if (location.pathname.startsWith('/admin')) return 'admin';
    if (location.pathname.startsWith('/area/')) return 'area';
    if (location.pathname === '/bases-de-dados') return 'databases';
    if (location.pathname === '/ajuda') return 'help';
    return 'catalog';
  };

  /**
   * Navigates to a specific view by name
   *
   * @param {string} view - View identifier to navigate to
   * @returns {void}
   *
   * @remarks
   * - Maps view names to URL paths and triggers navigation
   * - Uses React Router's navigate function
   * - Supported views: catalog, profile, admin, databases, help
   * - Area view requires separate handling with area name parameter
   */
  const setCurrentView = (view: string) => {
    switch (view) {
      case 'catalog':
        navigate('/');
        break;
      case 'profile':
        navigate('/perfil');
        break;
      case 'admin':
        navigate('/admin');
        break;
      case 'databases':
        navigate('/bases-de-dados');
        break;
      case 'help':
        navigate('/ajuda');
        break;
      case 'area':
        // This needs an area name, handle separately
        break;
      default:
        navigate('/');
    }
  };

  return (
    <div className={`app min-h-screen flex flex-col ${darkMode ? 'dark' : ''}`}>
      <ToastConfig />

      <div
        role="status"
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
        currentView={getCurrentView()}
        setCurrentView={setCurrentView}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      <Navigation
        currentView={getCurrentView()}
        user={user}
        announce={announce}
      />

      <main className="flex-grow bg-gray-50 dark:bg-dark-bg min-h-[60vh]" role="main">
        <Outlet context={{ user, setUser, announce, isAuthChecking }} />
      </main>

      <Suspense fallback={null}>
        <Footer />
      </Suspense>

      <Suspense fallback={null}>
        <AccessibilityControls
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          announce={announce}
        />
      </Suspense>

      <Suspense fallback={null}>
        <ScrollToTop announce={announce} />
      </Suspense>

      <Suspense fallback={null}>
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
          announce={announce}
        />
      </Suspense>
    </div>
  );
};
