import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    BarChart3,
    Users,
    BookOpen,
    Calendar,
    TrendingUp,
    AlertTriangle
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Breadcrumbs } from '../../components/admin/Breadcrumbs';

interface AdminOutletContext {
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

export default function DashboardPage() {
    const { announce } = useOutletContext<AdminOutletContext>();
    const { t } = useLanguage();
    const [, setIsLoading] = useState(false);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [bookStats, setBookStats] = useState<BookStatistics | null>(null);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Generates authentication headers for API requests.
     */
    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    /**
     * Fetches dashboard statistics from the API.
     * Retrieves user counts, resource counts, loan statistics, and recent activity.
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchDashboardStats = async () => {
        try {
            setIsLoading(true);

            const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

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
        }
    };

    /**
     * Fetches book statistics including top requested books and high demand/low stock alerts.
     * Retrieves analytics data for dashboard display.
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
     * Helper function to translate account types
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

    // Fetch dashboard data on component mount
    useEffect(() => {
        fetchDashboardStats();
        fetchBookStatistics();
    }, []);

    return (
        <div className="space-y-6">
            {/* Breadcrumbs */}
            <Breadcrumbs items={[]} />

            {/* Page Header */}
            <div className="border-b border-gray-200 dark:border-dark-border pb-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-isla-primary/10 rounded-lg">
                        <BarChart3 className="w-6 h-6 text-isla-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text">
                            Dashboard
                        </h1>
                        <p className="text-gray-700 dark:text-dark-text-secondary mt-1 font-medium">
                            {t('adminPanel.dashboardOverview') || 'Visão geral do sistema e estatísticas'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Dashboard Content */}
            <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
                    {/* Card 1: Total Users */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-xl">
                                <Users className="h-6 w-6 text-isla-primary dark:text-isla-accent" />
                            </div>
                            <div className="flex-1">
                                <p className="text-xs md:text-sm font-semibold text-gray-700 dark:text-dark-text-secondary mb-1">
                                    {t('adminPanel.totalUsers')}
                                </p>
                                <p className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-dark-text">
                                    {stats ? Object.values(stats.users).reduce((a, b) => a + b, 0) : 0}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Card 2: Total Resources */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-blue-500/10 dark:bg-blue-500/20 rounded-xl">
                                <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div className="flex-1">
                                <p className="text-xs md:text-sm font-semibold text-gray-700 dark:text-dark-text-secondary mb-1">
                                    {t('adminPanel.totalResources')}
                                </p>
                                <p className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-dark-text">
                                    {stats ? Object.values(stats.resources).reduce((a, b) => a + b, 0) : 0}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Card 3: Active Loans */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-green-500/10 dark:bg-green-500/20 rounded-xl">
                                <Calendar className="h-6 w-6 text-green-600 dark:text-green-400" />
                            </div>
                            <div className="flex-1">
                                <p className="text-xs md:text-sm font-semibold text-gray-700 dark:text-dark-text-secondary mb-1">
                                    {t('adminPanel.activeLoans')}
                                </p>
                                <p className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-dark-text">
                                    {stats?.activeLoans || 0}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Card 4: Overdue Loans */}
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-red-500/10 dark:bg-red-500/20 rounded-xl">
                                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
                            </div>
                            <div className="flex-1">
                                <p className="text-xs md:text-sm font-semibold text-gray-700 dark:text-dark-text-secondary mb-1">
                                    {t('adminPanel.overdueLoans')}
                                </p>
                                <p className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-dark-text">
                                    {stats?.overdueLoans || 0}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* System Distribution - Combined Card */}
                {stats && (
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-5 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-isla-primary" />
                            {t('adminPanel.systemDistribution')}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Users by Type */}
                            <div>
                                <h4 className="text-sm font-bold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wide mb-3">
                                    {t('adminPanel.usersByType')}
                                </h4>
                                <div className="space-y-2.5">
                                    {Object.entries(stats.users)
                                        .filter(([_, count]) => count > 0)
                                        .map(([type, count]) => {
                                            const total = Object.values(stats.users).reduce((a, b) => a + b, 0);
                                            const percentage = ((count / total) * 100).toFixed(0);
                                            return (
                                                <div key={type} className="space-y-1.5">
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-sm font-medium text-gray-700 dark:text-dark-text">
                                                            {getAccountTypeLabel(type)}
                                                        </span>
                                                        <span className="text-sm font-bold text-gray-900 dark:text-dark-text">
                                                            {count} <span className="text-xs text-gray-500 dark:text-dark-text-muted">({percentage}%)</span>
                                                        </span>
                                                    </div>
                                                    <div className="w-full bg-gray-200 dark:bg-dark-bg-tertiary rounded-full h-2">
                                                        <div
                                                            className="bg-gradient-to-r from-isla-primary to-isla-primary-dark h-2 rounded-full transition-all duration-300"
                                                            style={{ width: `${percentage}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </div>
                            </div>

                            {/* Resources by Type */}
                            <div>
                                <h4 className="text-sm font-bold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wide mb-3">
                                    {t('adminPanel.resourcesByType')}
                                </h4>
                                <div className="space-y-2.5">
                                    {Object.entries(stats.resources)
                                        .filter(([_, count]) => count > 0)
                                        .map(([type, count]) => {
                                            const total = Object.values(stats.resources).reduce((a, b) => a + b, 0);
                                            const percentage = ((count / total) * 100).toFixed(0);
                                            return (
                                                <div key={type} className="space-y-1.5">
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-sm font-medium text-gray-700 dark:text-dark-text">
                                                            {type.toLowerCase() === 'book' ? t('resourceType.books') :
                                                                type.toLowerCase() === 'article' ? t('resourceType.articles') :
                                                                    type.toLowerCase() === 'thesis' ? t('resourceType.theses') :
                                                                        type.toLowerCase() === 'ebook' ? t('resourceType.ebooks') :
                                                                            type}
                                                        </span>
                                                        <span className="text-sm font-bold text-gray-900 dark:text-dark-text">
                                                            {count} <span className="text-xs text-gray-500 dark:text-dark-text-muted">({percentage}%)</span>
                                                        </span>
                                                    </div>
                                                    <div className="w-full bg-gray-200 dark:bg-dark-bg-tertiary rounded-full h-2">
                                                        <div
                                                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                                                            style={{ width: `${percentage}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Book Statistics - Top Requested Books */}
                {bookStats && bookStats.topRequested && bookStats.topRequested.length > 0 && (
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                            <BarChart3 size={20} className="mr-2 text-isla-primary" />
                            {t('dashboard.mostRequestedBooks')}
                        </h3>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-y border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-dark-bg-tertiary/50">
                                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-800 dark:text-dark-text uppercase tracking-wider">{t('dashboard.tableBook')}</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-800 dark:text-dark-text uppercase tracking-wider">{t('dashboard.tableAuthors')}</th>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-800 dark:text-dark-text uppercase tracking-wider">{t('dashboard.tableReservations')}</th>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-800 dark:text-dark-text uppercase tracking-wider">{t('dashboard.tableLoans')}</th>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-800 dark:text-dark-text uppercase tracking-wider">{t('dashboard.tableTotal')}</th>
                                        <th className="px-6 py-4 text-center text-xs font-bold text-gray-800 dark:text-dark-text uppercase tracking-wider">{t('dashboard.tableStock')}</th>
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
                            {t('dashboard.highDemandLowStock')}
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
                                                    {t('dashboard.code')}: {book.codigo}
                                                </span>
                                                <span className="inline-flex items-center px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400">
                                                    {book.pending_reservations} {t('dashboard.pendingReservations')}
                                                </span>
                                                <span className={`inline-flex items-center px-2 py-1 rounded-full ${
                                                    book.stock > 0
                                                        ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400'
                                                        : 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400'
                                                }`}>
                                                    {t('dashboard.stock')}: {book.stock}
                                                </span>
                                                {book.out_of_stock_count > 0 && (
                                                    <span className="inline-flex items-center px-2 py-1 rounded-full bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-400">
                                                        {book.out_of_stock_count} {t('dashboard.timesOutOfStock')}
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
                                                {book.warning_level === 'high' ? t('dashboard.criticalStock') || 'CRÍTICO' :
                                                 book.warning_level === 'medium' ? t('dashboard.mediumStock') || 'MÉDIO' : t('dashboard.lowStock') || 'BAIXO'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}