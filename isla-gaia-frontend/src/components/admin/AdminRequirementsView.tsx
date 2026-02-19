import React, { useState, useEffect } from 'react';
import { Book, CheckCircle, XCircle, Clock, BookOpen, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../hooks/useToast';

interface CourseRequirement {
    id: number;
    book_id: number;
    titulo: string;
    isbn?: string;
    authors?: string;
    tipo?: string;
    stock?: number;
    professor_name: string;
    professor_email: string;
    professor_number?: string;
    course_name: string;
    course_code?: string;
    semester?: string;
    academic_year?: string;
    required_copies: number;
    is_mandatory: boolean;
    notes?: string;
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
    updated_at: string;
}

/**
 * Component for managing course book requirements submitted by professors.
 * Displays a table of book requirements with filtering, status management, and stock analysis.
 * 
 * Features:
 * - Status filtering (pending, approved, rejected, all)
 * - Approve/reject actions for pending requirements
 * - Stock status indicators (sufficient, insufficient, unavailable)
 * - Detailed book, professor, and course information
 * - Mandatory/recommended badges
 * - Real-time status updates with toast notifications
 * 
 * Context: Used by administrators to review and manage book requirements for courses
 * 
 * @returns {JSX.Element} Requirements management interface
 */
export const AdminRequirementsView: React.FC = () => {
    const { t } = useLanguage();
    const toast = useToast();
    const [requirements, setRequirements] = useState<CourseRequirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<string>('pending');
    const [processingId, setProcessingId] = useState<number | null>(null);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Generates headers for API requests.
     * NOTE: Authentication is handled via HTTP-only cookies.
     * No need to manually add Authorization header - use credentials: 'include' instead.
     *
     * @returns {Object} HTTP headers object with Content-Type
     */
    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        fetchRequirements();
    }, [statusFilter]);

    /**
     * Fetches course requirements from the API based on current filter.
     * Retrieves all requirements or filters by status (pending, approved, rejected).
     * 
     * Side effects:
     * - Sets loading to true during fetch
     * - Updates requirements state with fetched data
     * - Shows toast error message on failure
     * - Sets loading to false in finally block
     * 
     * @returns {Promise<void>} Promise that resolves when fetch completes
     */
    const fetchRequirements = async () => {
        try {
            const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
            const response = await fetch(`${API_BASE_URL}/course-requirements/all${params}`, {
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                setRequirements(data.data || []);
            }
        } catch (error) {
            console.error('Error fetching requirements:', error);
            toast.error(t('admin.errorLoadingRequirements') || 'Erro ao carregar requisitos');
        } finally {
            setLoading(false);
        }
    };

    /**
     * Handles approval or rejection of a course requirement.
     * Updates the requirement status via API and refreshes the list.
     * 
     * Side effects:
     * - Sets processingId to track which requirement is being processed
     * - Makes PATCH request to update requirement status
     * - Shows toast notification for success/error
     * - Calls fetchRequirements to refresh the list
     * - Resets processingId in finally block
     * 
     * @param {number} requirementId - ID of the requirement to update
     * @param {'approved' | 'rejected'} newStatus - New status to set
     * @returns {Promise<void>} Promise that resolves when update completes
     */
    const handleStatusChange = async (requirementId: number, newStatus: 'approved' | 'rejected') => {
        setProcessingId(requirementId);

        try {
            const response = await fetch(`${API_BASE_URL}/course-requirements/${requirementId}/status`, {
                method: 'PATCH',
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify({ status: newStatus })
            });

            if (response.ok) {
                toast.success(
                    newStatus === 'approved'
                        ? t('admin.requirementApproved') || 'Requisito aprovado com sucesso'
                        : t('admin.requirementRejected') || 'Requisito rejeitado com sucesso'
                );
                fetchRequirements();
            } else {
                const error = await response.json();
                toast.error(error.error || t('admin.errorUpdatingStatus') || 'Erro ao atualizar status');
            }
        } catch (error) {
            console.error('Error updating status:', error);
            toast.error(t('admin.errorUpdatingStatus') || 'Erro ao atualizar status');
        } finally {
            setProcessingId(null);
        }
    };

    /**
     * Generates a status badge component with icon and styling.
     * Returns different badges for pending, approved, and rejected statuses.
     * 
     * @param {string} status - Status string (pending, approved, rejected)
     * @returns {JSX.Element} Badge component with icon and colored styling
     */
    const getStatusBadge = (status: string) => {
        const badges = {
            pending: {
                icon: Clock,
                text: t('status.pending') || 'Pendente',
                className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
            },
            approved: {
                icon: CheckCircle,
                text: t('status.approved') || 'Aprovado',
                className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            },
            rejected: {
                icon: XCircle,
                text: t('status.rejected') || 'Rejeitado',
                className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
            }
        };

        const badge = badges[status as keyof typeof badges] || badges.pending;
        const Icon = badge.icon;

        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.className}`}>
                <Icon size={14} className="mr-1" />
                {badge.text}
            </span>
        );
    };

    /**
     * Analyzes stock availability against required copies and returns status information.
     * Determines if stock is sufficient, insufficient, or unavailable.
     * 
     * Logic:
     * - Sufficient: available >= required (green)
     * - Insufficient: 0 < available < required (orange)
     * - Unavailable: available = 0 (red)
     * 
     * @param {number} required - Number of copies required
     * @param {number} available - Number of copies currently in stock
     * @returns {Object} Object with text, className, and icon for stock status
     */
    const getStockStatus = (required: number, available: number) => {
        if (available >= required) {
            return {
                text: t('admin.stockSufficient') || 'Stock suficiente',
                className: 'text-green-600 dark:text-green-400',
                icon: CheckCircle
            };
        } else if (available > 0) {
            return {
                text: t('admin.stockInsufficient') || 'Stock insuficiente',
                className: 'text-orange-600 dark:text-orange-400',
                icon: AlertCircle
            };
        } else {
            return {
                text: t('admin.stockUnavailable') || 'Sem stock',
                className: 'text-red-600 dark:text-red-400',
                icon: XCircle
            };
        }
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
                    {t('admin.requirementsDescription') || 'Gerir requisitos de livros submetidos pelos professores'}
                </p>
            </div>

            {/* Filters */}
            <div className="flex gap-2">
                {['pending', 'approved', 'rejected', 'all'].map(status => (
                    <button
                        key={status}
                        onClick={() => setStatusFilter(status)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            statusFilter === status
                                ? 'bg-isla-primary text-white'
                                : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg'
                        }`}
                    >
                        {t(`filter.${status}`) || status}
                    </button>
                ))}
            </div>

            {/* Requirements List - Table Format */}
            {requirements.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg border border-gray-200 dark:border-dark-border">
                    <BookOpen size={40} className="mx-auto text-gray-400 mb-3" />
                    <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                        {t('admin.noRequirements') || 'Não há requisitos para mostrar'}
                    </p>
                </div>
            ) : (
                <div className="border border-gray-200 dark:border-dark-border rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-dark-bg-tertiary border-b border-gray-200 dark:border-dark-border">
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('type.book') || 'Livro'}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('userType.professor') || 'Professor'}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('professor.course') || 'Disciplina'}
                                    </th>
                                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('adminPanel.stock') || 'Stock'}
                                    </th>
                                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('common.status') || 'Estado'}
                                    </th>
                                    {statusFilter === 'pending' && (
                                        <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                            {t('adminPanel.actions') || 'Ações'}
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-dark-border bg-white dark:bg-dark-bg-secondary">
                                {requirements.map(requirement => {
                                    const stockStatus = getStockStatus(requirement.required_copies, requirement.stock || 0);
                                    const StockIcon = stockStatus.icon;

                                    return (
                                        <tr
                                            key={requirement.id}
                                            className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                                        >
                                            {/* Book Info */}
                                            <td className="px-3 py-3">
                                                <div className="flex items-start gap-2 min-w-[200px]">
                                                    <Book size={16} className="text-isla-primary mt-0.5 flex-shrink-0" />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text line-clamp-1">
                                                            {requirement.titulo}
                                                        </p>
                                                        {requirement.authors && (
                                                            <p className="text-xs text-gray-600 dark:text-dark-text-secondary line-clamp-1">
                                                                {requirement.authors}
                                                            </p>
                                                        )}
                                                        {requirement.isbn && (
                                                            <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                                ISBN: {requirement.isbn}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Professor Info */}
                                            <td className="px-3 py-3">
                                                <div className="min-w-[150px]">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                        {requirement.professor_name}
                                                    </p>
                                                    {requirement.professor_number && (
                                                        <p className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                            {requirement.professor_number}
                                                        </p>
                                                    )}
                                                    <p className="text-xs text-gray-500 dark:text-dark-text-muted line-clamp-1">
                                                        {requirement.professor_email}
                                                    </p>
                                                </div>
                                            </td>

                                            {/* Course Info */}
                                            <td className="px-3 py-3">
                                                <div className="min-w-[180px]">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text line-clamp-1">
                                                        {requirement.course_name}
                                                        {requirement.course_code && (
                                                            <span className="text-gray-500 ml-1">({requirement.course_code})</span>
                                                        )}
                                                    </p>
                                                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                                                        {requirement.academic_year && (
                                                            <span className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                                {requirement.academic_year}
                                                            </span>
                                                        )}
                                                        {requirement.semester && (
                                                            <span className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                                • {requirement.semester}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="mt-1">
                                                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                                                            requirement.is_mandatory
                                                                ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                                                : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                                                        }`}>
                                                            {requirement.is_mandatory
                                                                ? t('common.mandatory') || 'Obrigatório'
                                                                : t('common.recommended') || 'Recomendado'}
                                                        </span>
                                                    </div>
                                                    {requirement.notes && (
                                                        <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-1 line-clamp-2">
                                                            💬 {requirement.notes}
                                                        </p>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Stock Info */}
                                            <td className="px-3 py-3 text-center">
                                                <div className="flex flex-col items-center gap-1">
                                                    <div className="text-sm font-semibold text-gray-900 dark:text-dark-text">
                                                        <span className="text-gray-500 dark:text-dark-text-secondary">{requirement.stock || 0}</span>
                                                        <span className="text-gray-400 dark:text-dark-text-muted mx-1">/</span>
                                                        <span>{requirement.required_copies}</span>
                                                    </div>
                                                    <div className={`flex items-center gap-0.5 text-xs ${stockStatus.className}`}>
                                                        <StockIcon size={12} />
                                                        <span className="font-medium">{stockStatus.text}</span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Status Badge */}
                                            <td className="px-3 py-3 text-center">
                                                <div className="flex flex-col items-center gap-1">
                                                    {getStatusBadge(requirement.status)}
                                                    <span className="text-xs text-gray-500 dark:text-dark-text-muted whitespace-nowrap">
                                                        {new Date(requirement.created_at).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Actions */}
                                            {statusFilter === 'pending' && requirement.status === 'pending' && (
                                                <td className="px-3 py-3">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => handleStatusChange(requirement.id, 'approved')}
                                                            disabled={processingId === requirement.id}
                                                            className="p-1.5 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title={t('admin.approve') || 'Aprovar'}
                                                        >
                                                            {processingId === requirement.id ? (
                                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                            ) : (
                                                                <CheckCircle size={16} />
                                                            )}
                                                        </button>
                                                        <button
                                                            onClick={() => handleStatusChange(requirement.id, 'rejected')}
                                                            disabled={processingId === requirement.id}
                                                            className="p-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title={t('admin.reject') || 'Rejeitar'}
                                                        >
                                                            {processingId === requirement.id ? (
                                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                            ) : (
                                                                <XCircle size={16} />
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};
