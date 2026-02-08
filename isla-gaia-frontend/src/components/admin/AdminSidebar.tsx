import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    BarChart3,
    Users,
    BookOpen,
    Calendar,
    Clock,
    FileText,
    Settings,
    X,
    ArrowLeft
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface AdminSidebarProps {
    user: any;
    isOpen: boolean;
    onClose: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ user, isOpen, onClose }) => {
    const { t } = useLanguage();
    
    const isAdmin = user?.accountType?.toUpperCase() === 'ADMIN' || user?.role?.toUpperCase() === 'ADMIN';

    const navItems = [
        { path: '/admin', label: t('adminPanel.dashboard') || 'Painel Principal', icon: BarChart3, end: true },
        { path: '/admin/utilizadores', label: t('adminPanel.users') || 'Utilizadores', icon: Users },
        { path: '/admin/livros', label: t('adminPanel.books') || 'Recursos', icon: BookOpen },
        { path: '/admin/emprestimos', label: t('adminPanel.loans') || 'Empréstimos', icon: Calendar },
        { path: '/admin/reservas', label: t('adminPanel.reservations') || 'Reservas', icon: Clock },
        { path: '/admin/registos', label: t('adminPanel.auditLogs') || 'Logs de Auditoria', icon: FileText },
    ];

    const settingsItem = { path: '/admin/definicoes', label: 'Definições', icon: Settings };

    const getInitials = (name: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const getRoleLabel = () => {
        const role = user?.accountType?.toUpperCase() || user?.role?.toUpperCase();
        if (role === 'ADMIN') return 'Administrador';
        if (role === 'LIBRARIAN') return 'Bibliotecário';
        return 'Utilizador';
    };

    return (
        <>
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <aside
                className={`fixed top-0 left-0 z-50 h-full w-64 bg-[#f3f4f6] dark:bg-[#1a1a1a] flex flex-col transition-all duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto border-r border-gray-200 dark:border-gray-800 ${
                    isOpen ? 'translate-x-0 shadow-2xl lg:shadow-none' : '-translate-x-full'
                }`}
            >
                {/* Header: Logo */}
                <div className="h-16 flex items-center justify-between px-4 mb-2 flex-shrink-0">
                    <div className="flex items-center gap-2 pl-2 pt-2">
                        <img
                            src="/images/isla-gaia-logo.svg"
                            alt="ISLA Gaia"
                            className="h-8 w-auto object-contain block dark:hidden" 
                        />
                        <img
                            src="/images/isla-gaia-logo-dark.svg"
                            alt="ISLA Gaia"
                            className="h-8 w-auto object-contain hidden dark:block" 
                        />
                    </div>
                    <button onClick={onClose} className="lg:hidden p-1 text-gray-500">
                        <X size={20} />
                    </button>
                </div>

                {/* Perfil */}
                <div className="px-4 mb-6 flex-shrink-0">
                    <div className="flex items-center gap-3 py-1">
                        <div className="flex-shrink-0 relative">
                            {user?.profile_img ? (
                                <img 
                                    src={user.profile_img} 
                                    alt="Profile" 
                                    className="w-9 h-9 rounded-full object-cover ring-2 ring-white dark:ring-gray-700 shadow-sm"
                                />
                            ) : (
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 dark:from-gray-600 dark:to-gray-800 flex items-center justify-center text-xs font-bold text-white shadow-sm ring-2 ring-white dark:ring-gray-700">
                                     {getInitials(user?.name || user?.nome || 'AD')}
                                </div>
                            )}
                            <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-[#f3f4f6] dark:ring-[#1a1a1a]" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                                {user?.name || 'Utilizador'}
                            </p>
                            <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide truncate">
                                {getRoleLabel()}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto custom-scrollbar">
                    <div className="px-3 mb-2 mt-2">
                        <p className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                            Menu Principal
                        </p>
                    </div>

                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.end}
                            onClick={onClose}
                            className={({ isActive }) =>
                                `group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                                    isActive
                                        ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-950/5 dark:bg-[#303030] dark:text-white dark:ring-white/10 dark:shadow-none'
                                        : 'text-gray-600 hover:bg-gray-200/50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800/50 dark:hover:text-white'
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <item.icon 
                                        size={18} 
                                        className={`mr-3 flex-shrink-0 transition-colors ${
                                            isActive 
                                                ? 'text-isla-primary dark:text-white' 
                                                : 'text-gray-400 group-hover:text-gray-600 dark:text-gray-500 dark:group-hover:text-gray-300'
                                        }`} 
                                    />
                                    {item.label}
                                </>
                            )}
                        </NavLink>
                    ))}

                    {/* Settings Section */}
                    {isAdmin && (
                        <>
                            {/* ALTERAÇÃO: Espaçamento generoso (py-4) com uma linha no meio */}
                            <div className="py-4 px-3">
                                <div className="border-t border-gray-300 dark:border-gray-800" />
                            </div>
                            
                            <div className="px-3 mb-2">
                                <p className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                                    Sistema
                                </p>
                            </div>
                            
                            <NavLink
                                to={settingsItem.path}
                                onClick={onClose}
                                className={({ isActive }) =>
                                    `group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                                        isActive
                                        ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-950/5 dark:bg-[#303030] dark:text-white dark:ring-white/10 dark:shadow-none'
                                        : 'text-gray-600 hover:bg-gray-200/50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800/50 dark:hover:text-white'
                                    }`
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        <settingsItem.icon 
                                            size={18} 
                                            className={`mr-3 flex-shrink-0 transition-colors ${
                                                isActive 
                                                    ? 'text-isla-primary dark:text-white' 
                                                    : 'text-gray-400 group-hover:text-gray-600 dark:text-gray-500 dark:group-hover:text-gray-300'
                                            }`}
                                        />
                                        {settingsItem.label}
                                    </>
                                )}
                            </NavLink>
                        </>
                    )}
                </nav>

                {/* Footer */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex-shrink-0">
                    <NavLink
                        to="/"
                        className="flex items-center px-3 py-2 text-sm font-medium text-gray-500 dark:text-gray-400 rounded-md hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                        <ArrowLeft size={18} className="mr-3" />
                        Voltar ao site
                    </NavLink>
                </div>
            </aside>
        </>
    );
};