import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, Search, Bell, Sun, Moon, LogOut, ExternalLink } from 'lucide-react';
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
    const { t } = useLanguage();
    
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