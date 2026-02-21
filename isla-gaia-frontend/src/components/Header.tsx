import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, User, LogIn, LogOut, Shield, Moon, Sun, Menu, X, ChevronDown } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  user: any;
  onLogin: () => void;
  onLogout: () => void;
  announce: (message: string) => void;
  currentView: string;
  setCurrentView: (view: string) => void;
  darkMode?: boolean;
  setDarkMode?: (enabled: boolean) => void;
}

/**
 * Main application header component with search, navigation, and user controls
 *
 * Provides the top-level navigation bar with global search functionality, user profile access,
 * language selection, dark mode toggle, and admin panel access for authorized users.
 * Responsive design with separate layouts for desktop and mobile viewports.
 *
 * @param {string} searchQuery - Current search query value
 * @param {Function} setSearchQuery - Function to update search query
 * @param {any} user - Authenticated user object with profile, role, and type information
 * @param {Function} onLogin - Callback to trigger login modal
 * @param {Function} onLogout - Callback to handle user logout
 * @param {Function} announce - Function to announce messages to screen readers
 * @param {string} currentView - Current active view/page identifier
 * @param {Function} setCurrentView - Function to change current view
 * @param {boolean} [darkMode] - Current dark mode state
 * @param {Function} [setDarkMode] - Function to toggle dark mode
 *
 * @returns {JSX.Element} Complete header with all navigation and control elements
 *
 * @remarks
 * - Desktop layout: Horizontal menu with logo, search bar, and user controls
 * - Mobile layout: Compact header with hamburger menu drawer
 * - Language selector supports PT, EN, ES, FR with flag icons
 * - Admin panel button visible only for ADMIN and LIBRARIAN roles
 * - Search triggers navigation to catalog view when query is entered
 * - Profile displays user avatar, name, and user type
 */
