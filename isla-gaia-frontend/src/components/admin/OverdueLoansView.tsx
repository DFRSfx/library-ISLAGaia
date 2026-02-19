import React, { useState, useEffect } from 'react';
import { 
    AlertTriangle, 
    Phone, 
    Mail, 
    User, 
    BookOpen, 
    Download, 
    Check
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../hooks/useToast';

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
    const toast = useToast();
    const [users, setUsers] = useState<OverdueUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [sortBy, setSortBy] = useState<'name' | 'days_overdue' | 'total_overdue'>('days_overdue');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [summary, setSummary] = useState({ total_users_with_overdue: 0, total_overdue_loans: 0 });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => ({
        'Content-Type': 'application/json'
    });

    useEffect(() => {
        fetchOverdueUsers();
    }, [page, sortBy]);

    const fetchOverdueUsers = async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/secretary/overdue-users?page=${page}&limit=20&sort=${sortBy}`,
                { headers: getAuthHeaders(), credentials: 'include' }
            );

            if (response.ok) {
                const data = await response.json();
                setUsers(data.data || []);
                setTotalPages(data.pagination?.totalPages || 1);
                setSummary(data.summary || { total_users_with_overdue: 0, total_overdue_loans: 0 });
            } else {
                toast.error(t('secretary.errorLoadingOverdue') || 'Erro ao carregar dados');
            }
        } catch (error) {
            console.error('Error fetching overdue users:', error);
            toast.error(t('secretary.errorLoadingOverdue') || 'Erro ao carregar dados');
        } finally {
            setLoading(false);
        }
    };

    const exportList = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/secretary/overdue-users/export/list`, {
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `atrasos-${new Date().toISOString().split('T')[0]}.json`;
                a.click();
                toast.success(t('secretary.exportSuccess') || 'Lista exportada');
            }
        } catch (error) {
            console.error('Error exporting list:', error);
            toast.error(t('secretary.exportError') || 'Erro ao exportar');
        }
    };

    const getDaysOverdueColor = (days: number) => {
        if (days <= 7) return 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
        if (days <= 14) return 'text-orange-600 bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800';
        return 'text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
    };

    const getRoleLabel = (role: string) => {
        const roles: { [key: string]: string } = {
            'STUDENT': t('adminPanel.student'),
            'PROFESSOR': t('adminPanel.professor'),
            'LIBRARIAN': t('adminPanel.librarian'),
            'ADMIN': t('adminPanel.admin')
        };
        return roles[role] || role;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-24">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-isla-primary"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Summary Stats Cards - Design Shopify Clean */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-dark-bg-secondary p-5 rounded-lg border border-gray-200 dark:border-dark-border shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-dark-text-muted">
                            {t('overdue.usersWithOverdue')}
                        </p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-dark-text mt-1">
                            {summary.total_users_with_overdue}
                        </p>
                    </div>
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-full">
                        <User className="text-red-600 dark:text-red-400" size={20} />
                    </div>
                </div>

                <div className="bg-white dark:bg-dark-bg-secondary p-5 rounded-lg border border-gray-200 dark:border-dark-border shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-dark-text-muted">
                            {t('overdue.totalBooksOverdue')}
                        </p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-dark-text mt-1">
                            {summary.total_overdue_loans}
                        </p>
                    </div>
                    <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-full">
                        <BookOpen className="text-orange-600 dark:text-orange-400" size={20} />
                    </div>
                </div>
            </div>

            {/* Main Content Card */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                {/* Toolbar */}
                <div className="p-4 border-b border-gray-200 dark:border-dark-border flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-700 dark:text-dark-text">{t('overdue.sortBy')}</span>
                        <div className="flex bg-gray-100 dark:bg-dark-bg-tertiary rounded-lg p-1">
                            {[
                                { value: 'days_overdue', label: t('overdue.sortMaxDelay') },
                                { value: 'total_overdue', label: t('overdue.sortQuantity') },
                                { value: 'name', label: t('overdue.sortName') }
                            ].map(option => (
                                <button
                                    key={option.value}
                                    onClick={() => setSortBy(option.value as any)}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                                        sortBy === option.value
                                            ? 'bg-white dark:bg-dark-bg text-gray-900 dark:text-white shadow-sm'
                                            : 'text-gray-500 dark:text-dark-text-muted hover:text-gray-900 dark:hover:text-white'
                                    }`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        onClick={exportList}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-dark-text bg-white dark:bg-dark-bg-secondary border border-gray-300 dark:border-dark-border rounded-lg hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                    >
                        <Download size={16} />
                        <span>{t('overdue.exportJSON')}</span>
                    </button>
                </div>

                {/* Table */}
                {users.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Check size={32} className="text-green-600 dark:text-green-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-dark-text">{t('overdue.allUpToDate')}</h3>
                        <p className="text-gray-500 dark:text-dark-text-muted mt-1">
                            {t('overdue.noOverdueLoans')}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-dark-bg-tertiary">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">{t('overdue.tableUser')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">{t('overdue.tableContacts')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">{t('overdue.tableBooksOverdue')}</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">{t('overdue.tableMaxDelay')}</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">{t('overdue.tableQty')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                                {users.map((user) => (
                                    <tr key={user.user_id} className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 dark:bg-dark-bg-tertiary flex items-center justify-center text-gray-500 dark:text-gray-400 font-bold text-sm">
                                                    {user.user_name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="ml-4">
                                                    <div className="text-sm font-medium text-gray-900 dark:text-dark-text">{user.user_name}</div>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-dark-bg text-gray-600 dark:text-dark-text-muted border border-gray-200 dark:border-dark-border">
                                                            {getRoleLabel(user.role)}
                                                        </span>
                                                        {user.numero_interno && (
                                                            <span className="text-xs text-gray-500 dark:text-dark-text-muted font-mono">
                                                                #{user.numero_interno}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center text-sm text-gray-600 dark:text-dark-text-secondary">
                                                    <Mail size={14} className="mr-2 text-gray-400" />
                                                    {user.user_email}
                                                </div>
                                                {user.phonenumber && (
                                                    <div className="flex items-center text-sm text-gray-600 dark:text-dark-text-secondary">
                                                        <Phone size={14} className="mr-2 text-gray-400" />
                                                        {user.phonenumber}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="space-y-2">
                                                {user.overdue_loans.map((loan) => (
                                                    <div key={loan.loan_id} className="flex items-start gap-2 text-sm">
                                                        <AlertTriangle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
                                                        <div>
                                                            <p className="text-gray-900 dark:text-dark-text font-medium leading-tight">
                                                                {loan.book_title}
                                                            </p>
                                                            <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-0.5">
                                                                {t('overdue.returnDate')}: {new Date(loan.due_date).toLocaleDateString('pt-PT')}
                                                                <span className="mx-1">•</span>
                                                                <span className="text-red-600 dark:text-red-400 font-medium">
                                                                    +{loan.days_overdue} {t('overdue.days')}
                                                                </span>
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${getDaysOverdueColor(user.max_days_overdue)}`}>
                                                {user.max_days_overdue} {t('overdue.days')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="text-sm font-bold text-gray-900 dark:text-dark-text bg-gray-100 dark:bg-dark-bg-tertiary px-3 py-1 rounded-full">
                                                {user.total_overdue_loans}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-border flex items-center justify-between">
                        <p className="text-sm text-gray-500 dark:text-dark-text-muted">
                            {t('adminPanel.page')} {page} {t('adminPanel.of')} {totalPages}
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 dark:bg-dark-bg-tertiary dark:border-dark-border dark:text-white"
                            >
                                {t('adminPanel.previous')}
                            </button>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 dark:bg-dark-bg-tertiary dark:border-dark-border dark:text-white"
                            >
                                {t('adminPanel.next')}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};