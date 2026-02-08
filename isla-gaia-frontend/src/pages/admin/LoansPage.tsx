import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    BookOpen,
    RefreshCw,
    Plus,
    Clock,
    CheckCircle
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { AddLoanModal } from '../../components/admin/AddLoanModal';
import { RenewalRequestModal } from '../../components/admin/RenewalRequestModal';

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

export const LoansPage: React.FC = () => {
    const { announce } = useOutletContext<{ user: any; announce: (msg: string) => void }>();
    const { t } = useLanguage();

    const [loans, setLoans] = useState<Loan[]>([]);
    const [filterType, setFilterType] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [showLoading, setShowLoading] = useState(false);
    const [showAddLoanModal, setShowAddLoanModal] = useState(false);
    const [showRenewalRequestModal, setShowRenewalRequestModal] = useState(false);
    const [renewalRequestCount, setRenewalRequestCount] = useState(0);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
    const getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

    const fetchLoans = async (page = 1, status = '') => {
        try {
            setIsLoading(true);
            const loadingTimer = setTimeout(() => setShowLoading(true), 500);

            const params = new URLSearchParams({ page: page.toString(), limit: '10' });
            if (status) params.append('status', status);

            const response = await fetch(`${API_BASE_URL}/admin/loans?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            clearTimeout(loadingTimer);

            if (!response.ok) throw new Error('Failed to fetch loans');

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

    const handleReturnLoan = async (loanId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/admin/loans/${loanId}/return`, {
                method: 'POST',
                credentials: 'include',
                headers: getAuthHeaders(),
                body: JSON.stringify({ notes: 'Returned via admin panel' })
            });

            if (!response.ok) throw new Error('Failed to return loan');

            announce(t('adminPanel.loanReturned'));
            fetchLoans(currentPage, filterType);
        } catch (error) {
            console.error('Return loan error:', error);
            announce(t('adminPanel.errorReturning'));
        }
    };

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

    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('pt-PT');

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'text-green-800 bg-green-50 dark:text-green-300 dark:bg-green-900/30';
            case 'overdue': return 'text-red-800 bg-red-50 dark:text-red-300 dark:bg-red-900/30';
            case 'returned': return 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-800';
            default: return 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-800';
        }
    };

    useEffect(() => {
        fetchRenewalRequestCount();
    }, []);

    useEffect(() => {
        fetchLoans(currentPage, filterType);
    }, [currentPage, filterType]);

    return (
        <>
            <div className="space-y-6">
            {/* Filters and Actions */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex gap-2 w-full md:w-auto">
                        <select
                            value={filterType}
                            onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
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
                    <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                        <button
                            onClick={() => setShowRenewalRequestModal(true)}
                            className={`flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-2 text-white rounded-lg transition-all text-sm whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                                renewalRequestCount > 0
                                    ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/50 animate-pulse focus:ring-red-500'
                                    : 'bg-isla-primary hover:bg-isla-primary-dark focus:ring-isla-primary'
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
                            className="flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-2 bg-isla-primary hover:bg-isla-primary-dark text-white rounded-lg transition-all text-sm whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-isla-primary"
                        >
                            <Plus size={20} />
                            <span>{t('adminPanel.createLoan') || 'Criar'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {loans.length === 0 ? (
                <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-12 text-center">
                    <BookOpen size={48} className="mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-2">
                        {t('adminPanel.noLoansFound') || 'Nenhum empréstimo encontrado'}
                    </h3>
                </div>
            ) : (
                <>
                    {/* Mobile Cards */}
                    <div className="grid grid-cols-1 gap-4 md:hidden">
                        {loans.map((loan) => (
                            <div key={loan.id} className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <div className="text-sm font-bold text-gray-900 dark:text-dark-text">{loan.first_name} {loan.last_name}</div>
                                        <div className="text-xs text-gray-500 dark:text-dark-text-muted">{loan.email}</div>
                                    </div>
                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold border ${getStatusColor(loan.status)}`}>
                                        {loan.status === 'active' ? t('adminPanel.active') : loan.status === 'overdue' ? t('adminPanel.overdueStatus') : loan.status === 'returned' ? t('adminPanel.returned') : loan.status}
                                    </span>
                                </div>
                                <div className="bg-gray-50 dark:bg-dark-bg-tertiary/50 p-3 rounded-md mb-3">
                                    <div className="flex items-start gap-3">
                                        <BookOpen size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <div className="text-sm font-medium text-gray-900 dark:text-dark-text leading-snug">{loan.title}</div>
                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted mt-0.5 line-clamp-1">
                                                {Array.isArray(loan.authors) ? loan.authors.join(', ') : loan.authors}
                                            </div>
                                        </div>
                                    </div>
                                </div>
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

                    {/* Desktop Table */}
                    <div className="hidden md:block bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">{t('adminPanel.loans')}</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-y border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-dark-bg-tertiary/50">
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.user')}</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.resource')}</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.dates')}</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('common.status')}</th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.actions')}</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-100 dark:divide-dark-border/50">
                                    {loans.map((loan) => (
                                        <tr key={loan.id} className="hover:bg-gray-50/80 dark:hover:bg-dark-bg-tertiary/30 transition-colors duration-150">
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-semibold text-gray-900 dark:text-dark-text">{loan.first_name} {loan.last_name}</div>
                                                <div className="text-xs text-gray-600 dark:text-dark-text-muted mt-0.5">{loan.email}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-semibold text-gray-900 dark:text-dark-text line-clamp-2 leading-tight">{loan.title}</div>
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
                                                    {loan.status === 'active' ? t('adminPanel.active') : loan.status === 'overdue' ? t('adminPanel.overdueStatus') : loan.status === 'returned' ? t('adminPanel.returned') : loan.status}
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

            {showLoading && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg p-6 flex items-center space-x-3">
                        <div className="w-6 h-6 border-2 border-isla-primary border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-gray-900 dark:text-dark-text">{t('common.loading')}</span>
                    </div>
                </div>
            )}

            </div>

            {/* Modals - Outside space-y-6 to prevent inherited spacing */}
            <AddLoanModal
                isOpen={showAddLoanModal}
                onClose={() => setShowAddLoanModal(false)}
                onSuccess={() => { setShowAddLoanModal(false); fetchLoans(currentPage, filterType); }}
                announce={announce}
            />

            <RenewalRequestModal
                isOpen={showRenewalRequestModal}
                onClose={() => { setShowRenewalRequestModal(false); fetchRenewalRequestCount(); }}
                announce={announce}
            />
        </>
    );
};

export default LoansPage;
