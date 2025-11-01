import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, User, LogIn, LogOut, Shield, Moon, Sun } from 'lucide-react';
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
  const { language, setLanguage, t } = useLanguage();

  const toggleDarkMode = () => {
    if (setDarkMode && darkMode !== undefined) {
      const newState = !darkMode;
      setDarkMode(newState);
      announce(newState ? (t('accessibility.darkModeActive') || 'Modo escuro ativado') : (t('accessibility.lightModeActive') || 'Modo claro ativado'));
    }
  };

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

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    // Se há uma pesquisa ativa e não estamos no catálogo, navegar para lá
    if (value.trim() && currentView !== 'catalog') {
      setCurrentView('catalog');
      announce('Navegando para o catálogo');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearchSubmit(e as any);
    }
  };

  const handleLanguageChange = (lang: 'pt' | 'en' | 'fr') => {
    setLanguage(lang);
    setIsLanguageMenuOpen(false);
    const langName = lang === 'pt' ? 'Português' : lang === 'en' ? 'English' : 'Français';
    announce(`Idioma alterado para ${langName}`);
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
                src="/isla-gaia-logo.svg"
                alt="ISLA Gaia"
                className="h-20 w-auto dark:hidden"
              />
              <img
                src="/isla-gaia-logo-dark.svg"
                alt="ISLA Gaia"
                className="h-20 w-auto hidden dark:block"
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
                <div className="relative">
                  <button
                    onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                    className="flex items-center space-x-1 px-3 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                    aria-label="Selecionar idioma"
                    aria-expanded={isLanguageMenuOpen}
                  >
                    <img
                      src={`https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${language === 'pt' ? '1f1f5-1f1f9' : language === 'en' ? '1f1ec-1f1e7' : '1f1eb-1f1f7'}.svg`}
                      alt={language === 'pt' ? 'Português' : language === 'en' ? 'English' : 'Français'}
                      className="w-5 h-5"
                    />
                    <span className="text-sm font-medium">{language === 'pt' ? 'PT' : language === 'en' ? 'EN' : 'FR'}</span>
                  </button>
                  {isLanguageMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-lg shadow-lg border border-gray-200 dark:border-dark-border z-50">
                      <button
                        onClick={() => handleLanguageChange('pt')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1f5-1f1f9.svg"
                          alt="Português"
                          className="w-6 h-6"
                        />
                        <span>Português</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('en')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1ec-1f1e7.svg"
                          alt="English"
                          className="w-6 h-6"
                        />
                        <span>English</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('fr')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors rounded-b-lg flex items-center space-x-2 ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1eb-1f1f7.svg"
                          alt="Français"
                          className="w-6 h-6"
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
                  className="flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors group"
                  aria-label={t('header.profile')}
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-isla-primary flex items-center justify-center flex-shrink-0">
                    {user.profile_img ? (
                      <img
                        src={user.profile_img}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={20} className="text-white" />
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text group-hover:text-isla-primary dark:group-hover:text-white transition-colors">{user.name}</p>
                    <p className="text-xs text-gray-600 dark:text-dark-text-secondary group-hover:text-isla-primary dark:group-hover:text-gray-300 transition-colors">{user.type}</p>
                  </div>
                </Link>

                {/* Admin Panel Button - Only visible for admins */}
                {user.accountType === 'ADMIN' && (
                  <Link
                    to="/admin"
                    onClick={() => announce('Navegando para painel de administração')}
                    className="p-3 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                    aria-label={t('header.admin')}
                  >
                    <Shield size={20} />
                  </Link>
                )}

                {/* Logout Button */}
                <button
                  onClick={onLogout}
                  className="p-3 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                  aria-label={t('header.logout')}
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                {/* Language Selector (for non-logged users) */}
                <div className="relative">
                  <button
                    onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                    className="flex items-center space-x-1 px-3 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                    aria-label="Selecionar idioma"
                    aria-expanded={isLanguageMenuOpen}
                  >
                    <img
                      src={`https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${language === 'pt' ? '1f1f5-1f1f9' : language === 'en' ? '1f1ec-1f1e7' : '1f1eb-1f1f7'}.svg`}
                      alt={language === 'pt' ? 'Português' : language === 'en' ? 'English' : 'Français'}
                      className="w-5 h-5"
                    />
                    <span className="text-sm font-medium">{language === 'pt' ? 'PT' : language === 'en' ? 'EN' : 'FR'}</span>
                  </button>
                  {isLanguageMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-lg shadow-lg border border-gray-200 dark:border-dark-border z-50">
                      <button
                        onClick={() => handleLanguageChange('pt')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1f5-1f1f9.svg"
                          alt="Português"
                          className="w-6 h-6"
                        />
                        <span>Português</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('en')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1ec-1f1e7.svg"
                          alt="English"
                          className="w-6 h-6"
                        />
                        <span>English</span>
                      </button>
                      <button
                        onClick={() => handleLanguageChange('fr')}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors rounded-b-lg flex items-center space-x-2 ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                      >
                        <img
                          src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1eb-1f1f7.svg"
                          alt="Français"
                          className="w-6 h-6"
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
          <div className="flex items-center justify-between mb-4">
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
                  src="/isla-gaia-logo.svg"
                  alt="ISLA Gaia"
                  className="h-12 w-auto dark:hidden"
                />
                <img
                  src="/isla-gaia-logo-dark.svg"
                  alt="ISLA Gaia"
                  className="h-12 w-auto hidden dark:block"
                />
              </a>
              <p className="text-sm font-medium text-gray-600 dark:text-dark-text-secondary ml-1">{t('header.title')}</p>
            </div>

            {/* User Area Mobile */}
            <div className="user-area">
              {user ? (
                <div className="flex items-center space-x-1">
                  {/* Dark Mode Toggle - Mobile Only */}
                  {darkMode !== undefined && setDarkMode && (
                    <button
                      onClick={toggleDarkMode}
                      className="p-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                      aria-label={darkMode ? (t('accessibility.activateLightMode') || 'Ativar modo claro') : (t('accessibility.activateDarkMode') || 'Ativar modo escuro')}
                      title={t('accessibility.toggleDarkMode') || 'Alternar modo escuro'}
                    >
                      {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                  )}

                  {/* Language Selector Mobile */}
                  <div className="relative">
                    <button
                      onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                      className="flex items-center space-x-1 px-2 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                      aria-label="Selecionar idioma"
                      aria-expanded={isLanguageMenuOpen}
                    >
                      <img
                        src={`https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${language === 'pt' ? '1f1f5-1f1f9' : language === 'en' ? '1f1ec-1f1e7' : '1f1eb-1f1f7'}.svg`}
                        alt={language === 'pt' ? 'Português' : language === 'en' ? 'English' : 'Français'}
                        className="w-4 h-4"
                      />
                      <span className="text-xs font-medium">{language === 'pt' ? 'PT' : language === 'en' ? 'EN' : 'FR'}</span>
                    </button>
                    {isLanguageMenuOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-lg shadow-lg border border-gray-200 dark:border-dark-border z-50">
                        <button
                          onClick={() => handleLanguageChange('pt')}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                        >
                          <img
                            src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1f5-1f1f9.svg"
                            alt="Português"
                            className="w-5 h-5"
                          />
                          <span>Português</span>
                        </button>
                        <button
                          onClick={() => handleLanguageChange('en')}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                        >
                          <img
                            src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1ec-1f1e7.svg"
                            alt="English"
                            className="w-5 h-5"
                          />
                          <span>English</span>
                        </button>
                        <button
                          onClick={() => handleLanguageChange('fr')}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors rounded-b-lg flex items-center space-x-2 ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                        >
                          <img
                            src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1eb-1f1f7.svg"
                            alt="Français"
                            className="w-5 h-5"
                          />
                          <span>Français</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Profile Button with Image, Name and Type */}
                  <button
                    onClick={() => {
                      setCurrentView('profile');
                      announce('Navegando para perfil do utilizador');
                    }}
                    className="flex items-center space-x-2 px-2 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors group"
                    aria-label="Perfil"
                  >
                    <div className="w-6 h-6 rounded-full overflow-hidden bg-isla-primary flex items-center justify-center flex-shrink-0">
                      {user.profile_img ? (
                        <img
                          src={user.profile_img}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={14} className="text-white" />
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-gray-900 dark:text-dark-text group-hover:text-isla-primary dark:group-hover:text-white transition-colors">{user.name}</p>
                      <p className="text-[10px] text-gray-600 dark:text-dark-text-secondary group-hover:text-isla-primary dark:group-hover:text-gray-300 transition-colors">{user.type}</p>
                    </div>
                  </button>

                  {/* Admin Panel Button - Only visible for admins */}
                  {user.accountType === 'ADMIN' && (
                    <button
                      onClick={() => {
                        setCurrentView('admin');
                        announce('Navegando para painel de administração');
                      }}
                      className="p-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                      aria-label="Painel admin"
                    >
                      <Shield size={16} />
                    </button>
                  )}

                  {/* Logout Button */}
                  <button
                    onClick={onLogout}
                    className="p-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                    aria-label="Fazer logout"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-1">
                  {/* Dark Mode Toggle - Mobile Only (for non-logged users) */}
                  {darkMode !== undefined && setDarkMode && (
                    <button
                      onClick={toggleDarkMode}
                      className="p-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                      aria-label={darkMode ? (t('accessibility.activateLightMode') || 'Ativar modo claro') : (t('accessibility.activateDarkMode') || 'Ativar modo escuro')}
                      title={t('accessibility.toggleDarkMode') || 'Alternar modo escuro'}
                    >
                      {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                  )}

                  {/* Language Selector Mobile (for non-logged users) */}
                  <div className="relative">
                    <button
                      onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                      className="flex items-center space-x-1 px-2 py-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                      aria-label="Selecionar idioma"
                      aria-expanded={isLanguageMenuOpen}
                    >
                      <img
                        src={`https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${language === 'pt' ? '1f1f5-1f1f9' : language === 'en' ? '1f1ec-1f1e7' : '1f1eb-1f1f7'}.svg`}
                        alt={language === 'pt' ? 'Português' : language === 'en' ? 'English' : 'Français'}
                        className="w-4 h-4"
                      />
                      <span className="text-xs font-medium">{language === 'pt' ? 'PT' : language === 'en' ? 'EN' : 'FR'}</span>
                    </button>
                    {isLanguageMenuOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-lg shadow-lg border border-gray-200 dark:border-dark-border z-50">
                        <button
                          onClick={() => handleLanguageChange('pt')}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                        >
                          <img
                            src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1f5-1f1f9.svg"
                            alt="Português"
                            className="w-5 h-5"
                          />
                          <span>Português</span>
                        </button>
                        <button
                          onClick={() => handleLanguageChange('en')}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center space-x-2 ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                        >
                          <img
                            src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1ec-1f1e7.svg"
                            alt="English"
                            className="w-5 h-5"
                          />
                          <span>English</span>
                        </button>
                        <button
                          onClick={() => handleLanguageChange('fr')}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors rounded-b-lg flex items-center space-x-2 ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary font-semibold' : 'text-gray-900 dark:text-dark-text'}`}
                        >
                          <img
                            src="https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/1f1eb-1f1f7.svg"
                            alt="Français"
                            className="w-5 h-5"
                          />
                          <span>Français</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={onLogin}
                    className="flex items-center space-x-1 px-3 py-2 bg-isla-primary text-white hover:bg-isla-primary-dark rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary/20 transition-colors shadow-sm text-sm"
                    aria-label={t('header.login')}
                  >
                    <LogIn size={16} />
                    <span>{t('header.login')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Search Bar - Always Visible on Mobile */}
          <div className="search-container">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                id="global-search-mobile"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('header.search.placeholder')}
                className="w-full px-4 py-3 pl-14 pr-4 min-h-[44px] text-gray-900 dark:text-dark-text bg-gray-50 dark:bg-dark-bg-tertiary border-2 border-gray-200 dark:border-dark-border rounded-lg focus:border-isla-primary focus:outline-none focus:ring-2 focus:ring-isla-primary/20 shadow-sm transition-all duration-200 text-base"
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
        </div>
      </div>
    </header>
  );
};