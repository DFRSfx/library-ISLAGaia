import React, { useState, useEffect } from 'react';
import { AlertTriangle, Phone, Mail, User, Calendar, BookOpen, Download } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';

interface OverdueLoan {
    loan_id: number;
    book_title: string;
    isbn: string;
    due_date: string;
    days_overdue: number;
    loan_date: string;
}

interface OverdueUser {
    user_id: number;
    user_name: string;
    user_email: string;
    numero_interno: string;
    role: string;
    phonenumber?: string;
    total_overdue_loans: number;
    max_days_overdue: number;
    min_days_overdue: number;
    overdue_loans: OverdueLoan[];
}

export const OverdueLoansView: React.FC = () => {
    const { t } = useLanguage();
    const [users, setUsers] = useState<OverdueUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [sortBy, setSortBy] = useState<'name' | 'days_overdue' | 'total_overdue'>('days_overdue');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [summary, setSummary] = useState({ total_users_with_overdue: 0, total_overdue_loans: 0 });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Constructs authentication headers for API requests.
     * Retrieves the auth token from localStorage and formats it as a Bearer token.
     *
     * @returns {Object} Headers object with Authorization and Content-Type
     * @returns {string} return.Authorization - Bearer token for authentication
     * @returns {string} return.Content-Type - Set to 'application/json'
     */
    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        fetchOverdueUsers();
    }, [page, sortBy]);

    /**
     * Fetches users with overdue loans from the API.
     * Retrieves paginated data with sorting and summary statistics.
     * Displays error toast on failure.
     *
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Updates users state with fetched data
     * - Updates totalPages state from pagination info
     * - Updates summary state with total counts
     * - Sets loading state to false
     * - Displays error toast on failure
     * - Makes authenticated GET request to /secretary/overdue-users
     *
     * @remarks
     * Query parameters:
     * - page: Current page number
     * - limit: Fixed at 20 items per page
     * - sort: Sort criterion (name, days_overdue, total_overdue)
     */
    const fetchOverdueUsers = async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/secretary/overdue-users?page=${page}&limit=20&sort=${sortBy}`,
                { headers: getAuthHeaders() }
            );

            if (response.ok) {
                const data = await response.json();
                setUsers(data.data || []);
                setTotalPages(data.pagination?.totalPages || 1);
                setSummary(data.summary || { total_users_with_overdue: 0, total_overdue_loans: 0 });
            } else {
                toast.error(t('secretary.errorLoadingOverdue') || 'Erro ao carregar empréstimos em atraso');
            }
        } catch (error) {
            console.error('Error fetching overdue users:', error);
            toast.error(t('secretary.errorLoadingOverdue') || 'Erro ao carregar empréstimos em atraso');
        } finally {
            setLoading(false);
        }
    };

    /**
     * Exports the overdue loans list as a JSON file.
     * Downloads a JSON file with all overdue loans data.
     * Displays success/error toast notifications.
     *
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Makes authenticated GET request to /secretary/overdue-users/export/list
     * - Creates and downloads a JSON file
     * - Displays success/error toast notifications
     * - Creates temporary anchor element in DOM
     * - Triggers file download in browser
     *
     * @remarks
     * File naming format: emprestimos-atrasados-{ISO_date}.json
     */
    const exportList = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/secretary/overdue-users/export/list`, {
                headers: getAuthHeaders()
            });

            if (response.ok) {
                const data = await response.json();
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `emprestimos-atrasados-${new Date().toISOString().split('T')[0]}.json`;
                a.click();
                toast.success(t('secretary.exportSuccess') || 'Lista exportada com sucesso');
            }
        } catch (error) {
            console.error('Error exporting list:', error);
            toast.error(t('secretary.exportError') || 'Erro ao exportar lista');
        }
    };

    /**
     * Returns appropriate color classes based on the number of overdue days.
     * Uses a graduated color scale to indicate severity.
     *
     * @param {number} days - Number of days the loan is overdue
     * @returns {string} Tailwind CSS color classes for text
     *
     * @remarks
     * Color scale:
     * - 1-7 days: Yellow (warning)
     * - 8-14 days: Orange (urgent)
     * - 15+ days: Red (critical)
     */
    const getDaysOverdueColor = (days: number) => {
        if (days <= 7) return 'text-yellow-600 dark:text-yellow-400';
        if (days <= 14) return 'text-orange-600 dark:text-orange-400';
        return 'text-red-600 dark:text-red-400';
    };

    /**
     * Translates user role codes to localized display labels.
     * Uses translation function to support multiple languages.
     *
     * @param {string} role - User role code (STUDENT, PROFESSOR, LIBRARIAN, ADMIN)
     * @returns {string} Translated role label or original role if no translation exists
     */
    const getRoleLabel = (role: string) => {
        const roles: { [key: string]: string } = {
            'STUDENT': t('accountType.student') || 'Estudante',
            'PROFESSOR': t('accountType.professor') || 'Professor',
            'LIBRARIAN': t('accountType.librarian') || 'Bibliotecário',
            'ADMIN': t('accountType.admin') || 'Administrador'
        };
        return roles[role] || role;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="w-8 h-8 border-4 border-isla-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <p className="text-gray-600 dark:text-dark-text-secondary">
                    {t('secretary.overdueLoansDescription') || 'Utilizadores que não devolveram livros no prazo'}
                </p>
                <button
                    onClick={exportList}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                    <Download size={18} className="mr-2" />
                    {t('secretary.exportList') || 'Exportar Lista'}
                </button>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <div className="flex items-center">
                        <AlertTriangle className="text-red-600 dark:text-red-400 mr-3" size={24} />
                        <div>
                            <div className="text-2xl font-bold text-red-900 dark:text-red-400">
                                {summary.total_users_with_overdue}
                            </div>
                            <div className="text-sm text-red-700 dark:text-red-400">
                                {t('secretary.usersWithOverdue') || 'Utilizadores com atrasos'}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
                    <div className="flex items-center">
                        <BookOpen className="text-orange-600 dark:text-orange-400 mr-3" size={24} />
                        <div>
                            <div className="text-2xl font-bold text-orange-900 dark:text-orange-400">
                                {summary.total_overdue_loans}
                            </div>
                            <div className="text-sm text-orange-700 dark:text-orange-400">
                                {t('secretary.totalOverdueLoans') || 'Total de empréstimos atrasados'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sort Options */}
            <div className="flex gap-2">
                <span className="text-sm text-gray-600 dark:text-dark-text-secondary self-center mr-2">
                    {t('secretary.sortBy') || 'Ordenar por'}:
                </span>
                {[
                    { value: 'days_overdue', label: t('secretary.sortDaysOverdue') || 'Dias de Atraso' },
                    { value: 'total_overdue', label: t('secretary.sortTotalLoans') || 'Nº de Empréstimos' },
                    { value: 'name', label: t('secretary.sortName') || 'Nome' }
                ].map(option => (
                    <button
                        key={option.value}
                        onClick={() => setSortBy(option.value as any)}
                        className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                            sortBy === option.value
                                ? 'bg-isla-primary text-white'
                                : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg'
                        }`}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            {/* Users List - Table Format */}
            {users.length === 0 ? (
                <div className="text-center py-12 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <AlertTriangle size={40} className="mx-auto text-green-600 dark:text-green-400 mb-3" />
                    <p className="text-sm text-green-800 dark:text-green-400 font-medium">
                        {t('secretary.noOverdueLoans') || 'Não há empréstimos em atraso!'}
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                        {t('secretary.allLoansUpToDate') || 'Todos os utilizadores estão em dia'}
                    </p>
                </div>
            ) : (
                <div className="border border-gray-200 dark:border-dark-border rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-dark-bg-tertiary border-b border-gray-200 dark:border-dark-border">
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('secretary.user') || 'Utilizador'}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('secretary.contact') || 'Contacto'}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('secretary.overdueBooks') || 'Livros em Atraso'}
                                    </th>
                                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('secretary.maxDelay') || 'Atraso Máx.'}
                                    </th>
                                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('secretary.totalLoans') || 'Total'}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-dark-border bg-white dark:bg-dark-bg-secondary">
                                {users.map(user => (
                                    <tr
                                        key={user.user_id}
                                        className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                                    >
                                        {/* User Info */}
                                        <td className="px-3 py-3">
                                            <div className="flex items-start gap-2 min-w-[180px]">
                                                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 dark:bg-dark-bg-tertiary rounded-full flex items-center justify-center">
                                                    <User className="text-gray-600 dark:text-dark-text-secondary" size={14} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                        {user.user_name}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-xs px-1.5 py-0.5 bg-gray-100 dark:bg-dark-bg-tertiary rounded text-gray-600 dark:text-dark-text-secondary">
                                                            {getRoleLabel(user.role)}
                                                        </span>
                                                        {user.numero_interno && (
                                                            <span className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                                {user.numero_interno}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Contact Info */}
                                        <td className="px-3 py-3">
                                            <div className="min-w-[160px]">
                                                <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-dark-text-secondary">
                                                    <Mail size={12} />
                                                    <span className="truncate">{user.user_email}</span>
                                                </div>
                                                {user.phonenumber && (
                                                    <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-dark-text-secondary mt-1">
                                                        <Phone size={12} />
                                                        <span>{user.phonenumber}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </td>

                                        {/* Overdue Books */}
                                        <td className="px-3 py-3">
                                            <div className="min-w-[250px] space-y-1.5">
                                                {user.overdue_loans.map(loan => (
                                                    <div
                                                        key={loan.loan_id}
                                                        className="flex items-start justify-between gap-2 p-2 bg-gray-50 dark:bg-dark-bg-tertiary rounded text-xs"
                                                    >
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-medium text-gray-900 dark:text-dark-text line-clamp-1">
                                                                {loan.book_title}
                                                            </p>
                                                            <div className="flex items-center gap-3 mt-1 text-gray-600 dark:text-dark-text-secondary">
                                                                <span className="flex items-center gap-1">
                                                                    <Calendar size={10} />
                                                                    {new Date(loan.due_date).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })}
                                                                </span>
                                                                {loan.isbn && (
                                                                    <span className="text-gray-500 dark:text-dark-text-muted truncate">
                                                                        {loan.isbn}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className={`flex-shrink-0 font-bold ${getDaysOverdueColor(loan.days_overdue)}`}>
                                                            +{loan.days_overdue}d
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </td>

                                        {/* Max Days Overdue */}
                                        <td className="px-3 py-3 text-center">
                                            <div className={`text-lg font-bold ${getDaysOverdueColor(user.max_days_overdue)}`}>
                                                {user.max_days_overdue}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                {t('secretary.days') || 'dias'}
                                            </div>
                                        </td>

                                        {/* Total Loans */}
                                        <td className="px-3 py-3 text-center">
                                            <div className="text-lg font-bold text-gray-900 dark:text-dark-text">
                                                {user.total_overdue_loans}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                {user.total_overdue_loans === 1
                                                    ? t('secretary.loan') || 'livro'
                                                    : t('secretary.loans') || 'livros'}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex justify-center gap-2">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 bg-white dark:bg-dark-bg-secondary border border-gray-300 dark:border-dark-border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                    >
                        {t('common.previous') || 'Anterior'}
                    </button>
                    <span className="px-4 py-2 text-gray-700 dark:text-dark-text">
                        {t('common.page') || 'Página'} {page} {t('common.of') || 'de'} {totalPages}
                    </span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-4 py-2 bg-white dark:bg-dark-bg-secondary border border-gray-300 dark:border-dark-border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                    >
                        {t('common.next') || 'Seguinte'}
                    </button>
                </div>
            )}
        </div>
    );
};
