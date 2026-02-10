import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import { AdminHeader } from '../components/admin/AdminHeader';
import { ToastConfig } from '../components/ToastConfig'; // Mantive a tua config de toast
import { getStorageItem, setStorageItem } from '../utils/storage';
import { useLanguage } from '../contexts/LanguageContext';

const AUTH_STORAGE_KEY = 'is_authenticated';

export const AdminLayout: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarWidth, setSidebarWidth] = useState(256);
    const [user, setUser] = useState<any>(null);
    const [isAuthChecking, setIsAuthChecking] = useState(true);
    const [announcements, setAnnouncements] = useState('');

    // --- LÓGICA DE DARK MODE (MANTIDA) ---
    const [darkMode, setDarkMode] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = getStorageItem('theme');
            // Default to light mode - only use dark if explicitly saved as 'dark'
            return saved === 'dark';
        }
        return false;
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const announce = (message: string) => {
        setAnnouncements(message);
        setTimeout(() => setAnnouncements(''), 1000);
    };

    // --- LÓGICA DE ROLES E AUTH (MANTIDA INTEGRALMENTE) ---
    const mapRoles = (roles: string | string[]): string => {
        const roleKeyMap: { [key: string]: string } = {
            'ADMIN': 'admin', 'STUDENT': 'student', 'PROFESSOR': 'professor',
            'TEACHER': 'teacher', 'LIBRARIAN': 'librarian', 'STAFF': 'staff', 'RESEARCHER': 'researcher'
        };
        let rolesArray: string[] = [];
        if (typeof roles === 'string') {
            rolesArray = roles.split(/[,\s]+/).map(r => r.trim().toUpperCase()).filter(r => r.length > 0);
        } else if (Array.isArray(roles)) {
            rolesArray = roles.map(r => r.trim().toUpperCase());
        }
        const mappedRoles = rolesArray
            .map(role => roleKeyMap[role] || role.toLowerCase())
            .filter((value, index, self) => self.indexOf(value) === index);
        return mappedRoles.length > 0 ? mappedRoles.join('/') : 'student';
    };

    const normalizeUserData = (backendUser: any) => {
        if (!backendUser) return null;
        return {
            ...backendUser,
            name: backendUser.nome || backendUser.name,
            accountType: backendUser.role || backendUser.accountType,
            type: mapRoles(backendUser.role || backendUser.accountType || 'STUDENT')
        };
    };

    const refreshAccessToken = async (): Promise<boolean> => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' }
            });
            if (response.ok) return true;
            setUser(null);
            localStorage.removeItem(AUTH_STORAGE_KEY);
            return false;
        } catch {
            setUser(null);
            return false;
        }
    };

    const fetchUserProfile = async (isRetry = false) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/profile`, {
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                const data = await response.json();
                const normalizedUser = normalizeUserData(data.user || data);
                setUser(normalizedUser);
                setStorageItem(AUTH_STORAGE_KEY, 'true');
            } else if (response.status === 401 && !isRetry) {
                const refreshed = await refreshAccessToken();
                if (refreshed) return fetchUserProfile(true);
                setUser(null);
                localStorage.removeItem(AUTH_STORAGE_KEY);
            } else {
                setUser(null);
                localStorage.removeItem(AUTH_STORAGE_KEY);
            }
        } catch {
            setUser(null);
        } finally {
            setIsAuthChecking(false);
        }
    };

    const handleLogout = async () => {
        try {
            await fetch(`${API_BASE_URL}/auth/logout`, {
                method: 'POST',
                credentials: 'include'
            });
        } catch (error) {
            console.error('Error during logout:', error);
        } finally {
            setUser(null);
            localStorage.removeItem(AUTH_STORAGE_KEY);
            // Dispatch event to notify other components (like main App)
            window.dispatchEvent(new Event('auth-change'));
            navigate('/');
        }
    };

    // --- EFFECTS (MANTIDOS) ---
    useEffect(() => {
        const isLikelyAuthenticated = getStorageItem(AUTH_STORAGE_KEY);
        if (isLikelyAuthenticated) {
            fetchUserProfile();
        } else {
            fetchUserProfile();
        }
    }, []);

    useEffect(() => {
        let inactivityTimeout: ReturnType<typeof setTimeout>;
        const INACTIVITY_TIMEOUT = 15 * 60 * 1000;

        const resetInactivityTimer = () => {
            clearTimeout(inactivityTimeout);
            inactivityTimeout = setTimeout(() => {
                if (user) handleLogout();
            }, INACTIVITY_TIMEOUT);
        };

        if (user) {
            const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
            events.forEach(event => window.addEventListener(event, resetInactivityTimer));
            resetInactivityTimer();
            return () => {
                clearTimeout(inactivityTimeout);
                events.forEach(event => window.removeEventListener(event, resetInactivityTimer));
            };
        }
    }, [user]);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            setStorageItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            setStorageItem('theme', 'light');
        }
    }, [darkMode]);

    // --- RENDERIZACAO ---

    if (isAuthChecking) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-dark-bg dark:to-dark-bg-secondary">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-isla-primary border-t-transparent mx-auto mb-4 shadow-lg"></div>
                    <p className="text-gray-700 dark:text-gray-300 font-medium text-lg">A carregar painel de administração...</p>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">Por favor aguarde</p>
                </div>
            </div>
        );
    }

    const isAdminOrLibrarian = user && (
        user.accountType?.toUpperCase() === 'ADMIN' ||
        user.accountType?.toUpperCase() === 'LIBRARIAN' ||
        user.role?.toUpperCase() === 'ADMIN' ||
        user.role?.toUpperCase() === 'LIBRARIAN'
    );

    if (!isAdminOrLibrarian) {
        return <Navigate to="/" replace />;
    }

    // --- AQUI ESTA A CORRECAO DO LAYOUT E DO ESPACO EM BRANCO ---
    return (
        <div className={`flex h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-blue-50 dark:from-dark-bg dark:via-dark-bg-secondary dark:to-dark-bg overflow-hidden ${darkMode ? 'dark' : ''}`}>
            
            <ToastConfig darkMode={darkMode} />

            <div role="status" aria-live="polite" className="sr-only">
                {announcements}
            </div>

            {/* Skip Link for Keyboard Navigation - WCAG 2.4.1 */}
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-isla-primary focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-isla-primary-dark"
            >
                {t('a11y.skipToMain') || 'Ir para o conteúdo principal'}
            </a>

            {/* Sidebar */}
            <AdminSidebar
                user={user}
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onWidthChange={setSidebarWidth}
            />

            {/* Content Wrapper */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
                
                {/* Header */}
                <AdminHeader
                    darkMode={darkMode}
                    setDarkMode={setDarkMode}
                    onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
                    onLogout={handleLogout}
                />

                {/* Main Content Area */}
                <main
                    id="main-content"
                    className="flex-1 overflow-y-auto focus:outline-none p-4 md:p-8 scroll-smooth"
                    role="main"
                    tabIndex={-1}
                >
                    <div className="max-w-7xl mx-auto w-full">
                        <Outlet context={{ user, announce }} />
                    </div>
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;