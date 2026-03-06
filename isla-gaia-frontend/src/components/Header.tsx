import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, User, LogIn, LogOut, Shield, Moon, Menu, X, ChevronDown, Check, ChevronRight } from 'lucide-react';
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
  setDarkMode?: React.Dispatch<React.SetStateAction<boolean>>;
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
    if (setDarkMode) {
      setDarkMode((prev: boolean) => !prev);
      announce(!darkMode ? (t('accessibility.darkModeActive') || 'Modo escuro ativado') : (t('accessibility.lightModeActive') || 'Modo claro ativado'));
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
      <div className="container mx-auto px-4 py-4 min-h-[112px] md:min-h-[144px]">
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
                width="178"
                height="80"
                fetchpriority="high"
              />
              <img
                src="/images/isla-gaia-logo-dark.svg"
                alt="ISLA Gaia"
                className="h-20 w-auto hidden dark:block"
                width="178"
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
          <div className="user-area min-w-[160px] flex justify-end">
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
                  width="107"
                  height="48"
                />
                <img
                  src="/images/isla-gaia-logo-dark.svg"
                  alt="ISLA Gaia"
                  className="h-12 w-auto hidden dark:block"
                  width="107"
                  height="48"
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
                className={`fixed inset-0 bg-black/75 z-[999] md:hidden transition-opacity duration-300 ease-out ${isMobileMenuVisible ? 'opacity-100' : 'opacity-0'}`}
                onClick={handleCloseMobileMenu}
                aria-hidden="true"
              />

              {/* Drawer (Usando a tag semântica <aside> para painéis laterais/menus) */}
              <aside 
                role="dialog"
                aria-modal="true"
                aria-labelledby="mobile-menu-title"
                className={`fixed top-0 right-0 h-full w-[85vw] max-w-sm bg-gray-50 dark:bg-dark-bg-secondary shadow-2xl z-[1000] md:hidden flex flex-col transform transition-transform duration-300 ease-out ${isMobileMenuVisible ? 'translate-x-0' : 'translate-x-full'}`}
              >
                
                {/* Drawer Header (<header> do menu) */}
                <header className="flex items-center justify-between p-5 bg-white dark:bg-dark-bg-tertiary border-b border-gray-200 dark:border-dark-border shrink-0">
                  <h2 id="mobile-menu-title" className="text-xl font-bold text-gray-900 dark:text-dark-text tracking-tight">
                    Menu
                  </h2>
                  <button
                    onClick={handleCloseMobileMenu}
                    className="p-2 -mr-2 flex items-center justify-center text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark-bg-secondary rounded-full transition-colors focus:ring-2 focus:ring-isla-primary focus:outline-none"
                    aria-label="Fechar menu"
                    autoFocus
                  >
                    <X size={24} aria-hidden="true" />
                  </button>
                </header>

                {/* Drawer Content (<nav> principal) */}
                <nav className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-8">
                  <div className="space-y-6">

                    {/* 1. Secção de Perfil e Administração */}
                    {user && (
                      <section aria-labelledby="profile-heading">
                        <h3 id="profile-heading" className="px-1 mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          {t('header.profile') || 'A Minha Conta'}
                        </h3>
                        <div className="bg-white dark:bg-dark-bg-tertiary rounded-xl shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                          
                          {/* Link do Perfil */}
                          <Link
                            to="/perfil"
                            onClick={() => { handleCloseMobileMenu(); announce('Navegando para perfil'); }}
                            className="w-full flex items-center space-x-3 p-4 border-b border-gray-100 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-secondary transition-colors focus:outline-none focus:bg-gray-50 dark:focus:bg-dark-bg-secondary"
                          >
                            <div className="w-10 h-10 rounded-full overflow-hidden bg-isla-primary flex items-center justify-center ring-2 ring-white dark:ring-dark-bg-secondary shrink-0">
                              {user.profile_img ? (
                                <img src={user.profile_img} alt={`Avatar de ${user.name}`} className="w-full h-full object-cover" />
                              ) : (
                                <User size={20} className="text-white" aria-hidden="true" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <p className="text-sm font-semibold text-gray-900 dark:text-dark-text truncate">
                                {user.name}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-dark-text-secondary truncate">
                                {user.type ? t(`userType.${user.type}`) : ''}
                              </p>
                            </div>
                            <ChevronRight size={18} className="text-gray-400 shrink-0" aria-hidden="true" /> 
                          </Link>

                          {/* Link do Painel de Administração / Bibliotecário */}
                          {(user.role?.toUpperCase() === 'ADMIN' || user.role?.toUpperCase() === 'LIBRARIAN') && (
                            <Link
                              to="/admin"
                              onClick={() => { handleCloseMobileMenu(); window.scrollTo(0, 0); }}
                              className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-dark-bg-secondary transition-colors focus:outline-none focus:bg-gray-50 dark:focus:bg-dark-bg-secondary"
                            >
                              <div className="w-10 h-10 rounded-xl bg-isla-primary/10 dark:bg-isla-primary/20 flex items-center justify-center shrink-0">
                                <Shield size={20} className="text-isla-primary dark:text-isla-accent" aria-hidden="true" />
                              </div>
                              <div className="flex-1 text-left min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-dark-text truncate">
                                  {user.role?.toUpperCase() === 'LIBRARIAN' ? (t('header.librarian') || 'Painel Bibliotecário') : (t('header.admin') || 'Painel Admin')}
                                </p>
                              </div>
                              <ChevronRight size={18} className="text-gray-400 shrink-0" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </section>
                    )}

                    {/* 2. Secção de Idiomas */}
                    <section aria-labelledby="lang-heading">
                      <h3 id="lang-heading" className="px-1 mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('common.language') || 'Idioma'}
                      </h3>
                      {/* Lista <ul> e <li> para agrupamento semântico */}
                      <ul className="bg-white dark:bg-dark-bg-tertiary rounded-xl shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden m-0 p-0 list-none">
                        {[
                          { code: 'pt', label: 'Português' },
                          { code: 'en', label: 'English' },
                          { code: 'fr', label: 'Français' },
                          { code: 'es', label: 'Español' }
                        ].map((l) => (
                          <li key={l.code} className="border-b border-gray-100 dark:border-dark-border last:border-0 m-0 p-0">
                            <button
                              onClick={() => { handleLanguageChange(l.code as 'pt' | 'en' | 'fr' | 'es'); handleCloseMobileMenu(); }}
                              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-dark-bg-secondary transition-colors focus:outline-none focus:bg-gray-50 dark:focus:bg-dark-bg-secondary"
                              aria-current={language === l.code ? 'true' : 'false'}
                            >
                              <div className="flex items-center space-x-4">
                                <img src={`/images/flags/${l.code}.svg`} alt="" className="w-6 h-6 rounded-[4px] object-cover shrink-0" aria-hidden="true" />
                                <span className={`text-base ${language === l.code ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-600 dark:text-gray-300'}`}>
                                  {l.label}
                                </span>
                              </div>
                              {language === l.code && <Check size={20} strokeWidth={2.5} className="text-isla-primary shrink-0" aria-hidden="true" />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>

                    {/* 3. Secção de Definições Visuais (Dark Mode) */}
                    {darkMode !== undefined && setDarkMode && (
                      <section aria-labelledby="settings-heading">
                        <h3 id="settings-heading" className="px-1 mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          {t('adminPanel.settings') || 'Definições Visuais'}
                        </h3>
                        <div className="bg-white dark:bg-dark-bg-tertiary rounded-xl shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                          <label className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-dark-bg-secondary transition-colors cursor-pointer focus-within:ring-2 focus-within:ring-inset focus-within:ring-isla-primary">
                            <div className="flex items-center space-x-3">
                              <Moon size={20} className="text-gray-500 dark:text-gray-400 shrink-0" aria-hidden="true" />
                              <span className="font-medium text-gray-700 dark:text-gray-200">
                                {t('accessibility.darkMode') || 'Modo Escuro'}
                              </span>
                            </div>
                            <div className="relative inline-flex h-6 w-11 flex-shrink-0 items-center">
                              <input 
                                type="checkbox" 
                                className="sr-only peer" 
                                checked={darkMode}
                                onChange={toggleDarkMode}
                                aria-label={t('accessibility.darkMode') || 'Modo Escuro'}
                              />
                              <div className="absolute inset-0 rounded-full bg-gray-300 dark:bg-gray-600 peer-checked:bg-isla-primary transition-colors duration-200" aria-hidden="true" />
                              <span className="absolute left-1 inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" aria-hidden="true" />
                            </div>
                          </label>
                        </div>
                      </section>
                    )}

                  </div>
                </nav>

                {/* Footer Actions (<form> ou botões globais da UI vão na <footer>) */}
                <footer className="p-5 bg-white dark:bg-dark-bg-tertiary border-t border-gray-200 dark:border-dark-border shrink-0">
                  <button
                    onClick={user ? () => { handleCloseMobileMenu(); onLogout(); } : () => { handleCloseMobileMenu(); onLogin(); }}
                    className={`w-full flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl transition-all font-bold active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-dark-bg-tertiary ${
                      user 
                        ? 'bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-900/20 dark:hover:bg-red-900/40 dark:text-red-400 focus:ring-red-500' 
                        : 'bg-isla-primary text-white hover:bg-isla-primary-dark shadow-md focus:ring-isla-primary'
                    }`}
                  >
                    {user ? <LogOut size={20} aria-hidden="true" /> : <LogIn size={20} aria-hidden="true" />}
                    <span>{user ? (t('header.logout') || 'Sair') : (t('header.login') || 'Entrar')}</span>
                  </button>
                </footer>
                
              </aside>
            </>
          )}
        </div>
      </div>
    </header>
  );
};