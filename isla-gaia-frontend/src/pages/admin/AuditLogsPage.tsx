import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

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

export const AuditLogsPage: React.FC = () => {
    const { user, announce } = useOutletContext<{ user: any; announce: (msg: string) => void }>();
    const { t } = useLanguage();

    const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
    const [filterAction, setFilterAction] = useState('');
    const [filterType, setFilterType] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [showLoading, setShowLoading] = useState(false);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
    const getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

    const fetchAuditLogs = async (page = 1, action = '', targetType = '') => {
        try {
            setIsLoading(true);
            const loadingTimer = setTimeout(() => setShowLoading(true), 500);

            const params = new URLSearchParams({ page: page.toString(), limit: '50' });
            if (action) params.append('action', action);
            if (targetType) params.append('targetType', targetType);

            const response = await fetch(`${API_BASE_URL}/admin/audit-logs?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            clearTimeout(loadingTimer);
            if (!response.ok) throw new Error('Failed to fetch audit logs');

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

    const formatDateTime = (dateString: string) => new Date(dateString).toLocaleString('pt-PT');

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

    const formatLogDetails = (log: AuditLog) => {
        if (!log.meta) return null;
        const meta = log.meta;
        const details: string[] = [];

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
                        if (key === 'codigo') details.push(`• ${t('adminPanel.logCodeChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        else if (key === 'titulo') details.push(`• ${t('adminPanel.logTitleChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        else if (key === 'ano') details.push(`• ${t('adminPanel.logYearChanged')} ${change.from} ${t('adminPanel.logTo')} ${change.to}`);
                        else if (key === 'stock') details.push(`• ${t('adminPanel.logStockChanged')} ${change.from} ${t('adminPanel.logTo')} ${change.to}`);
                        else if (key === 'authors' && change.updated) details.push(`• ${t('adminPanel.logAuthorsUpdated')}`);
                        else if (key === 'categories' && change.updated) details.push(`• ${t('adminPanel.logCategoriesUpdated')}`);
                        else if (change.from !== undefined && change.to !== undefined) details.push(`• ${key}: "${change.from}" → "${change.to}"`);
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
                        if (key === 'estado') details.push(`• ${t('adminPanel.logStateChanged')}: ${change.to}`);
                        else if (key === 'email' && change.from) details.push(`• ${t('adminPanel.logEmailChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        else if (key === 'nome' && change.from) details.push(`• ${t('adminPanel.logNameChanged')} "${change.from}" ${t('adminPanel.logTo')} "${change.to}"`);
                        else if (change.to !== undefined) details.push(`• ${key}: ${change.to}`);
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

    const getActionBadgeColor = (action: string) => {
        if (action.includes('CREATE')) return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800';
        if (action.includes('UPDATE') || action.includes('SUSPEND')) return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
        if (action.includes('DELETE')) return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800';
        if (action.includes('LOGIN')) return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800';
        if (action.includes('RETURN')) return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800';
        if (action.includes('RESET')) return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800';
        return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700';
    };

    useEffect(() => {
        fetchAuditLogs(currentPage, filterAction, filterType);
    }, [currentPage, filterAction, filterType]);

    return (
        <div className="space-y-6">
            {/* Filters */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <select
                            value={filterAction}
                            onChange={(e) => { setFilterAction(e.target.value); setCurrentPage(1); }}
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
                            onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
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

            {/* Mobile Cards */}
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
                            <div className="flex justify-between items-start gap-2">
                                <span className="text-xs font-mono text-gray-500 dark:text-dark-text-muted bg-gray-100 dark:bg-dark-bg-tertiary px-2 py-1 rounded">
                                    {formatDateTime(log.created_at)}
                                </span>
                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wide ${getActionBadgeColor(log.action)}`}>
                                    {getActionLabel(log.action)}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-dark-bg-tertiary flex items-center justify-center text-xs font-bold text-gray-600 dark:text-dark-text">
                                    {(log.user_name || 'S').charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 dark:text-dark-text truncate">{log.user_name || 'Sistema'}</p>
                                    {log.user_email && <p className="text-xs text-gray-500 dark:text-dark-text-muted truncate">{log.user_email}</p>}
                                </div>
                            </div>
                            <div className="text-xs text-gray-600 dark:text-dark-text-secondary border-t border-gray-100 dark:border-dark-border pt-2 flex gap-4">
                                <div><span className="font-semibold text-gray-500 dark:text-dark-text-muted">Alvo: </span>{getTargetTypeLabel(log.target_type)}</div>
                                <div><span className="font-semibold text-gray-500 dark:text-dark-text-muted">ID: </span><span className="font-mono">{log.target_id ? `#${log.target_id}` : '-'}</span></div>
                            </div>
                            {(() => {
                                const formattedDetails = formatLogDetails(log);
                                if (formattedDetails && formattedDetails.length > 0) {
                                    return (
                                        <div className="bg-gray-50 dark:bg-dark-bg-tertiary/30 rounded p-2 text-xs space-y-1">
                                            {formattedDetails.map((detail, idx) => (
                                                <div key={idx} className="text-gray-700 dark:text-dark-text-secondary leading-relaxed">• {detail}</div>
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

            {/* Desktop Table */}
            <div className="hidden md:block bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">{t('adminPanel.auditLogs')}</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-y border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-dark-bg-tertiary/50">
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.logDateTime')}</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.logUser')}</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.logAction')}</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.logType')}</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.logTargetId')}</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-muted uppercase tracking-wider">{t('adminPanel.logDetails')}</th>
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
                                            <div className="text-sm font-medium text-gray-900 dark:text-dark-text font-mono">{formatDateTime(log.created_at)}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-semibold text-gray-900 dark:text-dark-text">{log.user_name || 'Sistema'}</div>
                                            {log.user_email && <div className="text-xs text-gray-600 dark:text-dark-text-muted mt-0.5">{log.user_email}</div>}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${getActionBadgeColor(log.action)}`}>
                                                {getActionLabel(log.action)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-medium text-gray-900 dark:text-dark-text">{getTargetTypeLabel(log.target_type)}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-mono text-gray-700 dark:text-dark-text-secondary">{log.target_id ? `#${log.target_id}` : '-'}</div>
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
    );
};

export default AuditLogsPage;
