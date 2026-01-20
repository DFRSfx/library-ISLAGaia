import React, { useState, useEffect } from 'react';
import {
    Users,
    BookOpen,
    Calendar,
    BarChart3,
    Book,
    AlertTriangle,
    CheckCircle,
    Search,
    Edit,
    Eye,
    RefreshCw,
    Plus,
    Mail,
    FileText,
    ChevronDown,
    Clock,
    Settings
} from 'lucide-react';
import { AppBreadcrumb } from '../AppBreadcrumb';
import { useLanguage } from '../../contexts/LanguageContext';
import { AddBookModal } from './AddBookModal';
import { ViewBookModal } from './ViewBookModal';
import { EditBookModal } from './EditBookModal';
import { AddUserModal } from './AddUserModal';
import { EditUserModal } from './EditUserModal';
import { AddLoanModal } from './AddLoanModal';
import { ReservationQueueModal } from './ReservationQueueModal';
import { RenewalRequestModal } from './RenewalRequestModal';
import { GlobalSettingsTab } from './GlobalSettingsTab';
import toast from 'react-hot-toast';

interface AdminPanelProps {
    user: any;
    announce: (message: string) => void;
}

interface DashboardStats {
    users: {
        student: number;
        professor: number;
        librarian: number;
        admin: number;
    };
    resources: {
        book: number;
        article: number;
        thesis: number;
        ebook: number;
    };
    activeLoans: number;
    overdueLoans: number;
    activeReservations: number;
    recentActivity: Array<{ date: string; count: number }>;
}

interface TopRequestedBook {
    id: number;
    codigo: string;
    titulo: string;
    tipo: string;
    stock: number;
    disponibilidade_status: string;
    imagens: any[];
    authors: string[];
    reservation_count: number;
    loan_count: number;
    total_requests: number;
    pending_reservations: number;
}

interface HighDemandBook {
    id: number;
    codigo: string;
    titulo: string;
    tipo: string;
    stock: number;
    disponibilidade_status: string;
    imagens: any[];
    authors: string[];
    pending_reservations: number;
    out_of_stock_count: number;
    warning_level: 'high' | 'medium' | 'low';
}