export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  user,
  onLogin,
  onLogout,
  announce,
  currentView,
  setCurrentView,
  darkMode,
  setDarkMode
}) => {
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileMenuVisible, setIsMobileMenuVisible] = useState(false);
  const languageDropdownRef = useRef<HTMLDivElement>(null);
  const { language, setLanguage, t } = useLanguage();

  /**
   * Handles click outside the language dropdown to close it
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (languageDropdownRef.current && !languageDropdownRef.current.contains(event.target as Node)) {
        setIsLanguageMenuOpen(false);
      }
    };

    if (isLanguageMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isLanguageMenuOpen]);

  /**
   * Toggles between light and dark display modes
   *
   * @returns {void}
   *
   * @remarks
   * - Only functions if darkMode and setDarkMode props are provided
   * - Announces mode change to screen readers for accessibility
   * - Persists preference through parent component's state management
   */
  const toggleDarkMode = () => {
    if (setDarkMode && darkMode !== undefined) {
      const newState = !darkMode;
      setDarkMode(newState);
      announce(newState ? (t('accessibility.darkModeActive') || 'Modo escuro ativado') : (t('accessibility.lightModeActive') || 'Modo claro ativado'));
    }
  };

  /**
   * Handles search form submission
   *
   * @param {React.FormEvent} e - Form submission event
   * @returns {void}
   *
   * @remarks
   * - Prevents default form submission behavior
   * - Navigates to catalog view if not already there
   * - Only triggers if search query is not empty
   * - Announces search action to screen readers
   */
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navegar para o catálogo se não estivermos já lá
      if (currentView !== 'catalog') {
        setCurrentView('catalog');
      }
      announce(`Pesquisando por "${searchQuery}" no catálogo`);
    }
  };

  /**
   * Handles changes to the search input field
   *
   * @param {string} value - New search query value
   * @returns {void}
   *
   * @remarks
   * - Updates search query state
   * - Auto-navigates to catalog view when user types a search query
   * - Announces navigation to screen readers
   */
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    // Se há uma pesquisa ativa e não estamos no catálogo, navegar para lá
    if (value.trim() && currentView !== 'catalog') {
      setCurrentView('catalog');
      announce('Navegando para o catálogo');
    }
  };

  /**
   * Handles keyboard events on search input
   *
   * @param {React.KeyboardEvent} e - Keyboard event
   * @returns {void}
   *
   * @remarks
   * Triggers search submission when Enter key is pressed
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearchSubmit(e as any);
    }
  };

  const handleOpenMobileMenu = () => {
    setIsMobileMenuOpen(true);
    setTimeout(() => setIsMobileMenuVisible(true), 10);
  };

  const handleCloseMobileMenu = () => {
    setIsMobileMenuVisible(false);
    setTimeout(() => setIsMobileMenuOpen(false), 300);
  };

  /**
   * Changes the application language
   *
   * @async
   * @param {('pt'|'en'|'fr'|'es')} lang - Language code to switch to
   * @returns {Promise<void>}
   *
   * @remarks
   * - Updates language in context (persists to localStorage)
   * - Closes language selection menu
   * - Announces language change to screen readers
   * - Handles errors gracefully with console logging
   */
  const handleLanguageChange = async (lang: 'pt' | 'en' | 'fr' | 'es') => {
    try {
      await setLanguage(lang);
      setIsLanguageMenuOpen(false);
      const langName = lang === 'pt' ? 'Português' : lang === 'en' ? 'English' : lang === 'es' ? 'Español' : 'Français';
      announce(`Idioma alterado para ${langName}`);
    } catch (error) {
      console.error('Failed to change language:', error);
      announce('Erro ao alterar idioma');
    }
  };

  return (
    <header className="header bg-white dark:bg-dark-bg-secondary shadow-lg border-b border-gray-200 dark:border-dark-border" role="banner">
      <div className="container mx-auto px-4 py-4">
        {/* Desktop Layout */}
        <div className="hidden md:flex items-center justify-between">
          {/* Logo */}
          <div className="logo">
            <Link
              to="/"
              onClick={() => announce('Navegando para a página inicial')}
              className="flex items-center hover:opacity-90 focus:opacity-90 focus:outline-2 focus:outline-isla-primary transition-opacity"
              aria-label="ISLA Gaia - Biblioteca Digital - Página inicial"
            >
              <img
                src="/images/isla-gaia-logo.svg"
                alt="ISLA Gaia"
                className="h-20 w-auto dark:hidden"
                width="80"
                height="80"
              />
              <img
                src="/images/isla-gaia-logo-dark.svg"
                alt="ISLA Gaia"
                className="h-20 w-auto hidden dark:block"
                width="80"
                height="80"
              />
            </Link>
            <p className="text-xl font-medium text-gray-600 dark:text-dark-text-secondary ml-1 mt-1">{t('header.title')}</p>
          </div>

          {/* Global Search */}
          <div className="search-container flex-1 max-w-2xl mx-8">
            <form onSubmit={handleSearchSubmit} className="relative">
              <label htmlFor="global-search" className="sr-only">
                {t('header.search.label')}
              </label>
              <input
                id="global-search"
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('header.search.placeholder')}
                className="w-full px-4 py-3 pl-14 pr-4 min-h-[44px] text-gray-900 dark:text-dark-text bg-gray-50 dark:bg-dark-bg-tertiary border-2 border-gray-200 dark:border-dark-border rounded-lg focus:border-isla-primary focus:outline-none focus:ring-2 focus:ring-isla-primary/20 shadow-sm transition-all duration-200"
                aria-describedby="search-help"
              />
              <button
                type="submit"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent transition-[color] rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                aria-label={t('header.search.execute')}
                style={{ transform: 'translateY(-50%)' }}
              >
                <Search size={20} />
              </button>
              <div id="search-help" className="sr-only">
                {t('header.search.execute')}
              </div>
            </form>
          </div>

          {/* User Area */}
          <div className="user-area">
            {user ? (
              <div className="flex items-center space-x-2">
                {/* Language Selector */}
                <div className="relative" ref={languageDropdownRef}>
                  <button
                    onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                    className="flex items-center space-x-2 px-4 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors border-2 border-gray-200 dark:border-dark-border hover:border-isla-primary dark:hover:border-isla-accent shadow-sm"
                    aria-label="Selecionar idioma"
                    aria-expanded={isLanguageMenuOpen}
                  >
                    <img
                      src={`/images/flags/${language}.svg`}
                      alt={language === 'pt' ? 'Português' : language === 'en' ? 'English' : language === 'es' ? 'Español' : 'Français'}
                      className="w-5 h-5"
                      width="20"
                      height="20"
                    />
                    <span className="text-sm font-medium">{language === 'pt' ? 'PT' : language === 'en' ? 'EN' : language === 'es' ? 'ES' : 'FR'}</span>
                    <ChevronDown size={16} className={`text-gray-400 dark:text-dark-text-muted transition-transform duration-200 ${isLanguageMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isLanguageMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-lg shadow-lg border border-gray-200 dark:border-dark-border z-50">
                      <button
                        onClick={() => handleLanguageChange('pt')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/pt.svg"
                          alt="Português"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>Português</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('en')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/en.svg"
                          alt="English"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>English</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('es')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'es' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/es.svg"
                          alt="Español"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>Español</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('fr')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors rounded-b-lg flex items-center space-x-2 ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/fr.svg"
                          alt="Français"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>Français</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Profile Button with Image, Name and Type */}
                <Link
                  to="/perfil"
                  onClick={() => announce('Navegando para perfil do utilizador')}
                  className="flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-all duration-300 group border-2 border-gray-200 dark:border-dark-bg-tertiary hover:border-isla-primary dark:hover:border-isla-accent shadow-sm hover:shadow-md"
                  aria-label={t('header.profile')}
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-isla-primary flex items-center justify-center flex-shrink-0 ring-2 ring-white dark:ring-dark-bg-secondary group-hover:ring-isla-primary dark:group-hover:ring-isla-accent transition-all duration-300">
                    {user.profile_img ? (
                      <img
                        src={user.profile_img}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        width="32"
                        height="32"
                      />
                    ) : (
                      <User size={20} className="text-white" />
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text group-hover:text-isla-primary dark:group-hover:text-white transition-colors">{user.name}</p>
                    <p className="text-xs text-gray-600 dark:text-dark-text-secondary group-hover:text-isla-primary dark:group-hover:text-gray-300 transition-colors">{user.type ? t(`userType.${user.type}`) : ''}</p>
                  </div>
                </Link>

                {/* Admin Panel Button - Only visible for admins and librarians */}
                {(user.role?.toUpperCase() === 'ADMIN' || user.role?.toUpperCase() === 'LIBRARIAN') && (
                  <Link
                    to="/admin"
                    onClick={() => {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                      announce('Navegando para painel de administração');
                    }}
                    className="flex items-center space-x-2 px-4 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-white hover:bg-isla-primary dark:hover:text-dark-text dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary dark:focus:ring-isla-accent transition-all duration-300 group shadow-sm hover:shadow-lg border-2 border-gray-200 dark:border-dark-bg-tertiary hover:border-isla-primary dark:hover:border-gray-300"
                    aria-label={user.role?.toUpperCase() === 'LIBRARIAN' ? t('header.librarian') : t('header.admin')}
                    title="Painel de Administração"
                  >
                    <Shield size={20} className="flex-shrink-0" />
                    <span className="text-sm font-medium whitespace-nowrap">{user.role?.toUpperCase() === 'LIBRARIAN' ? (t('header.librarian') || 'Painel Bibliotecário') : (t('header.admin') || 'Painel Admin')}</span>
                  </Link>
                )}

                {/* Logout Button */}
                <button
                  onClick={onLogout}
                  className="group flex items-center space-x-0 hover:space-x-2 px-3 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-300 border-2 border-gray-200 dark:border-dark-border hover:border-red-500 dark:hover:border-red-300 shadow-sm overflow-hidden"
                  aria-label={t('header.logout')}
                >
                  <LogOut size={20} className="flex-shrink-0" />
                  <span className="max-w-0 group-hover:max-w-xs overflow-hidden transition-all duration-300 text-sm font-medium whitespace-nowrap">
                    {t('header.logout') || 'Sair'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                {/* Language Selector (for non-logged users) */}
                <div className="relative" ref={languageDropdownRef}>
                  <button
                    onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                    className="flex items-center space-x-2 px-4 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors border-2 border-gray-200 dark:border-dark-border hover:border-isla-primary dark:hover:border-isla-accent shadow-sm"
                    aria-label="Selecionar idioma"
                    aria-expanded={isLanguageMenuOpen}
                  >
                    <img
                      src={`/images/flags/${language}.svg`}
                      alt={language === 'pt' ? 'Português' : language === 'en' ? 'English' : language === 'es' ? 'Español' : 'Français'}
                      className="w-5 h-5"
                      width="20"
                      height="20"
                    />
                    <span className="text-sm font-medium">{language === 'pt' ? 'PT' : language === 'en' ? 'EN' : language === 'es' ? 'ES' : 'FR'}</span>
                    <ChevronDown size={16} className={`text-gray-400 dark:text-dark-text-muted transition-transform duration-200 ${isLanguageMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isLanguageMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-lg shadow-lg border border-gray-200 dark:border-dark-border z-50">
                      <button
                        onClick={() => handleLanguageChange('pt')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/pt.svg"
                          alt="Português"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>Português</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('en')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/en.svg"
                          alt="English"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>English</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('es')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'es' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/es.svg"
                          alt="Español"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>Español</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('fr')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors rounded-b-lg flex items-center space-x-2 ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="/images/flags/fr.svg"
                          alt="Français"
                          className="w-6 h-6"
                          width="24"
                          height="24"
                        />
                        <span>Français</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={onLogin}
                  className="flex items-center space-x-2 px-4 py-2 bg-isla-primary text-white hover:bg-isla-primary-dark rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary/20 transition-colors shadow-sm"
                  aria-label={t('header.login')}
                >
                  <LogIn size={20} />
                  <span>{t('header.login')}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Layout */}
        <div className="md:hidden">
          {/* Top Row - Logo and User Area */}
          <div className="flex items-start justify-between mb-4">
            <div className="logo">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentView('catalog');
                  announce('Navegando para a página inicial');
                }}
                className="flex items-center hover:opacity-90 focus:opacity-90 focus:outline-2 focus:outline-isla-primary transition-opacity"
                aria-label="ISLA Gaia - Biblioteca Digital - Página inicial"
              >
                <img
                  src="/images/isla-gaia-logo.svg"
                  alt="ISLA Gaia"
                  className="h-12 w-auto dark:hidden"
                />
                <img
                  src="/images/isla-gaia-logo-dark.svg"
                  alt="ISLA Gaia"
                  className="h-12 w-auto hidden dark:block"
                />  
              </a>
              <p className="text-sm font-medium text-gray-600 dark:text-dark-text-secondary ml-1 mt-1">{t('header.title')}</p>
            </div>

            {/* User Area Mobile - Hamburger Menu */}
            <div className="user-area">
              <button
                onClick={handleOpenMobileMenu}
                className="p-2 flex items-center justify-center text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                aria-label="Menu"
                aria-expanded={isMobileMenuOpen}
              >
                <Menu size={24} />
              </button>
            </div>
          </div>

          {/* Search Bar - Always Visible on Mobile */}
          <div className="search-container">
            <form onSubmit={handleSearchSubmit} className="relative">
              <label htmlFor="global-search-mobile" className="sr-only">
                {t('header.search.label')}
              </label>
              <input
                id="global-search-mobile"
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('header.search.placeholder')}
                className="w-full px-4 py-3 pl-14 pr-4 min-h-[44px] text-gray-900 dark:text-dark-text bg-gray-50 dark:bg-dark-bg-tertiary border-2 border-gray-200 dark:border-dark-border rounded-lg focus:border-isla-primary focus:outline-none focus:ring-2 focus:ring-isla-primary/20 shadow-sm transition-all duration-200 text-base"
                aria-describedby="search-help"
              />
              <button
                type="submit"
                className="absolute left-2 top-1/2 w-11 h-11 flex items-center justify-center text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent transition-[color] rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                aria-label="Executar pesquisa"
                style={{ transform: 'translateY(-50%)' }}
              >
                <Search size={20} />
              </button>
            </form>
          </div>

          {/* Mobile Menu Drawer */}
          {isMobileMenuOpen && (
            <>
              {/* Overlay */}
              <div
                className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] md:hidden transition-opacity duration-300 ease-out ${isMobileMenuVisible ? 'opacity-100' : 'opacity-0'}`}
                onClick={handleCloseMobileMenu}
                aria-hidden="true"
              />

              {/* Drawer */}
              <div className={`fixed top-0 right-0 h-full w-80 max-w-[85vw] bg-white dark:bg-dark-bg-secondary shadow-2xl z-[1000] md:hidden overflow-y-auto transform transition-transform duration-300 ease-out ${isMobileMenuVisible ? 'translate-x-0' : 'translate-x-full'}`}>
                {/* Drawer Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-dark-border">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text">Menu</h2>
                  <button
                    onClick={handleCloseMobileMenu}
                    className="p-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors"
                    aria-label="Fechar menu"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Drawer Content */}
                <div className="p-4 space-y-6">
                  {user ? (
                    <>
                      {/* User Profile Section */}
                      <Link
                        to="/perfil"
                        onClick={() => {
                          handleCloseMobileMenu();
                          announce('Navegando para perfil do utilizador');
                        }}
                        className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors border-2 border-gray-200 dark:border-dark-border hover:border-isla-primary dark:hover:border-isla-accent"
                      >
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-isla-primary flex items-center justify-center flex-shrink-0">
                          {user.profile_img ? (
                            <img src={user.profile_img} alt="Profile" className="w-full h-full object-cover" />
                          ) : (
                            <User size={24} className="text-white" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-dark-text truncate">{user.name}</p>
                          <p className="text-xs text-gray-600 dark:text-dark-text-secondary truncate">{user.type ? t(`userType.${user.type}`) : ''}</p>
                        </div>
                      </Link>

                      {/* Dark Mode Toggle with separator */}
                      {darkMode !== undefined && setDarkMode && (
                        <div className="border-t border-gray-200 dark:border-dark-border pt-4 mt-4">
                          <button
                            onClick={() => {
                              toggleDarkMode();
                            }}
                            className="w-full flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors text-left border-2 border-gray-200 dark:border-dark-border hover:border-isla-primary dark:hover:border-isla-accent"
                          >
                            <span className="text-sm font-medium text-gray-700 dark:text-dark-text">
                              {darkMode ? (t('accessibility.lightMode') || 'Modo Claro') : (t('accessibility.darkMode') || 'Modo Escuro')}
                            </span>
                            <div className="flex items-center space-x-2">
                              {darkMode ? <Sun size={18} className="text-gray-600 dark:text-dark-text-secondary" /> : <Moon size={18} className="text-gray-600 dark:text-dark-text-secondary" />}
                            </div>
                          </button>
                        </div>
                      )}

                      {/* Language Selector with separator */}
                      <div className="border-t border-gray-200 dark:border-dark-border pt-4 mt-4 space-y-1">
                        <p className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted px-3 py-1">{t('common.language') || 'Idioma'}</p>
                        <button
                          onClick={() => {
                            handleLanguageChange('pt');
                            handleCloseMobileMenu();
                          }}
                          className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20' : 'text-gray-700 dark:text-dark-text'}`}
                        >
                          <img src="/images/flags/pt.svg" alt="Português" className="w-6 h-6" />
                          <span className="text-sm font-medium">Português</span>
                        </button>
                        <button
                          onClick={() => {
                            handleLanguageChange('en');
                            handleCloseMobileMenu();
                          }}
                          className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20' : 'text-gray-700 dark:text-dark-text'}`}
                        >
                          <img src="/images/flags/en.svg" alt="English" className="w-6 h-6" />
                          <span className="text-sm font-medium">English</span>
                        </button>
                        <button
                          onClick={() => {
                            handleLanguageChange('fr');
                            handleCloseMobileMenu();
                          }}
                          className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20' : 'text-gray-700 dark:text-dark-text'}`}
                        >
                          <img src="/images/flags/fr.svg" alt="Français" className="w-6 h-6" />
                          <span className="text-sm font-medium">Français</span>
                        </button>
                        <button
                          onClick={() => {
                            handleLanguageChange('es');
                            handleCloseMobileMenu();
                          }}
                          className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors ${language === 'es' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20' : 'text-gray-700 dark:text-dark-text'}`}
                        >
                          <img src="/images/flags/es.svg" alt="Español" className="w-6 h-6" />
                          <span className="text-sm font-medium">Español</span>
                        </button>
                      </div>

                        {/* Admin Panel Button */}
                        {(user.role?.toUpperCase() === 'ADMIN' || user.role?.toUpperCase() === 'LIBRARIAN') && (
                          <Link
                            to="/admin"
                            onClick={() => {
                              handleCloseMobileMenu();
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                              announce('Navegando para painel de administração');
                            }}
                            className="w-full flex items-center space-x-3 p-4 hover:bg-isla-primary/10 dark:hover:bg-isla-accent/10 rounded-lg transition-all duration-300 text-isla-primary dark:text-isla-accent font-medium border-2 border-isla-primary/20 dark:border-isla-accent/20 hover:border-isla-primary dark:hover:border-isla-accent group"
                          >
                            <Shield size={20} className="group-hover:scale-110 transition-transform duration-300" />
                            <span className="text-sm">{user.role?.toUpperCase() === 'LIBRARIAN' ? (t('header.librarian') || 'Painel Bibliotecário') : (t('header.admin') || 'Painel Admin')}</span>
                            <span className="ml-auto text-xs bg-isla-primary/10 dark:bg-isla-accent/10 px-2 py-1 rounded-full">
                              {user.role?.toUpperCase() === 'ADMIN' ? 'Admin' : 'Bibliotecário'}
                            </span>
                          </Link>
                        )}

                        {/* Logout Button */}
                        <button
                          onClick={() => {
                            handleCloseMobileMenu();
                            onLogout();
                          }}
                          className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors text-red-600 dark:text-red-400 border-2 border-red-500 dark:border-red-400 shadow-sm"
                        >
                          <LogOut size={18} />
                          <span className="text-sm font-medium">{t('header.logout') || 'Sair'}</span>
                        </button>
                    </>
                  ) : (
                    <>
                      {/* Non-logged User */}
                      <div className="space-y-4">
                        {/* Dark Mode Toggle */}
                        {darkMode !== undefined && setDarkMode && (
                          <button
                            onClick={() => {
                              toggleDarkMode();
                            }}
                            className="w-full flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors text-left border-2 border-gray-200 dark:border-dark-border hover:border-isla-primary dark:hover:border-isla-accent"
                          >
                            <span className="text-sm font-medium text-gray-700 dark:text-dark-text">
                              {darkMode ? (t('accessibility.lightMode') || 'Modo Claro') : (t('accessibility.darkMode') || 'Modo Escuro')}
                            </span>
                            <div className="flex items-center space-x-2">
                              {darkMode ? <Sun size={18} className="text-gray-600 dark:text-dark-text-secondary" /> : <Moon size={18} className="text-gray-600 dark:text-dark-text-secondary" />}
                            </div>
                          </button>
                        )}

                        {/* Language Selector */}
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted px-3 py-1">{t('common.language') || 'Idioma'}</p>
                          <button
                            onClick={() => {
                              handleLanguageChange('pt');
                              handleCloseMobileMenu();
                            }}
                            className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20' : 'text-gray-700 dark:text-dark-text'}`}
                          >
                            <img src="/images/flags/pt.svg" alt="Português" className="w-6 h-6" />
                            <span className="text-sm font-medium">Português</span>
                          </button>
                          <button
                            onClick={() => {
                              handleLanguageChange('en');
                              handleCloseMobileMenu();
                            }}
                            className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20' : 'text-gray-700 dark:text-dark-text'}`}
                          >
                            <img src="/images/flags/en.svg" alt="English" className="w-6 h-6" />
                            <span className="text-sm font-medium">English</span>
                          </button>
                          <button
                            onClick={() => {
                              handleLanguageChange('fr');
                              handleCloseMobileMenu();
                            }}
                            className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20' : 'text-gray-700 dark:text-dark-text'}`}
                          >
                            <img src="/images/flags/fr.svg" alt="Français" className="w-6 h-6" />
                            <span className="text-sm font-medium">Français</span>
                          </button>
                        </div>

                        {/* Login Button */}
                        <button
                          onClick={() => {
                            handleCloseMobileMenu();
                            onLogin();
                          }}
                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-isla-primary text-white hover:bg-isla-primary-dark rounded-lg transition-colors shadow-sm"
                        >
                          <LogIn size={18} />
                          <span className="font-medium">{t('header.login') || 'Entrar'}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};