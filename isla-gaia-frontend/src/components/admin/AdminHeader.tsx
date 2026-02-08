import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Search, Bell, Sun, Moon, LogOut, ExternalLink, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface AdminHeaderProps {
    darkMode: boolean;
    setDarkMode: (enabled: boolean) => void;
    onMenuToggle: () => void;
    onLogout: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
    darkMode,
    setDarkMode,
    onMenuToggle,
    onLogout,
}) => {
    const { language, setLanguage, t } = useLanguage();
    const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
    const languageDropdownRef = useRef<HTMLDivElement>(null);

    // Close language menu when clicking outside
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

    // Handle language change
    const handleLanguageChange = async (lang: 'pt' | 'en' | 'fr' | 'es') => {
        try {
            await setLanguage(lang);
            setIsLanguageMenuOpen(false);
        } catch (error) {
            console.error('Failed to change language:', error);
        }
    };
    
    return (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-dark-bg-secondary/95 backdrop-blur-md border-b border-gray-200 dark:border-dark-border h-16 px-4 md:px-8 flex items-center justify-between shadow-sm">
            {/* Left: Mobile Toggle & Global Search */}
            <div className="flex items-center flex-1 gap-4">
                <button
                    onClick={onMenuToggle}
                    className="lg:hidden p-2 -ml-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                    aria-label="Abrir menu"
                >
                    <Menu size={20} />
                </button>

                {/* Search Bar */}
                <div className="max-w-md w-full hidden md:block relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search size={16} className="text-gray-400" />
                    </div>
                    <input
                        type="text"
                        placeholder="Pesquisar em tudo (Ctrl + K)..."
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-dark-border rounded-lg leading-5 bg-gray-50 dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text placeholder-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-isla-primary focus:border-isla-primary sm:text-sm transition-all duration-200"
                        aria-label="Pesquisar no painel de administração"
                    />
                </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
                {/* Notifications */}
                <button 
                    className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors relative focus:outline-none focus:ring-2 focus:ring-isla-primary"
                    aria-label="Notificações"
                >
                    <Bell size={20} />
                    <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-dark-bg-secondary"></span>
                </button>

                {/* Language Selector */}
                <div className="relative" ref={languageDropdownRef}>
                    <button
                        onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                        className="flex items-center gap-1.5 px-2.5 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                        aria-label="Selecionar idioma"
                        aria-expanded={isLanguageMenuOpen}
                    >
                        <img
                            src={`/images/flags/${language}.svg`}
                            alt={language === 'pt' ? 'Português' : language === 'en' ? 'English' : language === 'es' ? 'Español' : 'Français'}
                            className="w-5 h-5 rounded-sm"
                            width="20"
                            height="20"
                        />
                        <span className="text-sm font-medium hidden sm:inline">
                            {language === 'pt' ? 'PT' : language === 'en' ? 'EN' : language === 'es' ? 'ES' : 'FR'}
                        </span>
                        <ChevronDown 
                            size={14} 
                            className={`text-gray-400 dark:text-gray-500 transition-transform duration-200 hidden sm:inline ${isLanguageMenuOpen ? 'rotate-180' : ''}`} 
                        />
                    </button>
                    
                    {isLanguageMenuOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl border border-gray-200 dark:border-dark-border z-50 overflow-hidden">
                            <button
                                onClick={() => handleLanguageChange('pt')}
                                className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center gap-3 ${language === 'pt' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20 font-semibold' : 'text-gray-700 dark:text-dark-text'}`}
                            >
                                <img
                                    src="/images/flags/pt.svg"
                                    alt="Português"
                                    className="w-6 h-6 rounded-sm"
                                    width="24"
                                    height="24"
                                />
                                <span className="text-sm">Português</span>
                            </button>
                            <button
                                onClick={() => handleLanguageChange('en')}
                                className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center gap-3 ${language === 'en' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20 font-semibold' : 'text-gray-700 dark:text-dark-text'}`}
                            >
                                <img
                                    src="/images/flags/en.svg"
                                    alt="English"
                                    className="w-6 h-6 rounded-sm"
                                    width="24"
                                    height="24"
                                />
                                <span className="text-sm">English</span>
                            </button>
                            <button
                                onClick={() => handleLanguageChange('es')}
                                className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center gap-3 ${language === 'es' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20 font-semibold' : 'text-gray-700 dark:text-dark-text'}`}
                            >
                                <img
                                    src="/images/flags/es.svg"
                                    alt="Español"
                                    className="w-6 h-6 rounded-sm"
                                    width="24"
                                    height="24"
                                />
                                <span className="text-sm">Español</span>
                            </button>
                            <button
                                onClick={() => handleLanguageChange('fr')}
                                className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors flex items-center gap-3 rounded-b-lg ${language === 'fr' ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20 font-semibold' : 'text-gray-700 dark:text-dark-text'}`}
                            >
                                <img
                                    src="/images/flags/fr.svg"
                                    alt="Français"
                                    className="w-6 h-6 rounded-sm"
                                    width="24"
                                    height="24"
                                />
                                <span className="text-sm">Français</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Dark Mode Toggle */}
                <button
                    onClick={() => setDarkMode(!darkMode)}
                    className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                    aria-label={darkMode ? "Ativar modo claro" : "Ativar modo escuro"}
                >
                    {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                </button>

                <div className="h-6 w-px bg-gray-300 dark:bg-dark-border mx-1"></div>

                {/* Return to Site */}
                <Link
                    to="/"
                    className="hidden sm:flex items-center gap-2 px-3 py-2 text-gray-600 dark:text-gray-300 hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm font-medium"
                    aria-label="Voltar ao site"
                >
                    <ExternalLink size={18} />
                    <span className="hidden lg:inline">Voltar ao Site</span>
                </Link>

                {/* Logout Button */}
                <button
                    onClick={onLogout}
                    className="flex items-center gap-2 px-3 py-2 text-gray-600 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-medium border border-transparent hover:border-red-200 dark:hover:border-red-800"
                    aria-label={t('header.logout') || 'Terminar sessão'}
                >
                    <LogOut size={18} />
                    <span className="hidden lg:inline">{t('header.logout') || 'Sair'}</span>
                </button>
            </div>
        </header>
    );
};