interface BookStatistics {
    topRequested: TopRequestedBook[];
    highDemandLowStock: HighDemandBook[];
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

interface BookItem {
    id: number;
    codigo?: string;
    tipo: string;
    titulo: string;
    subtitulo?: string;
    resumo?: string;
    isbn?: string;
    ano?: number;
    edicao?: string;
    idioma?: string;
    paginas?: number;
    editora?: string;
    imagens?: string;
    autores?: string;
    categorias?: string;
    disponibilidade_status: string;
    stock?: number;
    created_at: string;
    condicao?: string;
    notas_condicao?: string;
    is_novidade?: boolean;
}

interface Loan {
    id: number;
    loan_date: string;
    due_date: string;
    return_date?: string;
    renewal_count: number;
    max_renewals: number;
    status: string;
    notes?: string;
    first_name: string;
    last_name: string;
    email: string;
    account_type: string;
    title: string;
    authors: string[];
    resource_type: string;
    created_by_name: string;
}

interface AuditLog {
    id: number;
    user_id: number | null;
    user_name: string | null;
    user_email: string | null;
    action: string;
    target_type: string | null;
    target_id: number | null;
    meta: any;
    created_at: string;
}

/**
 * Comprehensive administration panel for managing library system.
 * Provides tabs for dashboard analytics, user management, book management, loans, and audit logs.
 * 
 * Features:
 * - Dashboard with statistics, charts, and book demand analytics
 * - User management with search, filtering, and profile editing
 * - Book catalog management with CRUD operations
 * - Loan tracking and management with return functionality
 * - Audit log viewer with action and entity filtering
 * - Real-time search with debouncing (500ms delay)
 * - Pagination for large datasets
 * - Loading overlays (shown after 500ms delay)
 * - Role-based access control (admin and librarian only)
 * 
 * Context: Primary interface for administrators and librarians
 * 
 * @param {AdminPanelProps} props - Component props
 * @param {Object} props.user - Current logged-in user object with role information
 * @param {Function} props.announce - Function to announce messages to screen readers
 * 
 * @returns {JSX.Element} Complete admin panel interface with tabbed navigation
 */
export const AdminPanel: React.FC<AdminPanelProps> = ({ user, announce }) => {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isLoading, setIsLoading] = useState(false);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [bookStats, setBookStats] = useState<BookStatistics | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [books, setBooks] = useState<BookItem[]>([]);
    const [loans, setLoans] = useState<Loan[]>([]);
    const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterAction, setFilterAction] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [showAddBookModal, setShowAddBookModal] = useState(false);
    const [showViewBookModal, setShowViewBookModal] = useState(false);
    const [showEditBookModal, setShowEditBookModal] = useState(false);
    const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [showEditUserModal, setShowEditUserModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [showAddLoanModal, setShowAddLoanModal] = useState(false);
    const [filterStatus, setFilterStatus] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [showLoading, setShowLoading] = useState(false);
    const [expandedUserIds, setExpandedUserIds] = useState<Set<number>>(new Set());
    const [isReservationQueueOpen, setIsReservationQueueOpen] = useState(false);
    const [selectedBookForQueue, setSelectedBookForQueue] = useState<{ id: number; title: string } | null>(null);
    const [booksWithReservations, setBooksWithReservations] = useState<any[]>([]);
    const [showRenewalRequestModal, setShowRenewalRequestModal] = useState(false);
    const [renewalRequestCount, setRenewalRequestCount] = useState(0);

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
     * NOTE: Authentication is now handled via HTTP-only cookies.
     * No need to manually add Authorization header - use credentials: 'include' instead.
     *
     * @returns {Object} HTTP headers object with Content-Type
     */
    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    /**
     * Handle opening edit book modal with selected book
     */
    const handleOpenEditBookModal = (book: BookItem) => {
        setSelectedBook(book);
        setShowViewBookModal(false);
        setShowEditBookModal(true);
    };

    /**
     * Handle opening create loan modal with selected book
     */
    const handleOpenCreateLoanModal = (book: BookItem) => {
        setSelectedBook(book);
        setShowViewBookModal(false);
        setShowAddLoanModal(true);
    };

    /**
     * Handle removing/deleting a book
     */
    const handleRemoveBook = async (bookId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/books/${bookId}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao abater recurso');
            }

            // Refresh the books list
            setBooks(books.filter(b => b.id !== bookId));
            toast.success('Recurso abatido com sucesso');
            announce('Recurso abatido com sucesso');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Erro ao abater recurso';
            toast.error(message);
            announce(`Erro: ${message}`);
            throw error;
        }
    };

    // Check if user is admin or librarian
    const isAdminOrLibrarian =
        user?.accountType?.toUpperCase() === 'ADMIN' ||
        user?.accountType?.toUpperCase() === 'LIBRARIAN' ||
        user?.role?.toUpperCase() === 'ADMIN' ||
        user?.role?.toUpperCase() === 'LIBRARIAN';

    if (!isAdminOrLibrarian) {
        return (
            <div className="container mx-auto px-4 py-8">
                <div className="text-center bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-12">
                    <AlertTriangle size={64} className="mx-auto text-yellow-500 mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-4">{t('adminPanel.accessDenied')}</h2>
                    <p className="text-gray-600 dark:text-dark-text-secondary">
                        {t('adminPanel.accessDeniedMessage')}
                    </p>
                </div>
            </div>
        );
    }

    /**
     * Fetches dashboard statistics including user counts, resource counts, and loan metrics.
     * Implements delayed loading overlay (shown only if request takes > 500ms).
     * 
     * Side effects:
     * - Sets isLoading to true during fetch
     * - Shows loading overlay after 500ms delay
     * - Updates stats state with fetched data
     * - Calls announce function on error
     * - Clears loading timer and resets states in finally block
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchDashboardStats = async () => {
        try {
            setIsLoading(true);

            // Only show loading overlay if request takes more than 500ms
            const loadingTimer = setTimeout(() => {
                if (isLoading) {
                    setShowLoading(true);
                }
            }, 500);

            const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            clearTimeout(loadingTimer);

            if (!response.ok) {
                throw new Error('Failed to fetch dashboard stats');
            }

            const data = await response.json();
            setStats(data);
        } catch (error) {
            console.error('Dashboard stats error:', error);
            announce(t('adminPanel.errorLoadingStats'));
        } finally {
            setIsLoading(false);
            setShowLoading(false);
        }
    };

    /**
     * Fetches book statistics including top requested books and high demand/low stock alerts.
     * Retrieves analytics data for dashboard display.
     * 
     * Side effects:
     * - Updates bookStats state with fetched data
     * - Logs error to console on failure (no user notification)
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchBookStatistics = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/admin/statistics/top-requested-books?limit=10`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to fetch book statistics');
            }

            const data = await response.json();
            setBookStats(data);
        } catch (error) {
            console.error('Book statistics error:', error);
        }
    };

    /**
     * Fetches paginated list of users with optional filtering.
     * Supports search by name/email, account type filtering, and status filtering.
     * Implements delayed loading overlay (shown only if request takes > 500ms).
     * 
     * @param {number} [page=1] - Page number to fetch
     * @param {string} [search=''] - Search term for filtering users
     * @param {string} [accountType=''] - Account type filter (STUDENT, PROFESSOR, etc.)
     * @param {string} [status=''] - Status filter (activo, suspenso)
     * 
     * Side effects:
     * - Sets isLoading to true during fetch
     * - Shows loading overlay after 500ms delay
     * - Updates users state with fetched data
     * - Updates totalPages for pagination
     * - Calls announce function on error
     * - Clears loading timer and resets states in finally block
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchUsers = async (page = 1, search = '', accountType = '', status = '') => {
        try {
            setIsLoading(true);

            // Only show loading overlay if request takes more than 500ms
            const loadingTimer = setTimeout(() => {
                if (isLoading) {
                    setShowLoading(true);
                }
            }, 500);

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

            clearTimeout(loadingTimer);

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
            setShowLoading(false);
        }
    };

    /**
     * Sends password recovery email to a user.
     * Triggers password reset flow via admin interface.
     * 
     * @param {string | number} userIdentifier - User ID or student number
     * @param {string} email - User's email address for confirmation message
     * 
     * Side effects:
     * - Makes POST request to reset-password endpoint
     * - Shows toast notification for success/error
     * - Calls announce function with status message
     * 
     * @returns {Promise<void>} Promise that resolves when request completes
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
            announce(t('adminPanel.errorSendingRecovery') || 'Erro ao enviar email de recuperação');
        }
    };

    /**
     * Fetches paginated list of books with optional filtering.
     * Supports search by title/author and type filtering.
     * Implements delayed loading overlay (shown only if request takes > 500ms).
     * 
     * @param {number} [page=1] - Page number to fetch
     * @param {string} [search=''] - Search term for filtering books
     * @param {string} [type=''] - Resource type filter (book, article, thesis, ebook)
     * 
     * Side effects:
     * - Sets isLoading to true during fetch
     * - Shows loading overlay after 500ms delay
     * - Updates books state with fetched data
     * - Calculates and updates totalPages for pagination
     * - Calls announce function on error
     * - Clears loading timer and resets states in finally block
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchBooks = async (page = 1, search = '', type = '') => {
        try {
            setIsLoading(true);

            // Only show loading overlay if request takes more than 500ms
            const loadingTimer = setTimeout(() => {
                if (isLoading) {
                    setShowLoading(true);
                }
            }, 500);

            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10'
            });

            if (search) params.append('search', search);
            if (type) params.append('type', type);

            const response = await fetch(`${API_BASE_URL}/books?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            clearTimeout(loadingTimer);

            if (!response.ok) {
                throw new Error('Failed to fetch books');
            }

            const data = await response.json();
            setBooks(data.data);
            setTotalPages(Math.ceil(data.pagination.total / 10));
        } catch (error) {
            console.error('Books fetch error:', error);
            announce(t('adminPanel.errorLoadingBooks') || 'Erro ao carregar livros');
        } finally {
            setIsLoading(false);
            setShowLoading(false);
        }
    };

    /**
     * Fetches paginated list of loans with optional filtering.
     * Supports filtering by loan status and user ID.
     * Implements delayed loading overlay (shown only if request takes > 500ms).
     * 
     * @param {number} [page=1] - Page number to fetch
     * @param {string} [status=''] - Loan status filter (active, overdue, returned)
     * @param {string} [userId=''] - User ID to filter loans by specific user
     * 
     * Side effects:
     * - Sets isLoading to true during fetch
     * - Shows loading overlay after 500ms delay
     * - Updates loans state with fetched data
     * - Updates totalPages for pagination
     * - Calls announce function on error
     * - Clears loading timer and resets states in finally block
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchLoans = async (page = 1, status = '', userId = '') => {
        try {
            setIsLoading(true);

            // Only show loading overlay if request takes more than 500ms
            const loadingTimer = setTimeout(() => {
                if (isLoading) {
                    setShowLoading(true);
                }
            }, 500);

            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10'
            });

            if (status) params.append('status', status);
            if (userId) params.append('userId', userId);

            const response = await fetch(`${API_BASE_URL}/admin/loans?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            clearTimeout(loadingTimer);

            if (!response.ok) {
                throw new Error('Failed to fetch loans');
            }

            const data = await response.json();
            setLoans(data.data);
            setTotalPages(data.pagination.totalPages);
        } catch (error) {
            console.error('Loans fetch error:', error);
            announce(t('adminPanel.errorLoadingLoans'));
        } finally {
            setIsLoading(false);
            setShowLoading(false);
        }
    };

    /**
     * Fetches paginated audit logs with optional filtering.
     * Retrieves system activity logs for monitoring and compliance.
     * Implements delayed loading overlay (shown only if request takes > 500ms).
     * 
     * @param {number} [page=1] - Page number to fetch
     * @param {string} [action=''] - Action type filter (CREATE_BOOK, UPDATE_USER, etc.)
     * @param {string} [targetType=''] - Target entity type filter (USER, BOOK, LOAN, etc.)
     * 
     * Side effects:
     * - Sets isLoading to true during fetch
     * - Shows loading overlay after 500ms delay
     * - Updates auditLogs state with fetched data (50 items per page)
     * - Updates totalPages for pagination
     * - Calls announce function on error
     * - Clears loading timer and resets states in finally block
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchAuditLogs = async (page = 1, action = '', targetType = '') => {
        try {
            setIsLoading(true);

            const loadingTimer = setTimeout(() => {
                if (isLoading) {
                    setShowLoading(true);
                }
            }, 500);

            const params = new URLSearchParams({
                page: page.toString(),
                limit: '50'
            });

            if (action) params.append('action', action);
            if (targetType) params.append('targetType', targetType);

            const response = await fetch(`${API_BASE_URL}/admin/audit-logs?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            clearTimeout(loadingTimer);

            if (!response.ok) {
                throw new Error('Failed to fetch audit logs');
            }

            const data = await response.json();
            setAuditLogs(data.data);
            setTotalPages(data.pagination.totalPages);
        } catch (error) {
            console.error('Audit logs fetch error:', error);
            announce(t('adminPanel.errorLoadingLogs') || 'Erro ao carregar logs');
        } finally {
            setIsLoading(false);
            setShowLoading(false);
        }
    };

    /**
     * Fetches books that have pending reservations
     * Used by the Reservations tab to display books with queue information
     */
    const fetchBooksWithReservations = async (page = 1) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '50'
            });

            const response = await fetch(`${API_BASE_URL}/admin/books-with-reservations?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to fetch books with reservations');
            }

            const data = await response.json();
            setBooksWithReservations(data.data);
            setTotalPages(data.pagination.totalPages);
            setCurrentPage(page);
        } catch (error) {
            console.error('Books with reservations fetch error:', error);
            announce(t('adminPanel.errorLoadingBooks') || 'Erro ao carregar livros com reservas');
        } finally {
            setIsLoading(false);
            setShowLoading(false);
        }
    };

    /**
     * Marks a loan as returned via admin panel.
     * Updates loan status and refreshes the loans list.
     * 
     * @param {number} loanId - ID of the loan to return
     * 
     * Side effects:
     * - Makes POST request to return loan endpoint
     * - Calls announce function with success message
     * - Calls fetchLoans to refresh the list
     * - Logs error and announces failure on error
     * 
     * @returns {Promise<void>} Promise that resolves when return completes
     */
    const handleReturnLoan = async (loanId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/admin/loans/${loanId}/return`, {
                method: 'POST',
                credentials: 'include',
                headers: getAuthHeaders(),
                body: JSON.stringify({ notes: 'Returned via admin panel' })
            });

            if (!response.ok) {
                throw new Error('Failed to return loan');
            }

            announce(t('adminPanel.loanReturned'));
            fetchLoans(currentPage, filterType);
        } catch (error) {
            console.error('Return loan error:', error);
            announce(t('adminPanel.errorReturning'));
        }
    };

    /**
     * Toggles user account status between active and suspended.
     * Updates user status via API and refreshes the users list.
     * 
     * @param {string | number} userIdentifier - User ID or student number
     * @param {string} currentStatus - Current status ('activo' or 'suspenso')
     * 
     * Side effects:
     * - Makes PUT request to update user status
     * - Calls announce function with success message
     * - Calls fetchUsers to refresh the list
     * - Shows toast error message on failure
     * 
     * @returns {Promise<void>} Promise that resolves when update completes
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
     * Fetches the count of pending renewal requests from the API.
     * Updates the renewalRequestCount state.
     */
    const fetchRenewalRequestCount = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/renewal-requests/admin/pending?limit=1&offset=0`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (response.ok) {
                const data = await response.json();
                setRenewalRequestCount(data.total || 0);
            }
        } catch (error) {
            console.error('Error fetching renewal request count:', error);
        }
    };

    // Fetch renewal request count on component mount
    useEffect(() => {
        fetchRenewalRequestCount();
    }, []);

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 500); // Wait 500ms after user stops typing

        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        if (activeTab === 'dashboard') {
            fetchDashboardStats();
            fetchBookStatistics();
        } else if (activeTab === 'users') {
            fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
        } else if (activeTab === 'books') {
            fetchBooks(currentPage, debouncedSearchTerm, filterType);
        } else if (activeTab === 'loans') {
            fetchLoans(currentPage, filterType);
        } else if (activeTab === 'reservations') {
            fetchBooksWithReservations(currentPage);
        } else if (activeTab === 'logs') {
            fetchAuditLogs(currentPage, filterAction, filterType);
        }
    }, [activeTab, currentPage, debouncedSearchTerm, filterType, filterStatus, filterAction]);

    /**
     * Formats a date string to Portuguese locale format (DD/MM/YYYY).
     * 
     * @param {string} dateString - ISO date string to format
     * @returns {string} Formatted date string in pt-PT locale
     */
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('pt-PT');
    };

    /**
     * Formats a date-time string to Portuguese locale format with time (DD/MM/YYYY, HH:MM:SS).
     * 
     * @param {string} dateString - ISO date-time string to format
     * @returns {string} Formatted date-time string in pt-PT locale
     */
    const formatDateTime = (dateString: string) => {
        return new Date(dateString).toLocaleString('pt-PT');
    };

    /**
     * Returns appropriate CSS classes for loan status badges.
     * Provides color-coded styling for active, overdue, and returned statuses.
     * 
     * @param {string} status - Loan status (active, overdue, returned)
     * @returns {string} Tailwind CSS classes for status badge
     */
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'text-green-800 bg-green-50 dark:text-green-300 dark:bg-green-900/30';
            case 'overdue': return 'text-red-800 bg-red-50 dark:text-red-300 dark:bg-red-900/30';
            case 'returned': return 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-800';
            default: return 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-800';
        }
    };

    /**
     * Translates account type codes to localized labels.
     * Handles various account type variations (STUDENT, PROFESSOR, TEACHER, etc.).
     * 
     * @param {string} type - Account type code
     * @returns {string} Translated account type label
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

    /**
     * Translates audit log action codes to localized labels.
     * Maps system action codes to human-readable descriptions.
     * 
     * @param {string} action - Action code (CREATE_BOOK, UPDATE_USER, etc.)
     * @returns {string} Translated action label or original code if not mapped
     */
    const getActionLabel = (action: string) => {
        const actionMap: { [key: string]: string } = {
            'CREATE_BOOK': t('adminPanel.actionCreateBook'),
            'UPDATE_BOOK': t('adminPanel.actionUpdateBook'),
            'DELETE_BOOK': t('adminPanel.actionDeleteBook'),
            'CREATE_LOAN': t('adminPanel.actionCreateLoan'),
            'RETURN_LOAN': t('adminPanel.actionReturnLoan'),
            'CREATE_USER': t('adminPanel.actionCreateUser'),
            'UPDATE_USER': t('adminPanel.actionUpdateUser'),
            'SUSPEND_USER': t('adminPanel.actionSuspendUser'),
            'RESET_PASSWORD_REQUEST': t('adminPanel.actionResetPassword'),
            'LOGIN': t('adminPanel.actionLogin'),
            'LOGOUT': t('adminPanel.actionLogout')
        };
        return actionMap[action] || action;
    };

    /**
     * Translates audit log target type codes to localized labels.
     * Maps entity type codes to human-readable descriptions.
     * 
     * @param {string | null} targetType - Target type code (USER, BOOK, LOAN, RESERVATION)
     * @returns {string} Translated target type label or '-' if null
     */
    const getTargetTypeLabel = (targetType: string | null) => {
        if (!targetType) return '-';
        const typeMap: { [key: string]: string } = {
            'USER': t('adminPanel.targetTypeUser'),
            'BOOK': t('adminPanel.targetTypeBook'),
            'LOAN': t('adminPanel.targetTypeLoan'),
            'RESERVATION': t('adminPanel.targetTypeReservation')
        };
        return typeMap[targetType] || targetType;
    };

    /**
     * Formats audit log metadata into human-readable details.
     * Extracts and formats relevant information based on action type.
     * 
     * Logic:
     * - Parses metadata JSON for each action type
     * - Formats specific fields like dates, changes, and entity names
     * - Handles CREATE, UPDATE, DELETE, and other action types
     * - Generates array of formatted detail strings
     * 
     * @param {AuditLog} log - Audit log entry with action and metadata
     * @returns {string[] | null} Array of formatted detail strings or null if no metadata
     */
    const formatLogDetails = (log: AuditLog) => {
        if (!log.meta) return null;

        const meta = log.meta;
        const details: string[] = [];

        // Formatação específica por tipo de ação
        switch (log.action) {
            case 'CREATE_BOOK':
                if (meta.titulo) details.push(`${t('adminPanel.logTitle')}: "${meta.titulo}"`);
                if (meta.tipo) details.push(`${t('adminPanel.logType')}: ${meta.tipo}`);
                break;

            case 'UPDATE_BOOK':
                if (meta.titulo) details.push(`${t('adminPanel.logBook')}: "${meta.titulo}"`);
                if (meta.changes) {
                    Object.keys(meta.changes).forEach(key => {
                        const change = meta.changes[key];
                        if (key === 'codigo') {
                            details.push(`• ${t('adminPanel.logCodeChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        } else if (key === 'titulo') {
                            details.push(`• ${t('adminPanel.logTitleChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        } else if (key === 'ano') {
                            details.push(`• ${t('adminPanel.logYearChanged')} ${change.from} ${t('adminPanel.logTo')} ${change.to}`);
                        } else if (key === 'stock') {
                            details.push(`• ${t('adminPanel.logStockChanged')} ${change.from} ${t('adminPanel.logTo')} ${change.to}`);
                        } else if (key === 'authors' && change.updated) {
                            details.push(`• ${t('adminPanel.logAuthorsUpdated')}`);
                        } else if (key === 'categories' && change.updated) {
                            details.push(`• ${t('adminPanel.logCategoriesUpdated')}`);
                        } else if (change.from !== undefined && change.to !== undefined) {
                            details.push(`• ${key}: "${change.from}" → "${change.to}"`);
                        }
                    });
                }
                break;

            case 'CREATE_LOAN':
                if (meta.user_name) details.push(`${t('adminPanel.logUser')}: ${meta.user_name}`);
                if (meta.book_title) details.push(`${t('adminPanel.logBook')}: "${meta.book_title}"`);
                if (meta.due_date) details.push(`${t('adminPanel.logDueDate')}: ${new Date(meta.due_date).toLocaleDateString('pt-PT')}`);
                break;

            case 'RETURN_LOAN':
                if (meta.book_title) details.push(`${t('adminPanel.logBook')}: "${meta.book_title}"`);
                if (meta.return_date) details.push(`${t('adminPanel.logReturnedOn')}: ${new Date(meta.return_date).toLocaleDateString('pt-PT')}`);
                break;

            case 'CREATE_USER':
                if (meta.name) details.push(`${t('adminPanel.logName')}: ${meta.name}`);
                if (meta.email) details.push(`${t('adminPanel.logEmail')}: ${meta.email}`);
                if (meta.role) details.push(`${t('adminPanel.logRole')}: ${meta.role}`);
                if (meta.student_number) details.push(`${t('adminPanel.logNumber')}: ${meta.student_number}`);
                break;

            case 'UPDATE_USER':
            case 'SUSPEND_USER':
                if (meta.user_name) details.push(`${t('adminPanel.logUser')}: ${meta.user_name}`);
                if (meta.changes) {
                    Object.keys(meta.changes).forEach(key => {
                        const change = meta.changes[key];
                        if (key === 'estado') {
                            details.push(`• ${t('adminPanel.logStateChanged')}: ${change.to}`);
                        } else if (key === 'email' && change.from) {
                            details.push(`• ${t('adminPanel.logEmailChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        } else if (key === 'nome' && change.from) {
                            details.push(`• ${t('adminPanel.logNameChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        } else if (change.to !== undefined) {
                            details.push(`• ${key}: ${change.to}`);
                        }
                    });
                }
                break;

            case 'RESET_PASSWORD_REQUEST':
                if (meta.user_name) details.push(`${t('adminPanel.logUser')}: ${meta.user_name}`);
                if (meta.user_email) details.push(`${t('adminPanel.logEmail')}: ${meta.user_email}`);
                if (meta.requested_by_admin) details.push(t('adminPanel.logRequestedByAdmin'));
                break;
        }

        return details;
    };

    /**
     * Determines user type from student number prefix.
     * Identifies if user is a professor (p) or student (a) based on number prefix.
     * 
     * @param {string | undefined} numeroEstudante - Student/professor number
     * @returns {string | null} Translated user type or null if not applicable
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

    const isAdmin = user?.accountType?.toUpperCase() === 'ADMIN' || user?.role?.toUpperCase() === 'ADMIN';

    const tabs = [
        { id: 'dashboard', label: t('adminPanel.dashboard'), icon: BarChart3 },
        { id: 'users', label: t('adminPanel.users'), icon: Users },
        { id: 'books', label: t('adminPanel.books') || 'Livros', icon: Book },
        { id: 'loans', label: t('adminPanel.loans'), icon: BookOpen },
        { id: 'reservations', label: t('adminPanel.reservations') || 'Reservas', icon: Clock },
        { id: 'logs', label: t('adminPanel.auditLogs') || 'Logs de Auditoria', icon: FileText },
        ...(isAdmin ? [{ id: 'settings', label: 'Configurações', icon: Settings }] : [])
    ];

    return (
        <div className="container mx-auto px-4 py-8">
            <AppBreadcrumb currentView="admin" />

            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text mb-2">
                    {t('adminPanel.title')}
                </h1>
                <p className="text-gray-600 dark:text-dark-text-secondary">
                    {t('adminPanel.subtitle')}
                </p>
            </div>

            {/* Tab Navigation */}
            <div className="mb-8 -mx-4 px-4 md:mx-0 md:px-0">
                <div className="bg-gray-100 dark:bg-dark-bg-tertiary p-1 rounded-lg overflow-x-auto">
                    <nav className="flex space-x-1 min-w-max md:min-w-0">
                        {tabs.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                onClick={() => {
                                    setActiveTab(id);
                                    setCurrentPage(1);
                                    setSearchTerm('');
                                    setFilterType('');
                                }}
                                className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${activeTab === id
                                    ? 'bg-white dark:bg-dark-bg-secondary text-isla-primary shadow-sm'
                                    : 'text-gray-600 dark:text-dark-text-secondary hover:text-gray-900 dark:hover:text-dark-text'
                                    }`}
                            >
                                <Icon size={16} />
                                <span className="hidden sm:inline">{label}</span>
                                <span className="sm:hidden">{label.split(' ')[0]}</span>
                            </button>
                        ))}
                    </nav>
                </div>
            </div>

            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && (
                <div className="space-y-6">
                   {/* Stats Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
                        {/* Card 1: Total Users */}
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center">
                                <Users className="h-6 w-6 md:h-8 md:w-8 text-isla-primary mb-2 sm:mb-0" />
                                <div className="sm:ml-4">
                                    <p className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary">
                                        {t('adminPanel.totalUsers')}
                                    </p>
                                    <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-dark-text">
                                        {stats ? Object.values(stats.users).reduce((a, b) => a + b, 0) : 0}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Card 2: Total Resources */}
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center">
                                <BookOpen className="h-6 w-6 md:h-8 md:w-8 text-isla-primary mb-2 sm:mb-0" />
                                <div className="sm:ml-4">
                                    <p className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary">
                                        {t('adminPanel.totalResources')}
                                    </p>
                                    <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-dark-text">
                                        {stats ? Object.values(stats.resources).reduce((a, b) => a + b, 0) : 0}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Card 3: Active Loans */}
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center">
                                <Calendar className="h-6 w-6 md:h-8 md:w-8 text-green-600 mb-2 sm:mb-0" />
                                <div className="sm:ml-4">
                                    <p className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary">
                                        {t('adminPanel.activeLoans')}
                                    </p>
                                    <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-dark-text">
                                        {stats?.activeLoans || 0}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Card 4: Overdue Loans */}
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center">
                                <AlertTriangle className="h-6 w-6 md:h-8 md:w-8 text-red-600 mb-2 sm:mb-0" />
                                <div className="sm:ml-4">
                                    <p className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary">
                                        {t('adminPanel.overdueLoans')}
                                    </p>
                                    <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-dark-text">
                                        {stats?.overdueLoans || 0}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* User Type Breakdown */}
                    {stats && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">
                                    {t('adminPanel.usersByType')}
                                </h3>
                                <div className="space-y-3">
                                    {Object.entries(stats.users)
                                        .filter(([_, count]) => count > 0)
                                        .map(([type, count]) => (
                                            <div key={type} className="flex justify-between items-center">
                                                <span className="text-sm text-gray-600 dark:text-dark-text-secondary">
                                                    {getAccountTypeLabel(type)}
                                                </span>
                                                <span className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                    {count}
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">
                                    {t('adminPanel.resourcesByType')}
                                </h3>
                                <div className="space-y-3">
                                    {Object.entries(stats.resources)
                                        .filter(([_, count]) => count > 0)
                                        .map(([type, count]) => (
                                            <div key={type} className="flex justify-between items-center">
                                                <span className="text-sm text-gray-600 dark:text-dark-text-secondary">
                                                    {type.toLowerCase() === 'book' ? 'Livros' :
                                                        type.toLowerCase() === 'article' ? 'Artigos' :
                                                            type.toLowerCase() === 'thesis' ? 'Teses' :
                                                                type.toLowerCase() === 'ebook' ? 'E-books' :
                                                                    type}
                                                </span>
                                                <span className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                    {count}
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Book Statistics - Top Requested Books */}
                    {bookStats && bookStats.topRequested && bookStats.topRequested.length > 0 && (
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                <BarChart3 size={20} className="mr-2 text-isla-primary" />
                                Livros Mais Requisitados
                            </h3>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-y border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-dark-bg-tertiary/50">
                                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">Livro</th>
                                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">Autores</th>
                                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">Reservas</th>
                                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">Empréstimos</th>
                                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">Total</th>
                                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">Stock</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-100 dark:divide-dark-border/50">
                                        {bookStats.topRequested.map((book, index) => (
                                            <tr key={book.id} className="hover:bg-gray-50/80 dark:hover:bg-dark-bg-tertiary/30 transition-colors duration-150">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center space-x-3">
                                                        <div className="flex-shrink-0 w-9 h-9 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-lg flex items-center justify-center shadow-sm">
                                                            <span className="text-xs font-bold text-white">#{index + 1}</span>
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="font-semibold text-sm text-gray-900 dark:text-dark-text line-clamp-2 leading-tight">{book.titulo}</div>
                                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted mt-0.5 font-mono">{book.codigo}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-700 dark:text-dark-text-secondary line-clamp-2 leading-relaxed">
                                                        {Array.isArray(book.authors) ? book.authors.join(', ') : book.authors}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                                        {book.reservation_count}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                                        {book.loan_count}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold bg-isla-primary/15 text-isla-primary dark:text-isla-accent border border-isla-primary/30">
                                                        {book.total_requests}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold ${book.stock > 0 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'}`}>
                                                        {book.stock}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* High Demand / Low Stock Warnings */}
                    {bookStats && bookStats.highDemandLowStock && bookStats.highDemandLowStock.length > 0 && (
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-yellow-200 dark:border-yellow-900/50 p-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                <AlertTriangle size={20} className="mr-2 text-yellow-600" />
                                Avisos: Livros com Alta Procura e Baixo Stock
                            </h3>
                            <div className="space-y-3">
                                {bookStats.highDemandLowStock.map((book) => (
                                    <div
                                        key={book.id}
                                        className={`p-4 rounded-lg border ${
                                            book.warning_level === 'high'
                                                ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/30'
                                                : book.warning_level === 'medium'
                                                ? 'bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-900/30'
                                                : 'bg-orange-50 dark:bg-orange-900/10 border-orange-200 dark:border-orange-900/30'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center space-x-2 mb-2">
                                                    <AlertTriangle
                                                        size={16}
                                                        className={
                                                            book.warning_level === 'high'
                                                                ? 'text-red-600 dark:text-red-400'
                                                                : book.warning_level === 'medium'
                                                                ? 'text-yellow-600 dark:text-yellow-400'
                                                                : 'text-orange-600 dark:text-orange-400'
                                                        }
                                                    />
                                                    <h4 className="font-semibold text-gray-900 dark:text-dark-text">{book.titulo}</h4>
                                                </div>
                                                <p className="text-sm text-gray-600 dark:text-dark-text-secondary mb-2">
                                                    {Array.isArray(book.authors) ? book.authors.join(', ') : book.authors}
                                                </p>
                                                <div className="flex flex-wrap gap-2 text-xs">
                                                    <span className="inline-flex items-center px-2 py-1 rounded-full bg-white dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text">
                                                        Código: {book.codigo}
                                                    </span>
                                                    <span className="inline-flex items-center px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400">
                                                        {book.pending_reservations} reservas pendentes
                                                    </span>
                                                    <span className={`inline-flex items-center px-2 py-1 rounded-full ${
                                                        book.stock > 0
                                                            ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400'
                                                            : 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400'
                                                    }`}>
                                                        Stock: {book.stock}
                                                    </span>
                                                    {book.out_of_stock_count > 0 && (
                                                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-400">
                                                            {book.out_of_stock_count} vezes sem stock (90 dias)
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="ml-4">
                                                <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold ${
                                                    book.warning_level === 'high'
                                                        ? 'bg-red-600 text-white'
                                                        : book.warning_level === 'medium'
                                                        ? 'bg-yellow-600 text-white'
                                                        : 'bg-orange-600 text-white'
                                                }`}>
                                                    {book.warning_level === 'high' ? 'CRÍTICO' :
                                                     book.warning_level === 'medium' ? 'MÉDIO' : 'BAIXO'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

        {/* Users Tab */}
        {activeTab === 'users' && (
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
                        {users.map((user) => {
                            const isDropdownOpen = expandedUserIds.has(user.id);
                            const studentType = getUserTypeFromNumero(user.numero_estudante);
                            const roleType = getAccountTypeLabel(user.role);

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
                            const avatarColor = avatarColors[user.id % avatarColors.length];
                            const userImageUrl = getNormalizedImageUrl(user.profile_img);

                            const toggleDropdown = () => {
                                setExpandedUserIds(prev => {
                                    const newSet = new Set(prev);
                                    if (newSet.has(user.id)) newSet.delete(user.id);
                                    else newSet.add(user.id);
                                    return newSet;
                                });
                            };

                            return (
                                <div
                                    key={user.id}
                                    className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-sm border border-gray-200 dark:border-dark-border hover:shadow-lg transition-all duration-200 overflow-hidden"
                                >
                                    {/* Card Content - Horizontal on Mobile, Vertical on Desktop */}
                                    <div className="p-4 flex flex-row md:flex-col items-center md:text-center gap-4 md:gap-0">
                                        
                                        {/* Avatar */}
                                        <div className={`flex-shrink-0 w-12 h-12 md:w-16 md:h-16 ${avatarColor} rounded-full flex items-center justify-center shadow-lg md:mb-3 overflow-hidden relative`}>
                                            {userImageUrl ? (
                                                <img
                                                    src={userImageUrl}
                                                    alt={user.nome}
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
                                                {getInitials(user.nome)}
                                            </span>
                                        </div>

                                        {/* User Info - Flex grow on mobile to push content */}
                                        <div className="flex-1 md:w-full min-w-0">
                                            <h3 className="text-sm font-semibold text-gray-900 dark:text-dark-text mb-1 truncate leading-tight text-left md:text-center">
                                                {user.nome}
                                            </h3>
                                            <p className="text-xs text-gray-600 dark:text-dark-text-secondary mb-1 md:mb-2 truncate text-left md:text-center">
                                                {user.numero_estudante || `#${user.id}`}
                                            </p>

                                            <div className="flex justify-start md:justify-center">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] md:text-xs font-medium md:mb-3 ${user.estado === 'activo'
                                                    ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400'
                                                    : 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400'
                                                }`}>
                                                    {user.estado === 'activo' ? 'Ativo ✓' : 'Suspenso ✗'}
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
                                                    <span className="text-gray-900 dark:text-dark-text font-medium text-right break-all">{user.email}</span>
                                                </div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="text-gray-600 dark:text-dark-text-secondary font-medium min-w-[60px]">Tipo:</span>
                                                    <span className="text-gray-900 dark:text-dark-text font-medium text-right">{displayType}</span>
                                                </div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="text-gray-600 dark:text-dark-text-secondary font-medium min-w-[60px]">Telefone:</span>
                                                    <span className="text-gray-900 dark:text-dark-text font-medium text-right">{user.phonenumber || 'N/A'}</span>
                                                </div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="text-gray-600 dark:text-dark-text-secondary font-medium min-w-[60px]">Registo:</span>
                                                    <span className="text-gray-900 dark:text-dark-text font-medium text-right">{new Date(user.created_at).toLocaleDateString('pt-PT')}</span>
                                                </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="space-y-2 pt-3 border-t border-gray-200 dark:border-dark-border">
                                                <button
                                                    onClick={() => {
                                                        setSelectedUser(user);
                                                        setShowEditUserModal(true);
                                                    }}
                                                    className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 bg-white dark:bg-dark-bg-secondary text-gray-700 dark:text-dark-text border border-gray-300 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg rounded-lg transition-colors text-xs font-medium shadow-sm"
                                                >
                                                    <Edit size={14} />
                                                    <span>Editar Perfil</span>
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        sendPasswordRecovery(user.numero_estudante || user.id, user.email);
                                                    }}
                                                    className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors text-xs font-medium"
                                                >
                                                    <Mail size={14} />
                                                    <span>Reset Password</span>
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        toggleUserStatus(user.numero_estudante || user.id, user.estado);
                                                    }}
                                                    className={`w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-lg transition-colors text-xs font-medium ${
                                                        user.estado === 'activo'
                                                            ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30'
                                                            : 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'
                                                    }`}
                                                >
                                                    <AlertTriangle size={14} />
                                                    <span>{user.estado === 'activo' ? 'Suspender Conta' : 'Ativar Conta'}</span>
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
            )}

            {/* Books Tab */}
            {activeTab === 'books' && (
                <div className="space-y-6">
                    {/* Search and Filters */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
                            <div className="flex-1 max-w-md">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                    <input
                                        type="search"
                                        placeholder={t('adminPanel.searchBooks') || 'Pesquisar livros...'}
                                        value={searchTerm}
                                        onChange={(e) => {
                                            setSearchTerm(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                        className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <select
                                    value={filterType}
                                    onChange={(e) => {
                                        setFilterType(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                                >
                                    <option value="">{t('adminPanel.allTypes') || 'Todos os Tipos'}</option>
                                    <option value="book">{t('resourceType.book') || 'Livro'}</option>
                                    <option value="article">{t('resourceType.article') || 'Artigo'}</option>
                                    <option value="thesis">{t('resourceType.thesis') || 'Tese'}</option>
                                    <option value="ebook">{t('resourceType.ebook') || 'E-book'}</option>
                                </select>

                                <button
                                    onClick={() => fetchBooks(currentPage, debouncedSearchTerm, filterType)}
                                    disabled={isLoading}
                                    className="p-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors flex-shrink-0 flex items-center justify-center" 
                                    aria-label="Refresh"
                                >
                                    <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                                </button>

                                <button
                                    onClick={() => setShowAddBookModal(true)}
                                    className="flex items-center space-x-2 px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors text-sm whitespace-nowrap"
                                >
                                    <Plus size={20} />
                                    <span className="hidden sm:inline">{t('adminPanel.addBook') || 'Adicionar Livro'}</span>
                                    <span className="sm:hidden">{t('adminPanel.actionCreateBook') || 'Adicionar'}</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Books Table */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                                {t('adminPanel.books') || 'Livros'}
                            </h3>
                        </div>

                        <div className="overflow-x-auto -mx-px">
                            <div className="inline-block min-w-full align-middle">
                                <table className="min-w-full text-sm">
                                <thead className="bg-gray-50 dark:bg-dark-bg-tertiary">
                                    <tr>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('type.book') || 'Livro'}
                                        </th>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden xl:table-cell">
                                            Código
                                        </th>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden lg:table-cell">
                                            {t('common.type') || 'Tipo'}
                                        </th>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden md:table-cell">
                                            {t('common.authors') || 'Autores'}
                                        </th>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden lg:table-cell">
                                            {t('common.year') || 'Ano'}
                                        </th>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                            Stock
                                        </th>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden md:table-cell">
                                            {t('common.status') || 'Estado'}
                                        </th>
                                        <th className="px-3 md:px-6 py-2 md:py-3 text-right text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('adminPanel.actions') || 'Ações'}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                                    {books.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="px-6 py-12 text-center text-gray-500 dark:text-dark-text-muted">
                                                {isLoading ? (t('common.loading') || 'A carregar...') : (t('adminPanel.noBooksFound') || 'Nenhum livro encontrado')}
                                            </td>
                                        </tr>
                                    ) : (
                                        books.map((book) => (
                                            <tr key={book.id} className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary">
                                                <td className="px-3 md:px-6 py-2 md:py-4">
                                                    <div className="flex items-center">
                                                        <div className="flex-shrink-0 h-12 w-10 md:h-16 md:w-12">
                                                        {(() => {
                                                            let imageUrl: string | null = null;

                                                            if (book.imagens) {
                                                            try {
                                                                // If imagens is a JSON string
                                                                const parsed = JSON.parse(book.imagens);
                                                                if (Array.isArray(parsed) && parsed.length > 0) {
                                                                imageUrl = parsed[0];
                                                                }
                                                            } catch {
                                                                // If imagens is already an array
                                                                if (Array.isArray(book.imagens) && book.imagens.length > 0) {
                                                                imageUrl = book.imagens[0];
                                                                }
                                                                // If imagens is a string, use comma-split fallback
                                                                else if (typeof book.imagens === 'string') {
                                                                const imageArray = book.imagens.split(',').map((img) => img.trim());
                                                                if (imageArray.length > 0 && imageArray[0]) {
                                                                    imageUrl = imageArray[0];
                                                                }
                                                                }
                                                            }
                                                            }

                                                            return imageUrl ? (
                                                            <img
                                                                src={imageUrl}
                                                                alt={book.titulo}
                                                                className="h-16 w-12 object-cover rounded"
                                                            />
                                                            ) : (
                                                            <div className="h-16 w-12 bg-gray-200 dark:bg-dark-bg-tertiary rounded flex items-center justify-center">
                                                                <Book size={20} className="text-gray-400" />
                                                            </div>
                                                            );
                                                        })()}
                                                        </div>

                                                        <div className="ml-4">
                                                        <div className="text-sm font-medium text-gray-900 dark:text-dark-text line-clamp-2">
                                                            {book.titulo}
                                                        </div>
                                                        {book.subtitulo && (
                                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted line-clamp-1">
                                                            {book.subtitulo}
                                                            </div>
                                                        )}
                                                        {book.isbn && (
                                                            <div className="text-xs text-gray-400 dark:text-dark-text-muted">
                                                            ISBN: {book.isbn}
                                                            </div>
                                                        )}
                                                        </div>
                                                    </div>
                                                    </td>
                                                <td className="px-6 py-4 whitespace-nowrap hidden xl:table-cell">
                                                    <div className="text-sm text-gray-900 dark:text-dark-text">
                                                        {book.codigo || '-'}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-dark-bg-tertiary text-gray-800 dark:text-dark-text">
                                                        {book.tipo === 'book' ? t('resourceType.book') || 'Livro' :
                                                         book.tipo === 'article' ? t('resourceType.article') || 'Artigo' :
                                                         book.tipo === 'thesis' ? t('resourceType.thesis') || 'Tese' :
                                                         book.tipo === 'ebook' ? t('resourceType.ebook') || 'E-book' : book.tipo}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 hidden md:table-cell">
                                                    <div className="text-sm text-gray-900 dark:text-dark-text line-clamp-2">
                                                        {book.autores || '-'}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-dark-text-muted hidden lg:table-cell">
                                                    {book.ano || '-'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                        {book.stock !== undefined ? book.stock : 0}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                        book.stock && book.stock > 0
                                                            ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400'
                                                            : 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400'
                                                    }`}>
                                                        {book.stock && book.stock > 0
                                                            ? `${t('common.available') || 'Disponível'} (${book.stock})`
                                                            : (t('common.unavailable') || 'Indisponível')}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                    <button
                                                        onClick={() => {
                                                            setSelectedBook(book);
                                                            setShowViewBookModal(true);
                                                        }}
                                                        className="inline-flex items-center px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg rounded-md text-xs font-medium transition-colors"
                                                    >
                                                        <Eye size={12} className="mr-1" />
                                                        {t('adminPanel.view') || 'Ver'}
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedBook(book);
                                                            setShowEditBookModal(true);
                                                        }}
                                                        className="inline-flex items-center px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg rounded-md text-xs font-medium transition-colors"
                                                    >
                                                        <Edit size={12} className="mr-1" />
                                                        {t('common.edit') || 'Editar'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                            </div>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-border">
                                <div className="flex items-center justify-between">
                                    <div className="text-sm text-gray-500 dark:text-dark-text-muted">
                                        {t('adminPanel.page')} {currentPage} {t('adminPanel.of')} {totalPages}
                                    </div>
                                    <div className="flex space-x-2">
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                            disabled={currentPage === 1}
                                            className="px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                                        >
                                            {t('adminPanel.previous') || 'Anterior'}
                                        </button>
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            disabled={currentPage === totalPages}
                                            className="px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                                        >
                                            {t('adminPanel.next') || 'Seguinte'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Loans Tab */}
            {activeTab === 'loans' && (
                <div className="space-y-6">
                    {/* Filters and Actions */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                        <div className="flex flex-col md:flex-row justify-between gap-4">
                            
                            {/* Left Side: Status Filter & Refresh */}
                            <div className="flex gap-2 w-full md:w-auto">
                                <select
                                    value={filterType}
                                    onChange={(e) => {
                                        setFilterType(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="flex-1 md:flex-none px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                                >
                                    <option value="">{t('adminPanel.allStatuses')}</option>
                                    <option value="active">{t('adminPanel.activeStatus')}</option>
                                    <option value="overdue">{t('adminPanel.overdueStatus')}</option>
                                    <option value="returned">{t('adminPanel.returned')}</option>
                                </select>

                                <button
                                    onClick={() => fetchLoans(currentPage, filterType)}
                                    disabled={isLoading}
                                    className="p-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors flex-shrink-0 flex items-center justify-center"
                                    aria-label="Refresh"
                                >
                                    <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                                </button>
                            </div>

                            {/* Right Side: Action Buttons */}
                            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                                <button
                                    onClick={() => setShowRenewalRequestModal(true)}
                                    className={`flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-2 text-white rounded-lg transition-all text-sm whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                                        renewalRequestCount > 0
                                            ? 'bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 shadow-lg shadow-red-500/50 dark:shadow-red-600/30 animate-pulse focus:ring-red-500 dark:focus:ring-red-400'
                                            : 'bg-isla-primary hover:bg-isla-primary-dark dark:bg-isla-accent dark:hover:bg-isla-accent-dark focus:ring-isla-primary dark:focus:ring-isla-accent'
                                    }`}
                                >
                                    <Clock size={20} className={renewalRequestCount > 0 ? 'animate-bounce' : ''} />
                                    {renewalRequestCount > 0 && (
                                        <span className="flex items-center justify-center min-w-6 h-6 bg-white text-red-600 rounded-full font-bold text-xs px-1">
                                            {renewalRequestCount}
                                        </span>
                                    )}
                                    <span>{t('adminPanel.renewalRequests') || 'Renovações'}</span>
                                </button>

                                <button
                                    onClick={() => setShowAddLoanModal(true)}
                                    className="flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-2 bg-isla-primary hover:bg-isla-primary-dark dark:bg-isla-primary/90 dark:hover:bg-isla-primary text-white rounded-lg transition-all text-sm whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-isla-primary"
                                >
                                    <Plus size={20} />
                                    <span>{t('adminPanel.createLoan') || 'Criar'}</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* CONDITIONAL RENDERING: Check if there are loans */}
                    {loans.length === 0 ? (
                        // EMPTY STATE (Visible on both Mobile and Desktop)
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-12 text-center">
                            <BookOpen size={48} className="mx-auto text-gray-400 mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-2">
                                {t('adminPanel.noLoansFound') || 'Nenhum empréstimo encontrado'}
                            </h3>
                        </div>
                    ) : (
                        // DATA STATE (Mobile Grid + Desktop Table + Pagination)
                        <>
                            {/* VIEW 1: Mobile Cards (Visible on mobile, hidden on desktop) */}
                            <div className="grid grid-cols-1 gap-4 md:hidden">
                                {loans.map((loan) => (
                                    <div key={loan.id} className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4">
                                        {/* Header: User & Status */}
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <div className="text-sm font-bold text-gray-900 dark:text-dark-text">
                                                    {loan.first_name} {loan.last_name}
                                                </div>
                                                <div className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                    {loan.email}
                                                </div>
                                            </div>
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold border ${getStatusColor(loan.status)}`}>
                                                {loan.status === 'active' ? t('adminPanel.active') :
                                                    loan.status === 'overdue' ? t('adminPanel.overdueStatus') :
                                                        loan.status === 'returned' ? t('adminPanel.returned') : loan.status}
                                            </span>
                                        </div>

                                        {/* Book Info */}
                                        <div className="bg-gray-50 dark:bg-dark-bg-tertiary/50 p-3 rounded-md mb-3">
                                            <div className="flex items-start gap-3">
                                                <BookOpen size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900 dark:text-dark-text leading-snug">
                                                        {loan.title}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-dark-text-muted mt-0.5 line-clamp-1">
                                                        {Array.isArray(loan.authors) ? loan.authors.join(', ') : loan.authors}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Dates Grid */}
                                        <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs mb-4">
                                            <div>
                                                <span className="text-gray-500 dark:text-dark-text-muted block">{t('adminPanel.loanDate')}</span>
                                                <span className="font-medium text-gray-900 dark:text-dark-text">{formatDate(loan.loan_date)}</span>
                                            </div>
                                            <div>
                                                <span className="text-gray-500 dark:text-dark-text-muted block">{t('adminPanel.dueDate')}</span>
                                                <span className={`font-medium ${new Date(loan.due_date) < new Date() && loan.status === 'active' ? 'text-red-600' : 'text-gray-900 dark:text-dark-text'}`}>
                                                    {formatDate(loan.due_date)}
                                                </span>
                                            </div>
                                            {loan.return_date && (
                                                <div className="col-span-2">
                                                    <span className="text-gray-500 dark:text-dark-text-muted block">{t('adminPanel.returnDate')}</span>
                                                    <span className="font-medium text-gray-900 dark:text-dark-text">{formatDate(loan.return_date)}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Action Button */}
                                        {loan.status === 'active' && (
                                            <button
                                                onClick={() => handleReturnLoan(loan.id)}
                                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-colors duration-150 shadow-sm"
                                            >
                                                <CheckCircle size={16} />
                                                {t('adminPanel.return')}
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* VIEW 2: Desktop Table (Hidden on mobile, visible on desktop) */}
                            <div className="hidden md:block bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                                        {t('adminPanel.loans')}
                                    </h3>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-y border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-dark-bg-tertiary/50">
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                                    {t('adminPanel.user')}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                                    {t('adminPanel.resource')}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                                    {t('adminPanel.dates')}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                                    {t('common.status')}
                                                </th>
                                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                                    {t('adminPanel.actions')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-100 dark:divide-dark-border/50">
                                            {loans.map((loan) => (
                                                <tr key={loan.id} className="hover:bg-gray-50/80 dark:hover:bg-dark-bg-tertiary/30 transition-colors duration-150">
                                                    <td className="px-6 py-4">
                                                        <div className="text-sm font-semibold text-gray-900 dark:text-dark-text">
                                                            {loan.first_name} {loan.last_name}
                                                        </div>
                                                        <div className="text-xs text-gray-600 dark:text-dark-text-muted mt-0.5">
                                                            {loan.email}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="text-sm font-semibold text-gray-900 dark:text-dark-text line-clamp-2 leading-tight">
                                                            {loan.title}
                                                        </div>
                                                        <div className="text-xs text-gray-600 dark:text-dark-text-muted mt-1 line-clamp-1">
                                                            {Array.isArray(loan.authors) ? loan.authors.join(', ') : loan.authors}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm">
                                                        <div className="space-y-1">
                                                            <div className="text-gray-700 dark:text-dark-text-secondary">
                                                                <span className="font-medium">{t('adminPanel.loanDate')}</span> {formatDate(loan.loan_date)}
                                                            </div>
                                                            <div className="text-gray-700 dark:text-dark-text-secondary">
                                                                <span className="font-medium">{t('adminPanel.dueDate')}</span> {formatDate(loan.due_date)}
                                                            </div>
                                                            {loan.return_date && (
                                                                <div className="text-gray-700 dark:text-dark-text-secondary">
                                                                    <span className="font-medium">{t('adminPanel.returnDate')}</span> {formatDate(loan.return_date)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${getStatusColor(loan.status)}`}>
                                                            {loan.status === 'active' ? t('adminPanel.active') :
                                                                loan.status === 'overdue' ? t('adminPanel.overdueStatus') :
                                                                    loan.status === 'returned' ? t('adminPanel.returned') : loan.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        {loan.status === 'active' && (
                                                            <button
                                                                onClick={() => handleReturnLoan(loan.id)}
                                                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold transition-colors duration-150 shadow-sm hover:shadow"
                                                            >
                                                                <CheckCircle size={14} />
                                                                {t('adminPanel.return')}
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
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
                        </>
                    )}
                </div>
            )}

            {/* Logs Tab */}
            {activeTab === 'logs' && (
                <div className="space-y-6">
                    {/* Filters */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <select
                                    value={filterAction}
                                    onChange={(e) => {
                                        setFilterAction(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                                >
                                    <option value="">{t('adminPanel.allActions')}</option>
                                    <option value="CREATE_BOOK">{t('adminPanel.actionCreateBook')}</option>
                                    <option value="UPDATE_BOOK">{t('adminPanel.actionUpdateBook')}</option>
                                    <option value="CREATE_LOAN">{t('adminPanel.actionCreateLoan')}</option>
                                    <option value="RETURN_LOAN">{t('adminPanel.actionReturnLoan')}</option>
                                    <option value="CREATE_USER">{t('adminPanel.actionCreateUser')}</option>
                                    <option value="UPDATE_USER">{t('adminPanel.actionUpdateUser')}</option>
                                    <option value="SUSPEND_USER">{t('adminPanel.actionSuspendUser')}</option>
                                    <option value="RESET_PASSWORD_REQUEST">{t('adminPanel.actionResetPassword')}</option>
                                </select>

                                <select
                                    value={filterType}
                                    onChange={(e) => {
                                        setFilterType(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                                >
                                    <option value="">{t('adminPanel.allTypes')}</option>
                                    <option value="USER">{t('adminPanel.targetTypeUser')}</option>
                                    <option value="BOOK">{t('adminPanel.targetTypeBook')}</option>
                                    <option value="LOAN">{t('adminPanel.targetTypeLoan')}</option>
                                    <option value="RESERVATION">{t('adminPanel.targetTypeReservation')}</option>
                                </select>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    onClick={() => fetchAuditLogs(currentPage, filterAction, filterType)}
                                    disabled={isLoading}
                                    className="p-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors flex items-center justify-center shadow-sm w-full md:w-auto"
                                    aria-label="Refresh"
                                >
                                    <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* VIEW 1: Mobile Cards (Visible on mobile, hidden on desktop) */}
                    <div className="grid grid-cols-1 gap-4 md:hidden">
                        {auditLogs.length === 0 ? (
                            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-8 text-center">
                                <div className="text-gray-500 dark:text-dark-text-muted font-medium">
                                    {isLoading ? (t('common.loading') || 'A carregar...') : t('adminPanel.logNoLogs')}
                                </div>
                            </div>
                        ) : (
                            auditLogs.map((log) => (
                                <div key={log.id} className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 space-y-3">
                                    {/* Header: Time & Action */}
                                    <div className="flex justify-between items-start gap-2">
                                        <span className="text-xs font-mono text-gray-500 dark:text-dark-text-muted bg-gray-100 dark:bg-dark-bg-tertiary px-2 py-1 rounded">
                                            {formatDateTime(log.created_at)}
                                        </span>
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wide ${
                                            log.action.includes('CREATE') ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800' :
                                            log.action.includes('UPDATE') || log.action.includes('SUSPEND') ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800' :
                                            log.action.includes('DELETE') ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800' :
                                            log.action.includes('LOGIN') ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800' :
                                            log.action.includes('RETURN') ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800' :
                                            log.action.includes('RESET') ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800' :
                                            'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                        }`}>
                                            {getActionLabel(log.action)}
                                        </span>
                                    </div>

                                    {/* User Info */}
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-dark-bg-tertiary flex items-center justify-center text-xs font-bold text-gray-600 dark:text-dark-text">
                                            {(log.user_name || 'S').charAt(0)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-gray-900 dark:text-dark-text truncate">
                                                {log.user_name || 'Sistema'}
                                            </p>
                                            {log.user_email && (
                                                <p className="text-xs text-gray-500 dark:text-dark-text-muted truncate">
                                                    {log.user_email}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Target Info */}
                                    <div className="text-xs text-gray-600 dark:text-dark-text-secondary border-t border-gray-100 dark:border-dark-border pt-2 flex gap-4">
                                        <div>
                                            <span className="font-semibold text-gray-500 dark:text-dark-text-muted">Alvo: </span>
                                            {getTargetTypeLabel(log.target_type)}
                                        </div>
                                        <div>
                                            <span className="font-semibold text-gray-500 dark:text-dark-text-muted">ID: </span>
                                            <span className="font-mono">{log.target_id ? `#${log.target_id}` : '-'}</span>
                                        </div>
                                    </div>

                                    {/* Log Details */}
                                    {(() => {
                                        const formattedDetails = formatLogDetails(log);
                                        if (formattedDetails && formattedDetails.length > 0) {
                                            return (
                                                <div className="bg-gray-50 dark:bg-dark-bg-tertiary/30 rounded p-2 text-xs space-y-1">
                                                    {formattedDetails.map((detail, idx) => (
                                                        <div key={idx} className="text-gray-700 dark:text-dark-text-secondary leading-relaxed">
                                                            • {detail}
                                                        </div>
                                                    ))}
                                                </div>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>
                            ))
                        )}
                    </div>

                    {/* VIEW 2: Desktop Table (Hidden on mobile, visible on desktop) */}
                    <div className="hidden md:block bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                                {t('adminPanel.auditLogs')}
                            </h3>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-y border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-dark-bg-tertiary/50">
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('adminPanel.logDateTime')}
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('adminPanel.logUser')}
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('adminPanel.logAction')}
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('adminPanel.logType')}
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('adminPanel.logTargetId')}
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">
                                            {t('adminPanel.logDetails')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-100 dark:divide-dark-border/50">
                                    {auditLogs.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-16 text-center">
                                                <div className="text-gray-500 dark:text-dark-text-muted font-medium">
                                                    {isLoading ? (t('common.loading') || 'A carregar...') : t('adminPanel.logNoLogs')}
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        auditLogs.map((log) => (
                                            <tr key={log.id} className="hover:bg-gray-50/80 dark:hover:bg-dark-bg-tertiary/30 transition-colors duration-150">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-900 dark:text-dark-text font-mono">
                                                        {formatDateTime(log.created_at)}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm font-semibold text-gray-900 dark:text-dark-text">
                                                        {log.user_name || 'Sistema'}
                                                    </div>
                                                    {log.user_email && (
                                                        <div className="text-xs text-gray-600 dark:text-dark-text-muted mt-0.5">
                                                            {log.user_email}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                                                        log.action.includes('CREATE') ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800' :
                                                        log.action.includes('UPDATE') || log.action.includes('SUSPEND') ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800' :
                                                        log.action.includes('DELETE') ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800' :
                                                        log.action.includes('LOGIN') ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800' :
                                                        log.action.includes('RETURN') ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800' :
                                                        log.action.includes('RESET') ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800' :
                                                        'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                                    }`}>
                                                        {getActionLabel(log.action)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                        {getTargetTypeLabel(log.target_type)}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm font-mono text-gray-700 dark:text-dark-text-secondary">
                                                        {log.target_id ? `#${log.target_id}` : '-'}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    {(() => {
                                                        const formattedDetails = formatLogDetails(log);
                                                        if (!formattedDetails || formattedDetails.length === 0) {
                                                            return <span className="text-sm text-gray-500 dark:text-dark-text-muted">-</span>;
                                                        }

                                                        return (
                                                            <div className="space-y-1.5 max-w-md">
                                                                {formattedDetails.map((detail, idx) => (
                                                                    <div key={idx} className="text-xs text-gray-700 dark:text-dark-text-secondary leading-relaxed bg-gray-50/50 dark:bg-dark-bg-tertiary/30 px-2.5 py-1.5 rounded">
                                                                        {detail}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        );
                                                    })()}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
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
            )}

            {/* Reservations Tab */}
            {activeTab === 'reservations' && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                                {t('admin.manageReservationQueues') || 'Gerir Filas de Reserva'}
                            </h2>
                            <p className="text-gray-600 dark:text-dark-text-secondary mt-1">
                                {t('adminPanel.manageReservations') || 'Visualize and reorder book reservation queues'}
                            </p>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-isla-primary"></div>
                        </div>
                    ) : booksWithReservations.length === 0 ? (
                        <div className="text-center py-12 bg-white dark:bg-dark-bg-secondary rounded-lg border border-gray-200 dark:border-dark-border">
                            <Clock size={48} className="mx-auto text-gray-400 dark:text-gray-600 mb-4" />
                            <p className="text-gray-600 dark:text-dark-text-secondary">
                                {t('admin.noReservationsInQueue') || 'Nenhuma fila de reservas disponível'}
                            </p>
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-dark-bg-tertiary border-b border-gray-200 dark:border-dark-border">
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase">
                                            {t('adminPanel.bookTitle')}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase">
                                            {t('adminPanel.code')}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase">
                                            {t('admin.reservationQueue')} ({t('adminPanel.count')})
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase">
                                            {t('adminPanel.action')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {booksWithReservations.map((book) => (
                                        <tr key={book.id} className="border-b border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors">
                                            <td className="px-6 py-4 text-sm text-gray-900 dark:text-dark-text font-medium">
                                                {book.titulo}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-dark-text-secondary">
                                                {book.codigo}
                                            </td>
                                            <td className="px-6 py-4 text-sm">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                                                    {book.pending_reservations || 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => {
                                                        setSelectedBookForQueue({ id: book.id, title: book.titulo });
                                                        setIsReservationQueueOpen(true);
                                                    }}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-isla-primary border border-isla-primary rounded-lg hover:bg-isla-primary hover:text-white transition-colors"
                                                >
                                                    <Eye size={14} />
                                                    {t('admin.viewQueue') || 'Ver Fila'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Pagination */}
                            <div className="flex items-center justify-between px-6 py-4 bg-gray-50 dark:bg-dark-bg-tertiary border-t border-gray-200 dark:border-dark-border">
                                <div>
                                    <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                                        {t('adminPanel.page')} <span className="font-medium">{currentPage}</span> {t('adminPanel.of')} <span className="font-medium">{totalPages}</span>
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                        disabled={currentPage === 1}
                                        className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-dark-text border border-gray-300 dark:border-dark-border rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {t('adminPanel.previous')}
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-dark-text border border-gray-300 dark:border-dark-border rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {t('adminPanel.next')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Global Settings Tab */}
            {activeTab === 'settings' && (
                <div className="space-y-6">
                    <GlobalSettingsTab announce={announce} />
                </div>
            )}

            {showLoading && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg p-6 flex items-center space-x-3">
                        <div className="w-6 h-6 border-2 border-isla-primary border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-gray-900 dark:text-dark-text">{t('common.loading')}</span>
                    </div>
                </div>
            )}

            {/* Add Book Modal */}
            <AddBookModal
                isOpen={showAddBookModal}
                onClose={() => setShowAddBookModal(false)}
                onSuccess={() => {
                    setShowAddBookModal(false);
                    // Refresh books list
                    if (activeTab === 'books') {
                        fetchBooks(currentPage, debouncedSearchTerm, filterType);
                    }
                }}
                announce={announce}
            />

            {/* View Book Modal */}
            <ViewBookModal
                isOpen={showViewBookModal}
                onClose={() => {
                    setShowViewBookModal(false);
                    setSelectedBook(null);
                }}
                book={selectedBook}
                onOpenEditBookModal={handleOpenEditBookModal}
                onOpenCreateLoanModal={handleOpenCreateLoanModal}
                onRemoveBook={handleRemoveBook}
            />

            {/* Edit Book Modal */}
            <EditBookModal
                isOpen={showEditBookModal}
                onClose={() => {
                    setShowEditBookModal(false);
                    setSelectedBook(null);
                }}
                onSuccess={() => {
                    setShowEditBookModal(false);
                    setSelectedBook(null);
                    // Refresh books list
                    if (activeTab === 'books') {
                        fetchBooks(currentPage, debouncedSearchTerm, filterType);
                    }
                }}
                announce={announce}
                book={selectedBook}
            />

            {/* Add User Modal */}
            <AddUserModal
                isOpen={showAddUserModal}
                onClose={() => setShowAddUserModal(false)}
                onSuccess={() => {
                    setShowAddUserModal(false);
                    // Refresh users list
                    if (activeTab === 'users') {
                        fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
                    }
                }}
                announce={announce}
            />

            {/* Edit User Modal */}
            <EditUserModal
                isOpen={showEditUserModal}
                onClose={() => {
                    setShowEditUserModal(false);
                    setSelectedUser(null);
                }}
                onSuccess={() => {
                    setShowEditUserModal(false);
                    setSelectedUser(null);
                    // Refresh users list
                    if (activeTab === 'users') {
                        fetchUsers(currentPage, debouncedSearchTerm, filterType, filterStatus);
                    }
                }}
                announce={announce}
                user={selectedUser}
            />

            {/* Add Loan Modal */}
            <AddLoanModal
                isOpen={showAddLoanModal}
                onClose={() => {
                    setShowAddLoanModal(false);
                    setSelectedBook(null);
                }}
                onSuccess={() => {
                    setShowAddLoanModal(false);
                    setSelectedBook(null);
                    // Refresh loans list
                    if (activeTab === 'loans') {
                        fetchLoans(currentPage, filterType);
                    }
                }}
                announce={announce}
                preSelectedBook={selectedBook}
            />

            {/* Reservation Queue Modal */}
            <ReservationQueueModal
                isOpen={isReservationQueueOpen}
                onClose={() => {
                    setIsReservationQueueOpen(false);
                    setSelectedBookForQueue(null);
                }}
                bookId={selectedBookForQueue?.id || null}
                bookTitle={selectedBookForQueue?.title}
            />

            {/* Renewal Request Modal */}
            <RenewalRequestModal
                isOpen={showRenewalRequestModal}
                onClose={() => {
                    setShowRenewalRequestModal(false);
                    fetchRenewalRequestCount();
                }}
                announce={announce}
            />
        </div>
    );
};