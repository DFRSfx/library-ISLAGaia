import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
    BarChart3,
    Users,
    BookOpen,
    Calendar,
    Clock,
    FileText,
    Settings,
    X,
    ArrowLeft,
    GraduationCap,
    AlertTriangle,
    ChevronDown,
    GripVertical
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface NavItem {
    path: string;
    label: string;
    icon: any;
    end?: boolean;
    subItems?: NavItem[];
}

interface AdminSidebarProps {
    user: any;
    isOpen: boolean;
    onClose: () => void;
    onWidthChange?: (width: number) => void;
}

const MIN_WIDTH = 200;
const MAX_WIDTH = 400;
const DEFAULT_WIDTH = 256; // 16rem (w-64)

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ user, isOpen, onClose, onWidthChange }) => {
    const { t } = useLanguage();
    const location = useLocation();
    const [expandedMenus, setExpandedMenus] = useState<string[]>(['/admin/emprestimos']);
    const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
        const saved = localStorage.getItem('adminSidebarWidth');
        return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
    });
    const [isResizing, setIsResizing] = useState(false);
    const sidebarRef = useRef<HTMLDivElement>(null);
    
    const isAdmin = user?.accountType?.toUpperCase() === 'ADMIN' || user?.role?.toUpperCase() === 'ADMIN';

    useEffect(() => {
        onWidthChange?.(sidebarWidth);
    }, [sidebarWidth, onWidthChange]);

    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsResizing(true);
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isResizing) return;
            
            e.preventDefault();
            const newWidth = e.clientX;
            
            if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
                setSidebarWidth(newWidth);
                localStorage.setItem('adminSidebarWidth', newWidth.toString());
            }
        };

        const handleMouseUp = () => {
            setIsResizing(false);
        };

        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = 'ew-resize';
            document.body.style.userSelect = 'none';
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [isResizing]);

    const navItems: NavItem[] = [
        { path: '/admin', label: t('adminPanel.dashboard') || 'Dashboard', icon: BarChart3, end: true },
        { path: '/admin/utilizadores', label: t('adminPanel.users') || 'Utilizadores', icon: Users },
        { path: '/admin/livros', label: t('adminPanel.books') || 'Recursos', icon: BookOpen },
        { 
            path: '/admin/emprestimos', 
            label: t('adminPanel.loans') || 'Empréstimos', 
            icon: Calendar,
            subItems: [
                { path: '/admin/emprestimos', label: t('adminPanel.allLoans') || 'Todos os Empréstimos', icon: Calendar },
                { path: '/admin/atrasos', label: t('adminPanel.overdueLoans') || 'Em Atraso', icon: AlertTriangle }
            ]
        },
        { path: '/admin/reservas', label: t('adminPanel.reservations') || 'Reservas', icon: Clock },
        { path: '/admin/requisicoes', label: t('adminPanel.requirements') || 'Requisições', icon: GraduationCap },
        { path: '/admin/registos', label: t('adminPanel.auditLogs') || 'Logs de Auditoria', icon: FileText },
    ];

    const settingsItem = { path: '/admin/definicoes', label: t('adminPanel.settings'), icon: Settings };

    const toggleMenu = (path: string) => {
        setExpandedMenus(prev => 
            prev.includes(path) 
                ? prev.filter(p => p !== path)
                : [...prev, path]
        );
    };

    const isMenuExpanded = (path: string) => expandedMenus.includes(path);

    const isSubItemActive = (item: NavItem) => {
        if (item.subItems) {
            return item.subItems.some(sub => location.pathname === sub.path);
        }
        return false;
    };

    const getInitials = (name: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const getRoleLabel = () => {
        const role = user?.accountType?.toUpperCase() || user?.role?.toUpperCase();
        if (role === 'ADMIN') return t('adminPanel.administrator');
        if (role === 'LIBRARIAN') return t('adminPanel.librarian');
        return t('adminPanel.user');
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
                ref={sidebarRef}
                style={{ width: `${sidebarWidth}px` }}
                className={`fixed top-0 left-0 z-50 h-full bg-[#f3f4f6] dark:bg-[#1a1a1a] flex flex-col lg:translate-x-0 lg:static lg:z-auto ${
                    isOpen ? 'translate-x-0 shadow-2xl lg:shadow-none' : '-translate-x-full'
                }`}
            >
                {/* Resize Handle - Desktop only */}
                <div
                    onMouseDown={handleMouseDown}
                    className="hidden lg:block absolute top-0 right-0 w-1 h-full cursor-ew-resize bg-gray-200 dark:bg-gray-800 hover:bg-isla-primary/40 active:bg-isla-primary/60 transition-all group z-50"
                    style={{ userSelect: 'none', touchAction: 'none' }}
                >
                    <div className="absolute top-1/2 -translate-y-1/2 right-0 translate-x-1/2 bg-white dark:bg-gray-700 rounded-full p-1.5 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border-2 border-isla-primary/50 dark:border-isla-accent/50">
                        <GripVertical size={14} className="text-isla-primary dark:text-isla-accent" />
                    </div>
                </div>
                {/* Header: Logo */}
                <div className="relative flex items-center justify-center p-6 mb-4 flex-shrink-0">
                    <div className="flex items-center justify-center">
                        <img
                            src="/images/isla-gaia-logo.svg"
                            alt="ISLA Gaia"
                            className="h-24 w-auto object-contain block dark:hidden"
                        />
                        <img
                            src="/images/isla-gaia-logo-dark.svg"
                            alt="ISLA Gaia"
                            className="h-24 w-auto object-contain hidden dark:block"
                        />
                    </div>
                    <button onClick={onClose} className="lg:hidden absolute right-4 p-1 text-gray-500">
                        <X size={20} />
                    </button>
                </div>

                {/* Perfil */}
                <div className="px-4 mb-6 flex-shrink-0">
                    <div className="flex items-center gap-3 py-2">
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
                                {user?.name || t('adminPanel.user')}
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
                            {t('adminPanel.mainMenu')}
                        </p>
                    </div>

                    {navItems.map((item) => (
                        <div key={item.path}>
                            {/* Main menu item */}
                            {item.subItems ? (
                                <button
                                    onClick={() => toggleMenu(item.path)}
                                    className={`w-full group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                                        isSubItemActive(item)
                                            ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-950/5 dark:bg-[#303030] dark:text-white dark:ring-white/10 dark:shadow-none'
                                            : 'text-gray-600 hover:bg-gray-200/50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800/50 dark:hover:text-white'
                                    }`}
                                >
                                    <div className="flex items-center">
                                        <item.icon 
                                            size={18} 
                                            className={`mr-3 flex-shrink-0 transition-colors ${
                                                isSubItemActive(item)
                                                    ? 'text-isla-primary dark:text-white' 
                                                    : 'text-gray-400 group-hover:text-gray-600 dark:text-gray-500 dark:group-hover:text-gray-300'
                                            }`} 
                                        />
                                        {item.label}
                                    </div>
                                    <ChevronDown 
                                        size={16} 
                                        className={`transition-transform duration-200 ${
                                            isMenuExpanded(item.path) ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                            ) : (
                                <NavLink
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
                            )}

                            {/* Submenu items */}
                            {item.subItems && isMenuExpanded(item.path) && (
                                <div className="ml-6 mt-1 space-y-0.5 border-l-2 border-gray-200 dark:border-gray-700 pl-2">
                                    {item.subItems.map((subItem) => (
                                        <NavLink
                                            key={subItem.path}
                                            to={subItem.path}
                                            onClick={onClose}
                                            className={({ isActive }) =>
                                                `group flex items-center px-3 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                                                    isActive
                                                        ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-accent/20 dark:text-isla-accent'
                                                        : 'text-gray-500 hover:bg-gray-200/50 hover:text-gray-700 dark:text-gray-500 dark:hover:bg-gray-800/50 dark:hover:text-gray-300'
                                                }`
                                            }
                                        >
                                            {({ isActive }) => (
                                                <>
                                                    <subItem.icon 
                                                        size={16} 
                                                        className={`mr-2 flex-shrink-0 transition-colors ${
                                                            isActive 
                                                                ? 'text-isla-primary dark:text-isla-accent' 
                                                                : 'text-gray-400 group-hover:text-gray-600 dark:text-gray-600 dark:group-hover:text-gray-400'
                                                        }`} 
                                                    />
                                                    {subItem.label}
                                                </>
                                            )}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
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
                                    {t('adminPanel.system')}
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
                        {t('adminPanel.backToSite')}
                    </NavLink>
                </div>
            </aside>
        </>
    );
};