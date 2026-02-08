import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    Users,
    Search,
    Edit,
    Plus,
    Mail,
    RefreshCw,
    AlertTriangle,
    CheckCircle,
    MoreVertical,
    Lock,
    Ban
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { AddUserModal } from '../../components/admin/AddUserModal';
import { EditUserModal } from '../../components/admin/EditUserModal';
import { ConfirmationModal } from '../../components/ConfirmationModal';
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
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [showEditUserModal, setShowEditUserModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    
    // Confirmation Modals
    const [showResetPasswordConfirm, setShowResetPasswordConfirm] = useState(false);
    const [showToggleStatusConfirm, setShowToggleStatusConfirm] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{ userId: number; email?: string; action?: string } | null>(null);
    const [isConfirmLoading, setIsConfirmLoading] = useState(false);
    
    // Debounce
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    // Helpers
    const getNormalizedImageUrl = (imageUrl: string | null | undefined): string | null => {
        if (!imageUrl) return null;
        if (imageUrl.startsWith('/uploads/')) return `http://localhost:3000${imageUrl}`;
        if (imageUrl.includes('localhost:5173')) return imageUrl.replace('localhost:5173', 'localhost:3000');
        return imageUrl;
    };

    const getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Render Helpers
    const getUserTypeLabel = (user: User) => {
        const studentType = user.numero_estudante?.charAt(0).toLowerCase() === 'a' ? 'Aluno' : 
                            user.numero_estudante?.charAt(0).toLowerCase() === 'p' ? 'Professor' : null;
        
        const roleMap: Record<string, string> = {
            'STUDENT': 'Estudante',
            'PROFESSOR': 'Professor', 
            'LIBRARIAN': 'Bibliotecário',
            'ADMIN': 'Admin'
        };

        const role = roleMap[user.role?.toUpperCase()] || user.role;
        
        if (role === 'Admin') {
            return (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    {role}
                </span>
            );
        }
        if (role === 'Bibliotecário') {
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
    const sendPasswordRecovery = async (userIdentifier: string | number, email: string) => {
        setOpenMenuUserId(null);
        setConfirmAction({ userId: userIdentifier as number, email });
        setShowResetPasswordConfirm(true);
    };

    const handleConfirmResetPassword = async () => {
        if (!confirmAction) return;
        
        setIsConfirmLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/admin/users/${confirmAction.userId}/reset-password`, {
                method: 'POST',
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (response.ok) {
                toast.success(`Email enviado para ${confirmAction.email}`);
                setShowResetPasswordConfirm(false);
                setConfirmAction(null);
            } else {
                toast.error('Erro ao enviar email');
            }
        } catch (error) {
            toast.error('Erro ao comunicar com servidor');
        } finally {
            setIsConfirmLoading(false);
        }
    };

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

            toast.success(`Utilizador ${newStatus === 'activo' ? 'ativado' : 'suspenso'} com sucesso`);
            fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
            setShowToggleStatusConfirm(false);
            setConfirmAction(null);
        } catch (error) {
            toast.error('Erro ao atualizar estado');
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
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                    {t('adminPanel.users') || 'Utilizadores'}
                </h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-dark-text-secondary">
                    Gestão de utilizadores e permissões do sistema
                </p>
            </div>

            {/* Actions Bar */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4">
                <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
                    
                    {/* Search */}
                    <div className="relative w-full md:max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="text"
                            placeholder="Pesquisar por nome, email ou número..."
                            value={searchTerm}
                            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                        />
                    </div>

                    {/* Filters & Actions */}
                    <div className="flex flex-wrap gap-3 w-full md:w-auto justify-end">
                        <select
                            value={filterType}
                            onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
                            className="px-3 py-2 border border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-tertiary text-sm focus:ring-2 focus:ring-isla-primary outline-none"
                        >
                            <option value="">Todos os Tipos</option>
                            <option value="STUDENT">Estudantes</option>
                            <option value="LIBRARIAN">Bibliotecários</option>
                            <option value="ADMIN">Administradores</option>
                        </select>

                        <select
                            value={filterStatus}
                            onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
                            className="px-3 py-2 border border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-tertiary text-sm focus:ring-2 focus:ring-isla-primary outline-none"
                        >
                            <option value="">Todos os Estados</option>
                            <option value="activo">Ativo</option>
                            <option value="suspenso">Suspenso</option>
                        </select>

                        <button
                            onClick={() => setShowAddUserModal(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors text-sm font-medium shadow-sm"
                        >
                            <Plus size={18} />
                            <span className="hidden sm:inline">Adicionar Utilizador</span>
                            <span className="sm:hidden">Novo</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-visible">
                <div className="overflow-x-auto min-h-[400px]">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-dark-border">
                        <thead className="bg-gray-50 dark:bg-dark-bg-tertiary">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Utilizador</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tipo / Nº</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Estado</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Data Registo</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-200 dark:divide-dark-border">
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                                        {isLoading ? <RefreshCw className="animate-spin mx-auto h-6 w-6" /> : "Nenhum utilizador encontrado."}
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
                                                        {user.estado === 'activo' ? 'Ativo' : 'Suspenso'}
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
                                                                        Editar Detalhes
                                                                    </button>
                                                                    
                                                                    <button
                                                                        onClick={() => sendPasswordRecovery(user.numero_estudante || user.id, user.email)}
                                                                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-bg-secondary flex items-center gap-2"
                                                                    >
                                                                        <Lock size={16} className="text-gray-400" />
                                                                        Redefinir Senha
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
                                                                        {user.estado === 'activo' ? 'Suspender Conta' : 'Ativar Conta'}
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
                            Página {currentPage} de {totalPages}
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 dark:bg-dark-bg-tertiary dark:border-dark-border dark:text-white transition-colors"
                            >
                                Anterior
                            </button>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={currentPage === totalPages}
                                className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 dark:bg-dark-bg-tertiary dark:border-dark-border dark:text-white transition-colors"
                            >
                                Seguinte
                            </button>
                        </div>
                    </div>
                )}
            </div>
            </div>

            {/* Modals - Outside space-y-6 to prevent inherited spacing */}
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

            {/* Confirmation Modals */}
            <ConfirmationModal
                isOpen={showResetPasswordConfirm}
                title="Enviar Email de Reset"
                message={`Tem a certeza que deseja enviar um email de reset de password para ${confirmAction?.email}?`}
                confirmText="Enviar Email"
                cancelText="Cancelar"
                isDangerous={false}
                isLoading={isConfirmLoading}
                onConfirm={handleConfirmResetPassword}
                onCancel={() => {
                    setShowResetPasswordConfirm(false);
                    setConfirmAction(null);
                }}
            />

            <ConfirmationModal
                isOpen={showToggleStatusConfirm}
                title={confirmAction?.action === 'suspender' ? 'Suspender Utilizador' : 'Ativar Utilizador'}
                message={`Tem a certeza que deseja ${confirmAction?.action} este utilizador?`}
                confirmText={confirmAction?.action === 'suspender' ? 'Suspender' : 'Ativar'}
                cancelText="Cancelar"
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