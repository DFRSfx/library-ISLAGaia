import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    Users,
    Search,
    Edit,
    Plus,
    Mail,
    ChevronDown,
    RefreshCw,
    AlertTriangle
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { AddUserModal } from '../../components/admin/AddUserModal';
import { EditUserModal } from '../../components/admin/EditUserModal';
import toast from 'react-hot-toast';

interface AdminOutletContext {
    user: any;
    announce: (message: string) => void;
}

interface User {
    id: number;
    email: string;
    nome: string;
    role: string;
    numero_estudante?: string;
    departamento_id?: number;
    phonenumber?: string;
    estado: string;
    profile_img?: string;
    created_at: string;
    updated_at: string;
}

export default function UsersPage() {
    const { announce } = useOutletContext<AdminOutletContext>();
    const { t } = useLanguage();

    // Users-related state
    const [users, setUsers] = useState<User[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [showEditUserModal, setShowEditUserModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [expandedUserIds, setExpandedUserIds] = useState<Set<number>>(new Set());
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Normalize profile image URL to use correct backend port
     */
    const getNormalizedImageUrl = (imageUrl: string | null | undefined): string | null => {
        if (!imageUrl) return null;
        // If it's a relative path starting with /uploads, prepend backend URL
        if (imageUrl.startsWith('/uploads/')) {
            return `http://localhost:3000${imageUrl}`;
        }
        // If it has wrong port (5173), replace with backend port (3000)
        if (imageUrl.includes('localhost:5173')) {
            return imageUrl.replace('localhost:5173', 'localhost:3000');
        }
        return imageUrl;
    };

    /**
     * Generates authentication headers for API requests.
     */
    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    /**
     * Fetches users from the API with pagination and filters.
     */
    const fetchUsers = async (page = 1, search = '', accountType = '', status = '') => {
        try {
            setIsLoading(true);

            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10'
            });

            if (search) params.append('search', search);
            if (accountType) params.append('accountType', accountType);
            if (status) params.append('status', status);

            const response = await fetch(`${API_BASE_URL}/admin/users?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to fetch users');
            }

            const data = await response.json();
            setUsers(data.data);
            setTotalPages(data.pagination.totalPages);
        } catch (error) {
            console.error('Users fetch error:', error);
            announce(t('adminPanel.errorLoadingUsers'));
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Sends password recovery email to a user.
     */
    const sendPasswordRecovery = async (userIdentifier: string | number, email: string) => {
        try {
            const response = await fetch(`${API_BASE_URL}/admin/users/${userIdentifier}/reset-password`, {
                method: 'POST',
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (response.ok) {
                toast.success(t('adminPanel.passwordRecoverySent') || `Email de recuperação enviado para ${email}`);
                announce(t('adminPanel.passwordRecoverySent') || `Email de recuperação enviado para ${email}`);
            } else {
                const error = await response.json();
                toast.error(error.error || t('adminPanel.errorSendingRecovery') || 'Erro ao enviar email de recuperação');
                announce(t('adminPanel.errorSendingRecovery') || 'Erro ao enviar email de recuperação');
            }
        } catch (error) {
            console.error('Password recovery error:', error);
            toast.error(t('adminPanel.errorSendingRecovery') || 'Erro ao enviar email de recuperação');
        }
    };

    /**
     * Toggles user status between active and suspended.
     */
    const toggleUserStatus = async (userIdentifier: string | number, currentStatus: string) => {
        try {
            const newStatus = currentStatus === 'activo' ? 'suspenso' : 'activo';
            const response = await fetch(`${API_BASE_URL}/admin/users/${userIdentifier}`, {
                method: 'PUT',
                credentials: 'include',
                headers: getAuthHeaders(),
                body: JSON.stringify({ estado: newStatus })
            });

            if (!response.ok) {
                throw new Error('Failed to update user status');
            }

            announce(`${t('adminPanel.user')} ${newStatus === 'activo' ? t('adminPanel.userActivated') : t('adminPanel.userDeactivated')}`);
            fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
        } catch (error) {
            console.error('Update user status error:', error);
            toast.error(t('adminPanel.errorUpdatingUser'));
            announce(t('adminPanel.errorUpdatingUser'));
        }
    };

    /**
     * Helper function to get user type from numero estudante.
     */
    const getUserTypeFromNumero = (numeroEstudante: string | undefined) => {
        if (!numeroEstudante) return null;
        const firstChar = numeroEstudante.charAt(0).toLowerCase();
        if (firstChar === 'p') {
            return t('accountType.professor') || 'Professor';
        } else if (firstChar === 'a') {
            return t('accountType.student') || 'Aluno';
        }
        return null;
    };

    /**
     * Helper function to get account type label.
     */
    const getAccountTypeLabel = (type: string) => {
        const upperType = type?.toUpperCase();
        switch (upperType) {
            case 'STUDENT': return t('accountType.student') || 'Estudante';
            case 'PROFESSOR':
            case 'TEACHER': return t('accountType.professor') || 'Professor';
            case 'LIBRARIAN':
            case 'STAFF': return t('accountType.librarian') || 'Bibliotecário';
            case 'ADMIN': return t('accountType.admin') || 'Administrador';
            default: return type;
        }
    };

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Fetch users when filters change
    useEffect(() => {
        fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
    }, [currentPage, debouncedSearchTerm, filterType, filterStatus]);

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="border-b border-gray-200 dark:border-dark-border pb-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-isla-primary/10 rounded-lg">
                        <Users className="w-6 h-6 text-isla-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.users') || 'Utilizadores'}
                        </h1>
                        <p className="text-gray-600 dark:text-dark-text-secondary mt-1">
                            Gestão de utilizadores do sistema
                        </p>
                    </div>
                </div>
            </div>

            {/* Users Content */}
            <div className="space-y-6">
                {/* Search and Filters */}
                <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                    <div className="flex flex-col space-y-4">
                        {/* Changed to a grid layout for better stacking on mobile */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                            {/* Search Bar - Takes full width on mobile, 4 columns on desktop */}
                            <div className="md:col-span-4 lg:col-span-5 relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    type="search"
                                    placeholder={t('adminPanel.searchUsers') || 'Pesquisar...'}
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Filters & Actions - Wraps naturally on mobile, aligns right on desktop */}
                            <div className="md:col-span-8 lg:col-span-7 flex flex-col sm:flex-row flex-wrap items-center gap-2 md:justify-end">
                                <select
                                    value={filterType}
                                    onChange={(e) => {
                                        setFilterType(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full sm:w-auto flex-1 md:flex-none px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                                >
                                    <option value="">{t('adminPanel.allTypes') || 'Todos os Tipos'}</option>
                                    <option value="STUDENT">{t('adminPanel.students') || 'Estudantes'}</option>
                                    <option value="LIBRARIAN">{t('userType.librarian') || 'Bibliotecários'}</option>
                                    <option value="ADMIN">{t('adminPanel.administrators') || 'Admins'}</option>
                                </select>

                                <select
                                    value={filterStatus}
                                    onChange={(e) => {
                                        setFilterStatus(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full sm:w-auto flex-1 md:flex-none px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                                >
                                    <option value="">{t('adminPanel.allStatuses') || 'Todos os Estados'}</option>
                                    <option value="activo">{t('adminPanel.active') || 'Ativo'}</option>
                                    <option value="suspenso">{t('adminPanel.suspended') || 'Suspenso'}</option>
                                </select>

                                <div className="flex w-full sm:w-auto gap-2">
                                    <button
                                        onClick={() => fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus)}
                                        disabled={isLoading}
                                        className="flex-1 sm:flex-none p-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors flex items-center justify-center"
                                        aria-label="Refresh"
                                    >
                                        <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                                    </button>

                                    <button
                                        onClick={() => setShowAddUserModal(true)}
                                        className="flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors text-sm whitespace-nowrap"
                                    >
                                        <Plus size={20} />
                                        <span className="inline">{t('adminPanel.createUser') || 'Criar'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Users Grid View - Optimized for List View on Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 items-start">
                    {users.map((userItem) => {
                        const isDropdownOpen = expandedUserIds.has(userItem.id);
                        const studentType = getUserTypeFromNumero(userItem.numero_estudante);
                        const roleType = getAccountTypeLabel(userItem.role);

                        let displayType = '';
                        if (roleType && studentType && roleType !== studentType) {
                            displayType = `${roleType} / ${studentType}`;
                        } else {
                            displayType = studentType || roleType;
                        }
                        
                        const getInitials = (name: string) => {
                            return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
                        };

                        const avatarColors = ['bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-green-500', 'bg-yellow-500', 'bg-red-500', 'bg-indigo-500', 'bg-teal-500'];
                        const avatarColor = avatarColors[userItem.id % avatarColors.length];
                        const userImageUrl = getNormalizedImageUrl(userItem.profile_img);

                        const toggleDropdown = () => {
                            setExpandedUserIds(prev => {
                                const newSet = new Set(prev);
                                if (newSet.has(userItem.id)) newSet.delete(userItem.id);
                                else newSet.add(userItem.id);
                                return newSet;
                            });
                        };

                        return (
                            <div
                                key={userItem.id}
                                className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-sm border border-gray-200 dark:border-dark-border hover:shadow-lg transition-all duration-200 overflow-hidden"
                            >
                                {/* Card Content - Horizontal on Mobile, Vertical on Desktop */}
                                <div className="p-4 flex flex-row md:flex-col items-center md:text-center gap-4 md:gap-0">
                                    
                                    {/* Avatar */}
                                    <div className={`flex-shrink-0 w-12 h-12 md:w-16 md:h-16 ${avatarColor} rounded-full flex items-center justify-center shadow-lg md:mb-3 overflow-hidden relative`}>
                                        {userImageUrl ? (
                                            <img
                                                src={userImageUrl}
                                                alt={userItem.nome}
                                                className="w-full h-full object-cover relative z-10"
                                                onLoad={(e) => {
                                                    const parent = e.currentTarget.parentElement;
                                                    if (parent) {
                                                        const span = parent.querySelector('span');
                                                        if (span) span.classList.add('hidden');
                                                    }
                                                }}
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    const parent = e.currentTarget.parentElement;
                                                    if (parent) {
                                                        const span = parent.querySelector('span');
                                                        if (span) span.classList.remove('hidden');
                                                    }
                                                }}
                                            />
                                        ) : null}
                                        <span className={`text-white font-bold text-sm md:text-lg absolute inset-0 flex items-center justify-center ${userImageUrl ? 'hidden' : ''}`}>
                                            {getInitials(userItem.nome)}
                                        </span>
                                    </div>

                                    {/* User Info - Flex grow on mobile to push content */}
                                    <div className="flex-1 md:w-full min-w-0">
                                        <h3 className="text-sm font-semibold text-gray-900 dark:text-dark-text mb-1 truncate leading-tight text-left md:text-center">
                                            {userItem.nome}
                                        </h3>
                                        <p className="text-xs text-gray-600 dark:text-dark-text-secondary mb-1 md:mb-2 truncate text-left md:text-center">
                                            {userItem.numero_estudante || `#${userItem.id}`}
                                        </p>

                                        <div className="flex justify-start md:justify-center">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] md:text-xs font-medium md:mb-3 ${userItem.estado === 'activo'
                                                ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400'
                                                : 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400'
                                            }`}>
                                                {userItem.estado === 'activo' ? 'Ativo ✓' : 'Suspenso ✗'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Mobile Toggle Arrow (Optional visual cue) */}
                                    <button 
                                        onClick={toggleDropdown}
                                        className="md:hidden p-2 text-gray-400 hover:text-gray-600"
                                    >
                                        <ChevronDown size={20} className={`transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                </div>

                                {/* Desktop Toggle Button (Hidden on Mobile, replaced by the arrow or whole card click) */}
                                <div className="px-4 pb-4 hidden md:block">
                                    <button
                                        onClick={toggleDropdown}
                                        className="w-full flex items-center justify-center space-x-1 px-3 py-2 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg rounded-lg transition-all text-xs font-medium"
                                    >
                                        <span>Ver mais</span>
                                        <ChevronDown 
                                            size={16} 
                                            className={`transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}
                                        />
                                    </button>
                                </div>

                                {/* Expanded Content */}
                                {isDropdownOpen && (
                                    <div className="border-t border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-bg-tertiary/50 p-4 space-y-3">
                                        {/* Additional Info */}
                                        <div className="space-y-2 text-left text-xs">
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="text-gray-600 dark:text-dark-text-secondary font-medium min-w-[60px]">Email:</span>
                                                <span className="text-gray-900 dark:text-dark-text font-medium text-right break-all">{userItem.email}</span>
                                            </div>
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="text-gray-600 dark:text-dark-text-secondary font-medium min-w-[60px]">Tipo:</span>
                                                <span className="text-gray-900 dark:text-dark-text font-medium text-right">{displayType}</span>
                                            </div>
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="text-gray-600 dark:text-dark-text-secondary font-medium min-w-[60px]">Telefone:</span>
                                                <span className="text-gray-900 dark:text-dark-text font-medium text-right">{userItem.phonenumber || 'N/A'}</span>
                                            </div>
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="text-gray-600 dark:text-dark-text-secondary font-medium min-w-[60px]">Registo:</span>
                                                <span className="text-gray-900 dark:text-dark-text font-medium text-right">{new Date(userItem.created_at).toLocaleDateString('pt-PT')}</span>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="space-y-2 pt-3 border-t border-gray-200 dark:border-dark-border">
                                            <button
                                                onClick={() => {
                                                    setSelectedUser(userItem);
                                                    setShowEditUserModal(true);
                                                }}
                                                className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 bg-white dark:bg-dark-bg-secondary text-gray-700 dark:text-dark-text border border-gray-300 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg rounded-lg transition-colors text-xs font-medium shadow-sm"
                                            >
                                                <Edit size={14} />
                                                <span>Editar Perfil</span>
                                            </button>
                                            <button
                                                onClick={() => {
                                                    sendPasswordRecovery(userItem.numero_estudante || userItem.id, userItem.email);
                                                }}
                                                className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors text-xs font-medium"
                                            >
                                                <Mail size={14} />
                                                <span>Reset Password</span>
                                            </button>
                                            <button
                                                onClick={() => {
                                                    toggleUserStatus(userItem.numero_estudante || userItem.id, userItem.estado);
                                                }}
                                                className={`w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-lg transition-colors text-xs font-medium ${
                                                    userItem.estado === 'activo'
                                                        ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30'
                                                        : 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'
                                                }`}
                                            >
                                                <AlertTriangle size={14} />
                                                <span>{userItem.estado === 'activo' ? 'Suspender Conta' : 'Ativar Conta'}</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {users.length === 0 && (
                        <div className="col-span-full bg-white dark:bg-dark-bg-secondary rounded-xl shadow-sm border border-gray-200 dark:border-dark-border p-12 text-center">
                            <Users size={48} className="mx-auto text-gray-400 mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-2">
                                Nenhum utilizador encontrado
                            </h3>
                            <p className="text-gray-600 dark:text-dark-text-secondary">
                                Tente ajustar os filtros de pesquisa
                            </p>
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6 mt-6">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="text-sm text-gray-500 dark:text-dark-text-muted">
                                {t('adminPanel.page')} {currentPage} {t('adminPanel.of')} {totalPages}
                            </div>
                            <div className="flex space-x-2 w-full sm:w-auto justify-center">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                    disabled={currentPage === 1}
                                    className="flex-1 sm:flex-none px-3 py-2 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                                >
                                    {t('adminPanel.previous')}
                                </button>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                    disabled={currentPage === totalPages}
                                    className="flex-1 sm:flex-none px-3 py-2 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                                >
                                    {t('adminPanel.next')}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Modals */}
            <AddUserModal
                isOpen={showAddUserModal}
                onClose={() => setShowAddUserModal(false)}
                onSuccess={() => {
                    setShowAddUserModal(false);
                    fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
                }}
                announce={announce}
            />

            <EditUserModal
                isOpen={showEditUserModal}
                onClose={() => {
                    setShowEditUserModal(false);
                    setSelectedUser(null);
                }}
                onSuccess={() => {
                    setShowEditUserModal(false);
                    setSelectedUser(null);
                    fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
                }}
                user={selectedUser}
                announce={announce}
            />
        </div>
    );
}
