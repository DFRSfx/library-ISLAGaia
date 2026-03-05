import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    BookOpen,
    RefreshCw,
    Plus,
    Clock,
    CheckCircle,
    Search
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { AddLoanModal } from '../../components/admin/AddLoanModal';
import { RenewalRequestModal } from '../../components/admin/RenewalRequestModal';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { CustomSelect, Input } from '../../components/primitives'; // Adicionei Input aqui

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

    // States
    const [loans, setLoans] = useState<Loan[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [showLoading, setShowLoading] = useState(false);
    
    // Modals
    const [showAddLoanModal, setShowAddLoanModal] = useState(false);
    const [showRenewalRequestModal, setShowRenewalRequestModal] = useState(false);
    const [renewalRequestCount, setRenewalRequestCount] = useState(0);
    const [loanToReturn, setLoanToReturn] = useState<number | null>(null);
    const [isReturning, setIsReturning] = useState(false);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
    const getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

    // Debounce Search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Fetch Loans with Search
    const fetchLoans = async (page = 1, status = '', search = '') => {
        try {
            setIsLoading(true);
            const loadingTimer = setTimeout(() => setShowLoading(true), 500);

            const params = new URLSearchParams({ page: page.toString(), limit: '10' });
            if (status) params.append('status', status);
            if (search) params.append('search', search);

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

    const handleReturnLoan = async () => {
        if (loanToReturn === null) return;
        setIsReturning(true);
        try {
            const response = await fetch(`${API_BASE_URL}/admin/loans/${loanToReturn}/return`, {
                method: 'POST',
                credentials: 'include',
                headers: getAuthHeaders(),
                body: JSON.stringify({ notes: 'Returned via admin panel' })
            });

            if (!response.ok) throw new Error('Failed to return loan');

            announce(t('adminPanel.loanReturned'));
            setLoanToReturn(null);
            fetchLoans(currentPage, filterType, debouncedSearchTerm);
        } catch (error) {
            console.error('Return loan error:', error);
            announce(t('adminPanel.errorReturning'));
        } finally {
            setIsReturning(false);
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

    // UI Helpers
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'text-green-700 bg-green-100 border border-green-200';
            case 'overdue': return 'text-red-700 bg-red-100 border border-red-200';
            case 'returned': return 'text-gray-700 bg-gray-100 border border-gray-200';
            default: return 'text-gray-700 bg-gray-100 border border-gray-200';
        }
    };

    const getStatusLabel = (status: string) => {
         switch (status) {
            case 'active': return t('adminPanel.active'); // Using fixed string based on screenshot or t()
            case 'overdue': return t('adminPanel.overdueStatus');
            case 'returned': return t('adminPanel.returned');
            default: return status;
        }
    }

    const statusFilterOptions = useMemo(() => [
        { value: '', label: t('adminPanel.allStatuses') },
        { value: 'active', label: t('adminPanel.activeStatus'), icon: <CheckCircle size={14} className="text-green-600" /> },
        { value: 'overdue', label: t('adminPanel.overdueStatus'), icon: <Clock size={14} className="text-red-600" /> },
        { value: 'returned', label: t('adminPanel.returned'), icon: <CheckCircle size={14} className="text-gray-600" /> }
    ], [t]);

    useEffect(() => {
        fetchRenewalRequestCount();
    }, []);

    useEffect(() => {
        fetchLoans(currentPage, filterType, debouncedSearchTerm);
    }, [currentPage, filterType, debouncedSearchTerm]);

    return (
        <>
            <div className="space-y-6">
                
                {/* --- CONTROLS SECTION --- */}
                <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4">
                    
                    {/* MOBILE LAYOUT (Stack based on screenshot) */}
                    <div className="flex flex-col gap-3 md:hidden">
                        {/* Search Bar */}
                        <div className="w-full">
                            <Input
                                id="mobile-search-loans"
                                label={t('adminPanel.searchPlaceholder') || "Pesquisar por nome, livro..."}
                                placeholder={t('adminPanel.searchPlaceholder') || "Pesquisar por nome, livro..."}
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                leftIcon={<Search size={16} />}
                                showLabel={false}
                                variant="white"
                            />
                        </div>

                        {/* Filter Dropdown + Refresh Button Row */}
                        <div className="flex gap-2">
                             <div className="flex-1">
                                <CustomSelect
                                    id="mobile-filter-status"
                                    label="Todos os Estados"
                                    value={filterType}
                                    options={statusFilterOptions}
                                    onChange={(value) => { setFilterType(value); setCurrentPage(1); }}
                                    showLabel={false}
                                />
                            </div>
                             <button
                                onClick={() => fetchLoans(currentPage, filterType, debouncedSearchTerm)}
                                disabled={isLoading}
                                className="h-[44px] w-[44px] bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark flex items-center justify-center flex-shrink-0"
                            >
                                <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                            </button>
                        </div>

                        {/* Big Red Buttons */}
                        <button
                            onClick={() => setShowRenewalRequestModal(true)}
                            className="w-full h-[44px] bg-isla-primary hover:bg-isla-primary-dark text-white rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm"
                        >
                            <Clock size={18} />
                            <span>{t('adminPanel.renewalRequests') || 'Pedidos de Renovação'}</span>
                            {renewalRequestCount > 0 && (
                                <span className="bg-white text-isla-primary text-xs font-bold px-1.5 py-0.5 rounded-full">
                                    {renewalRequestCount}
                                </span>
                            )}
                        </button>

                        <button
                            onClick={() => setShowAddLoanModal(true)}
                            className="w-full h-[44px] bg-isla-primary hover:bg-isla-primary-dark text-white rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm"
                        >
                            <Plus size={18} />
                            <span>{t('adminPanel.createLoan') || 'Criar Empréstimo'}</span>
                        </button>
                    </div>

                    {/* DESKTOP LAYOUT (Row) */}
                    <div className="hidden md:flex flex-row justify-between items-end gap-4">
                         <div className="flex-1 max-w-md">
                            <Input
                                id="desktop-search-loans"
                                label={t('adminPanel.searchPlaceholder') || "Pesquisar..."}
                                placeholder={t('adminPanel.searchPlaceholder') || "Pesquisar..."}
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                leftIcon={<Search size={16} />}
                                showLabel={false}
                                variant="white"
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="min-w-[180px]">
                                <CustomSelect
                                    id="desktop-filter-status"
                                    label={t('adminPanel.allStatuses')}
                                    value={filterType}
                                    options={statusFilterOptions}
                                    onChange={(value) => { setFilterType(value); setCurrentPage(1); }}
                                    showLabel={false}
                                />
                            </div>

                            <button
                                onClick={() => fetchLoans(currentPage, filterType, debouncedSearchTerm)}
                                className="p-2 h-[44px] min-h-[44px] bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark flex items-center justify-center"
                            >
                                <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                            </button>

                            <button
                                onClick={() => setShowRenewalRequestModal(true)}
                                className="h-[44px] px-4 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark flex items-center justify-center gap-2 relative"
                            >
                                <Clock size={18} />
                                <span className="hidden lg:inline">{t('adminPanel.renewalRequests')}</span>
                                {renewalRequestCount > 0 && (
                                    <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full border-2 border-white">
                                        {renewalRequestCount}
                                    </span>
                                )}
                            </button>

                            <button
                                onClick={() => setShowAddLoanModal(true)}
                                className="h-[44px] px-4 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark flex items-center justify-center gap-2"
                            >
                                <Plus size={18} />
                                <span className="hidden lg:inline">{t('adminPanel.createLoan')}</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* --- CONTENT SECTION --- */}
                {loans.length === 0 ? (
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-12 text-center">
                        <BookOpen size={48} className="mx-auto text-gray-400 mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-2">
                            {t('adminPanel.noLoansFound') || 'Nenhum empréstimo encontrado'}
                        </h3>
                    </div>
                ) : (
                    <>
                        {/* MOBILE CARDS (Matching Screenshot) */}
                        <div className="grid grid-cols-1 gap-4 md:hidden">
                            {loans.map((loan) => (
                                <div key={loan.id} className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4">
                                    {/* Header: Name, Email, Status */}
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="overflow-hidden">
                                            <div className="text-sm font-bold text-gray-900 dark:text-dark-text truncate">
                                                {loan.first_name} {loan.last_name}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted truncate">
                                                {loan.email}
                                            </div>
                                        </div>
                                        <span className={`flex-shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getStatusColor(loan.status)}`}>
                                            {getStatusLabel(loan.status)}
                                        </span>
                                    </div>

                                    {/* Book Info Box */}
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary/50 p-3 rounded-md mb-4 flex items-start gap-3">
                                        <BookOpen size={18} className="text-gray-400 mt-0.5 flex-shrink-0" />
                                        <div className="overflow-hidden">
                                            <div className="text-sm font-bold text-gray-900 dark:text-dark-text leading-tight line-clamp-2">
                                                {loan.title}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted mt-1 truncate">
                                                {Array.isArray(loan.authors) ? loan.authors.join(', ') : loan.authors}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Dates Grid */}
                                    <div className="grid grid-cols-2 gap-4 mb-4 text-xs">
                                        <div>
                                            <span className="text-gray-500 dark:text-dark-text-muted block mb-0.5">{t('loan.loanDateLabel')}</span>
                                            <span className="font-medium text-gray-900 dark:text-dark-text">{formatDate(loan.loan_date)}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-500 dark:text-dark-text-muted block mb-0.5">{t('loan.dueDateLabel')}</span>
                                            <span className={`font-medium ${new Date(loan.due_date) < new Date() && loan.status === 'active' ? 'text-red-600' : 'text-gray-900 dark:text-dark-text'}`}>
                                                {formatDate(loan.due_date)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Action Button */}
                                    {(loan.status === 'active' || loan.status === 'overdue') && (
                                        <button
                                            onClick={() => setLoanToReturn(loan.id)}
                                            className={`w-full h-[40px] flex items-center justify-center gap-2 text-white rounded-lg text-sm font-bold shadow-sm transition-colors ${
                                                loan.status === 'overdue'
                                                    ? 'bg-red-600 hover:bg-red-700'
                                                    : 'bg-[#10B981] hover:bg-[#059669]'
                                            }`}
                                        >
                                            <CheckCircle size={18} />
                                            <span>{t('adminPanel.return')}</span>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* DESKTOP TABLE (Unchanged) */}
                        <div className="hidden md:block bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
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
                                                <td className="px-6 py-4 max-w-[300px]">
                                                    <div className="text-sm font-semibold text-gray-900 dark:text-dark-text line-clamp-1">{loan.title}</div>
                                                    <div className="text-xs text-gray-600 dark:text-dark-text-muted mt-1 line-clamp-1">
                                                        {Array.isArray(loan.authors) ? loan.authors.join(', ') : loan.authors}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm">
                                                    <div className="space-y-1">
                                                        <div className="text-gray-700 dark:text-dark-text-secondary text-xs">
                                                            <span className="font-medium">{t('loan.loanDateLabel')}</span> {formatDate(loan.loan_date)}
                                                        </div>
                                                        <div className="text-gray-700 dark:text-dark-text-secondary text-xs">
                                                            <span className="font-medium">{t('loan.dueDateLabel')}</span> {formatDate(loan.due_date)}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(loan.status)}`}>
                                                        {getStatusLabel(loan.status)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    {(loan.status === 'active' || loan.status === 'overdue') && (
                                                        <button
                                                            onClick={() => setLoanToReturn(loan.id)}
                                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-white rounded text-xs font-medium transition-colors duration-150 ${
                                                                loan.status === 'overdue'
                                                                    ? 'bg-red-600 hover:bg-red-700'
                                                                    : 'bg-green-600 hover:bg-green-700'
                                                            }`}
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

            {/* Modals */}
            <AddLoanModal
                isOpen={showAddLoanModal}
                onClose={() => setShowAddLoanModal(false)}
                onSuccess={() => { setShowAddLoanModal(false); fetchLoans(currentPage, filterType, debouncedSearchTerm); }}
                announce={announce}
            />

            <RenewalRequestModal
                isOpen={showRenewalRequestModal}
                onClose={() => { setShowRenewalRequestModal(false); fetchRenewalRequestCount(); }}
                announce={announce}
            />

            <ConfirmationModal
                isOpen={loanToReturn !== null}
                title={t('adminPanel.confirmReturnTitle')}
                message={t('adminPanel.confirmReturnMessage')}
                confirmText={t('adminPanel.return')}
                isLoading={isReturning}
                onConfirm={handleReturnLoan}
                onCancel={() => setLoanToReturn(null)}
            />
        </>
    );
};

export default LoansPage;