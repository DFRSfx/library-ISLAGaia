import { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    Users,
    Search,
    Edit,
    RefreshCw,
    AlertTriangle,
    CheckCircle,
    MoreVertical,
    Lock,
    Ban
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { EditUserModal } from '../../components/admin/EditUserModal';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { Breadcrumbs } from '../../components/admin/Breadcrumbs';
import { Input, CustomSelect } from '../../components/primitives';
import { useToast } from '../../hooks/useToast';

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
    const { user, announce } = useOutletContext<AdminOutletContext>();
    const { t } = useLanguage();
    const toast = useToast();

    // State
    const [users, setUsers] = useState<User[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);

    // Dropdown State
    const [openMenuUserId, setOpenMenuUserId] = useState<number | null>(null);

    // Modals
    const [showEditUserModal, setShowEditUserModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    // Confirmation Modals
    const [showToggleStatusConfirm, setShowToggleStatusConfirm] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{ userId: number; email?: string; action?: string } | null>(null);
    const [isConfirmLoading, setIsConfirmLoading] = useState(false);
    
    // Debounce
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
    const BACKEND_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3000';

    // Helpers
    const getNormalizedImageUrl = (imageUrl: string | null | undefined): string | null => {
        if (!imageUrl) return null;
        if (imageUrl.startsWith('/uploads/')) return `${BACKEND_URL}${imageUrl}`;
        if (imageUrl.includes('localhost:5173')) return imageUrl.replace('localhost:5173', BACKEND_URL.replace('http://', ''));
        return imageUrl;
    };

    const getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Build filter options for CustomSelect
    const typeFilterOptions = useMemo(() => [
        { value: '', label: t('adminPanel.allTypes') },
        { value: 'STUDENT', label: t('adminPanel.students') },
        { value: 'LIBRARIAN', label: t('adminPanel.librarians') },
        { value: 'ADMIN', label: t('adminPanel.administrators') }
    ], [t]);

    const statusFilterOptions = useMemo(() => [
        { value: '', label: t('adminPanel.allStatuses') },
        { value: 'activo', label: t('adminPanel.active'), icon: <CheckCircle size={14} /> },
        { value: 'suspenso', label: t('adminPanel.suspended'), icon: <Ban size={14} /> }
    ], [t]);

    // Render Helpers
    const getUserTypeLabel = (user: User) => {
        const studentType = user.numero_estudante?.charAt(0).toLowerCase() === 'a' ? t('adminPanel.studentPrefix') :
                            user.numero_estudante?.charAt(0).toLowerCase() === 'p' ? t('adminPanel.professor') : null;

        const roleMap: Record<string, string> = {
            'STUDENT': t('adminPanel.student'),
            'PROFESSOR': t('adminPanel.professor'),
            'LIBRARIAN': t('adminPanel.librarian'),
            'ADMIN': t('adminPanel.admin')
        };

        const role = roleMap[user.role?.toUpperCase()] || user.role;
        const librarianLabel = t('adminPanel.librarian');
        const adminLabel = t('adminPanel.admin');

        if (role === adminLabel) {
            return (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    {role}
                </span>
            );
        }
        if (role === librarianLabel) {
            return (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    {role}
                </span>
            );
        }
        return <span className="text-sm text-gray-700 dark:text-gray-300">{studentType || role}</span>;
    };

    // Fetch Logic
    const fetchUsers = async (page = 1, search = '', accountType = '', status = '') => {
        try {
            setIsLoading(true);
            const params = new URLSearchParams({ page: page.toString(), limit: '10' });
            if (search) params.append('search', search);
            if (accountType) params.append('accountType', accountType);
            if (status) params.append('status', status);

            const response = await fetch(`${API_BASE_URL}/admin/users?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (!response.ok) throw new Error('Failed to fetch users');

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

    // Actions
    const toggleUserStatus = async (userIdentifier: string | number, currentStatus: string) => {
        setOpenMenuUserId(null);
        const action = currentStatus === 'activo' ? 'suspender' : 'ativar';
        setConfirmAction({ userId: userIdentifier as number, action });
        setShowToggleStatusConfirm(true);
    };

    const handleConfirmToggleStatus = async () => {
        if (!confirmAction) return;
        
        // Find user to get current status
        const user = users.find(u => u.id === confirmAction.userId);
        if (!user) return;
        
        setIsConfirmLoading(true);
        try {
            const newStatus = user.estado === 'activo' ? 'suspenso' : 'activo';
            const response = await fetch(`${API_BASE_URL}/admin/users/${confirmAction.userId}`, {
                method: 'PUT',
                credentials: 'include',
                headers: getAuthHeaders(),
                body: JSON.stringify({ estado: newStatus })
            });

            if (!response.ok) throw new Error('Failed');

            toast.success(newStatus === 'activo' ? t('adminPanel.userActivatedSuccess') : t('adminPanel.userSuspendedSuccess'));
            fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
            setShowToggleStatusConfirm(false);
            setConfirmAction(null);
        } catch (error) {
            toast.error(t('adminPanel.errorUpdatingStatus'));
        } finally {
            setIsConfirmLoading(false);
        }
    };

    // Effects
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearchTerm(searchTerm), 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
    }, [currentPage, debouncedSearchTerm, filterType, filterStatus]);

    return (
        <>
            <div className="space-y-6">
            {/* Breadcrumbs */}
            <Breadcrumbs items={[{ label: t('adminPanel.users') || 'Utilizadores' }]} />

            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                    {t('adminPanel.users') || 'Utilizadores'}
                </h1>
                <p className="mt-1 text-sm text-gray-700 dark:text-dark-text-secondary font-medium">
                    {t('adminPanel.usersDescription')}
                </p>
            </div>

            {/* Actions Bar */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4">
                <div className="flex flex-col md:flex-row gap-4 justify-between items-end">

                    {/* Search */}
                    <div className="w-full md:max-w-md">
                        <Input
                            id="search-users"
                            label={t('adminPanel.searchUserPlaceholder')}
                            placeholder={t('adminPanel.searchUserPlaceholder')}
                            type="search"
                            value={searchTerm}
                            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                            leftIcon={<Search size={16} />}
                            showLabel={false}
                            variant="gray"
                        />
                    </div>

                    {/* Filters */}
                    <div className="flex flex-wrap gap-3 w-full md:w-auto justify-end">
                        <div className="min-w-[160px]">
                            <CustomSelect
                                id="filter-type"
                                label={t('adminPanel.allTypes')}
                                value={filterType}
                                options={typeFilterOptions}
                                onChange={(value) => { setFilterType(value); setCurrentPage(1); }}
                                showLabel={false}
                            />
                        </div>

                        <div className="min-w-[160px]">
                            <CustomSelect
                                id="filter-status"
                                label={t('adminPanel.allStatuses')}
                                value={filterStatus}
                                options={statusFilterOptions}
                                onChange={(value) => { setFilterStatus(value); setCurrentPage(1); }}
                                showLabel={false}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-visible">
                <div className="overflow-x-auto min-h-[400px]">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-dark-border">
                        <thead className="bg-gray-50 dark:bg-dark-bg-tertiary">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('adminPanel.tableUser')}</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('adminPanel.tableTypeNumber')}</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('adminPanel.tableStatus')}</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('adminPanel.tableRegistrationDate')}</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('adminPanel.tableActions')}</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-200 dark:divide-dark-border">
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                                        {isLoading ? <RefreshCw className="animate-spin mx-auto h-6 w-6" /> : t('adminPanel.noUsersFound')}
                                    </td>
                                </tr>
                            ) : (
                                users.map((user, index) => {
                                    // Lógica para detetar se é uma das últimas linhas
                                    const isLastRows = index >= users.length - 2 && users.length > 2;

                                    return (
                                        <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-10 w-10">
                                                        {user.profile_img ? (
                                                            <img className="h-10 w-10 rounded-full object-cover ring-2 ring-gray-100 dark:ring-gray-700" src={getNormalizedImageUrl(user.profile_img) || ''} alt="" />
                                                        ) : (
                                                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center text-white font-bold text-xs ring-2 ring-gray-100 dark:ring-gray-700">
                                                                {getInitials(user.nome)}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="ml-4">
                                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{user.nome}</div>
                                                        <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {getUserTypeLabel(user)}
                                                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                                    {user.numero_estudante || '-'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <span className={`h-2.5 w-2.5 rounded-full mr-2 ${
                                                        user.estado === 'activo' ? 'bg-green-500' : 'bg-red-500'
                                                    }`}></span>
                                                    <span className={`text-sm font-medium ${
                                                        user.estado === 'activo' ? 'text-gray-700 dark:text-gray-300' : 'text-red-600 dark:text-red-400'
                                                    }`}>
                                                        {user.estado === 'activo' ? t('adminPanel.active') : t('adminPanel.suspended')}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                                {new Date(user.created_at).toLocaleDateString('pt-PT')}
                                            </td>
                                            
                                            {/* Coluna de Ações com Dropdown */}
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="relative inline-block text-left">
                                                    
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setOpenMenuUserId(openMenuUserId === user.id ? null : user.id);
                                                        }}
                                                        className={`p-2 rounded-full transition-colors ${
                                                            openMenuUserId === user.id 
                                                            ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300' 
                                                            : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                                        }`}
                                                    >
                                                        <MoreVertical size={20} />
                                                    </button>

                                                    {/* Dropdown Menu */}
                                                    {openMenuUserId === user.id && (
                                                        <>
                                                            <div 
                                                                className="fixed inset-0 z-10 cursor-default" 
                                                                onClick={() => setOpenMenuUserId(null)} 
                                                            />
                                                            
                                                            <div className={`absolute right-0 z-50 w-48 bg-white dark:bg-dark-bg-tertiary rounded-lg shadow-lg ring-1 ring-black ring-opacity-5 dark:ring-white dark:ring-opacity-10 overflow-hidden animate-in fade-in zoom-in-95 duration-100 ${
                                                                isLastRows 
                                                                    ? 'bottom-full mb-2 origin-bottom-right' 
                                                                    : 'top-full mt-2 origin-top-right'
                                                            }`}>
                                                                <div className="py-1">
                                                                    <button
                                                                        onClick={() => {
                                                                            setOpenMenuUserId(null);
                                                                            setSelectedUser(user);
                                                                            setShowEditUserModal(true);
                                                                        }}
                                                                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-bg-secondary flex items-center gap-2"
                                                                    >
                                                                        <Edit size={16} className="text-gray-400" />
                                                                        {t('adminPanel.editDetails')}
                                                                    </button>

                                                                    <div className="border-t border-gray-100 dark:border-dark-border my-1"></div>
                                                                    
                                                                    <button
                                                                        onClick={() => toggleUserStatus(user.numero_estudante || user.id, user.estado)}
                                                                        className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 ${
                                                                            user.estado === 'activo' 
                                                                            ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10' 
                                                                            : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/10'
                                                                        }`}
                                                                    >
                                                                        {user.estado === 'activo' ? <Ban size={16} /> : <CheckCircle size={16} />}
                                                                        {user.estado === 'activo' ? t('adminPanel.suspendAccount') : t('adminPanel.activateAccount')}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-border flex items-center justify-between bg-white dark:bg-dark-bg-secondary">
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                            {t('adminPanel.page')} {currentPage} {t('adminPanel.of')} {totalPages}
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 dark:bg-dark-bg-tertiary dark:border-dark-border dark:text-white transition-colors"
                            >
                                {t('adminPanel.previous')}
                            </button>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={currentPage === totalPages}
                                className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 dark:bg-dark-bg-tertiary dark:border-dark-border dark:text-white transition-colors"
                            >
                                {t('adminPanel.next')}
                            </button>
                        </div>
                    </div>
                )}
            </div>
            </div>

            {/* Modals - Outside space-y-6 to prevent inherited spacing */}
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
                currentUserRole={user?.role || user?.accountType || ''}
                user={selectedUser}
                announce={announce}
            />

            {/* Confirmation Modals */}
            <ConfirmationModal
                isOpen={showToggleStatusConfirm}
                title={confirmAction?.action === 'suspender' ? t('adminPanel.suspendUser') : t('adminPanel.activateUser')}
                message={confirmAction?.action === 'suspender' ? t('adminPanel.confirmSuspendUser') : t('adminPanel.confirmActivateUser')}
                confirmText={confirmAction?.action === 'suspender' ? t('adminPanel.suspend') : t('adminPanel.activate')}
                cancelText={t('common.cancel')}
                isDangerous={confirmAction?.action === 'suspender'}
                isLoading={isConfirmLoading}
                onConfirm={handleConfirmToggleStatus}
                onCancel={() => {
                    setShowToggleStatusConfirm(false);
                    setConfirmAction(null);
                }}
            />
        </>
    );
}