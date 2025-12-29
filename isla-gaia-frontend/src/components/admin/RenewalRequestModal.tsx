import React, { useState, useEffect } from 'react';
import { X, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface RenewalRequest {
    id: number;
    loan_id: number;
    user_id: number;
    user_nome: string;
    email: string;
    numero_interno: string;
    book_id: number;
    titulo: string;
    tipo: string;
    status: string;
    requested_at: string;
    loan_start: string;
    loan_due_date: string;
    renewals_count: number;
}

interface RenewalRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    announce: (message: string) => void;
}

export const RenewalRequestModal: React.FC<RenewalRequestModalProps> = ({ isOpen, onClose, announce }) => {
    const { t } = useTranslation();
    const [requests, setRequests] = useState<RenewalRequest[]>([]);
    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState<number | null>(null);
    const [selectedRequest, setSelectedRequest] = useState<RenewalRequest | null>(null);
    const [showRejectReason, setShowRejectReason] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [pagination, setPagination] = useState({ limit: 10, offset: 0 });
    const [totalRequests, setTotalRequests] = useState(0);

    const authToken = localStorage.getItem('authToken');

    // Fetch pending renewal requests
    const fetchRequests = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(
                `/api/renewal-requests/admin/pending?limit=${pagination.limit}&offset=${pagination.offset}`,
                {
                    headers: {
                        'Authorization': `Bearer ${authToken}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Falha ao carregar pedidos de renovação');
            }

            const data = await response.json();
            setRequests(data.data);
            setTotalRequests(data.total);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Erro ao carregar pedidos';
            setError(message);
            announce(message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchRequests();
        }
    }, [isOpen, pagination.offset]);

    // Handle approve
    const handleApprove = async (requestId: number) => {
        if (processing) return;

        setProcessing(requestId);
        try {
            const response = await fetch(`/api/renewal-requests/${requestId}/approve`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao aprovar pedido');
            }

            const data = await response.json();
            announce(`${t('renewalRequest.approveSuccess', 'Pedido aprovado com sucesso')}`);

            // Remove the approved request from the list
            setRequests(requests.filter(r => r.id !== requestId));
            setTotalRequests(totalRequests - 1);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Erro ao aprovar pedido';
            setError(message);
            announce(message);
        } finally {
            setProcessing(null);
        }
    };

    // Handle reject (show reason modal first)
    const handleRejectClick = (request: RenewalRequest) => {
        setSelectedRequest(request);
        setShowRejectReason(true);
        setRejectReason('');
    };

    // Confirm rejection
    const handleConfirmReject = async () => {
        if (!selectedRequest || !rejectReason.trim()) {
            setError('Por favor, indique um motivo para a recusa');
            return;
        }

        setProcessing(selectedRequest.id);
        try {
            const response = await fetch(`/api/renewal-requests/${selectedRequest.id}/reject`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ reason: rejectReason })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao recusar pedido');
            }

            announce(`${t('renewalRequest.rejectSuccess', 'Pedido recusado com sucesso')}`);

            // Remove the rejected request from the list
            setRequests(requests.filter(r => r.id !== selectedRequest.id));
            setTotalRequests(totalRequests - 1);
            setShowRejectReason(false);
            setSelectedRequest(null);
            setRejectReason('');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Erro ao recusar pedido';
            setError(message);
            announce(message);
        } finally {
            setProcessing(null);
        }
    };

    const handlePageChange = (newOffset: number) => {
        setPagination({ ...pagination, offset: newOffset });
    };

    if (!isOpen) return null;

    const currentPage = Math.floor(pagination.offset / pagination.limit) + 1;
    const totalPages = Math.ceil(totalRequests / pagination.limit);

    return (
        <>
            {/* Modal Overlay */}
            <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 p-4">
                {/* Modal Container */}
                <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b dark:border-dark-border">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text">
                                {t('renewalRequest.title', 'Pedidos de Renovação')}
                            </h2>
                            <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
                                {t('renewalRequest.pendingCount', '{count} pedidos pendentes', { count: totalRequests })}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition"
                            aria-label="Close modal"
                        >
                            <X size={20} className="text-gray-600 dark:text-dark-text-secondary" />
                        </button>
                    </div>

                    {/* Error Alert */}
                    {error && (
                        <div className="mx-6 mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
                            <AlertCircle size={20} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                            <div>
                                <h3 className="font-semibold text-red-900 dark:text-red-200">{t('common.error', 'Erro')}</h3>
                                <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
                            </div>
                        </div>
                    )}

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="text-center">
                                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-isla-accent"></div>
                                    <p className="text-gray-600 dark:text-dark-text-secondary mt-2">
                                        {t('common.loading', 'Carregando...')}
                                    </p>
                                </div>
                            </div>
                        ) : requests.length === 0 ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="text-center">
                                    <CheckCircle size={48} className="mx-auto text-green-500 mb-3" />
                                    <p className="text-gray-600 dark:text-dark-text-secondary">
                                        {t('renewalRequest.noPending', 'Não há pedidos de renovação pendentes')}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="divide-y dark:divide-dark-border">
                                {requests.map(request => (
                                    <div key={request.id} className="p-6 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition">
                                        {/* Request Header */}
                                        <div className="flex items-start justify-between mb-3">
                                            <div>
                                                <h3 className="font-semibold text-gray-900 dark:text-dark-text">
                                                    {request.titulo}
                                                </h3>
                                                <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                                                    {request.tipo}
                                                </p>
                                            </div>
                                            <span className="px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 rounded-full text-xs font-medium">
                                                {t('renewalRequest.status.pending', 'Pendente')}
                                            </span>
                                        </div>

                                        {/* Request Details */}
                                        <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                                            <div>
                                                <p className="text-gray-600 dark:text-dark-text-secondary">
                                                    {t('renewalRequest.user', 'Utilizador')}
                                                </p>
                                                <p className="font-medium text-gray-900 dark:text-dark-text">
                                                    {request.user_nome}
                                                </p>
                                                <p className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                    {request.numero_interno} • {request.email}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-gray-600 dark:text-dark-text-secondary">
                                                    {t('renewalRequest.renewalCount', 'Renovações atuais')}
                                                </p>
                                                <p className="font-medium text-gray-900 dark:text-dark-text">
                                                    {request.renewals_count}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-gray-600 dark:text-dark-text-secondary">
                                                    {t('renewalRequest.currentDueDate', 'Data de devolução')}
                                                </p>
                                                <p className="font-medium text-gray-900 dark:text-dark-text">
                                                    {new Date(request.loan_due_date).toLocaleDateString('pt-PT')}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-gray-600 dark:text-dark-text-secondary">
                                                    {t('renewalRequest.requestedAt', 'Pedido em')}
                                                </p>
                                                <p className="font-medium text-gray-900 dark:text-dark-text">
                                                    {new Date(request.requested_at).toLocaleDateString('pt-PT')}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleApprove(request.id)}
                                                disabled={processing === request.id}
                                                className="flex items-center gap-2 flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg transition font-medium"
                                            >
                                                {processing === request.id ? (
                                                    <>
                                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                        {t('common.processing', 'Processando...')}
                                                    </>
                                                ) : (
                                                    <>
                                                        <CheckCircle size={18} />
                                                        {t('renewalRequest.approve', 'Aprovar')}
                                                    </>
                                                )}
                                            </button>
                                            <button
                                                onClick={() => handleRejectClick(request)}
                                                disabled={processing === request.id}
                                                className="flex items-center gap-2 flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition font-medium"
                                            >
                                                <XCircle size={18} />
                                                {t('renewalRequest.reject', 'Recusar')}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between p-6 border-t dark:border-dark-border">
                            <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                                {t('common.page', 'Página {current} de {total}', {
                                    current: currentPage,
                                    total: totalPages
                                })}
                            </p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handlePageChange(Math.max(0, pagination.offset - pagination.limit))}
                                    disabled={pagination.offset === 0}
                                    className="px-4 py-2 bg-gray-200 dark:bg-dark-bg-tertiary hover:bg-gray-300 dark:hover:bg-dark-bg-quaternary disabled:opacity-50 rounded-lg transition"
                                >
                                    {t('common.previous', 'Anterior')}
                                </button>
                                <button
                                    onClick={() => handlePageChange(pagination.offset + pagination.limit)}
                                    disabled={currentPage >= totalPages}
                                    className="px-4 py-2 bg-gray-200 dark:bg-dark-bg-tertiary hover:bg-gray-300 dark:hover:bg-dark-bg-quaternary disabled:opacity-50 rounded-lg transition"
                                >
                                    {t('common.next', 'Próximo')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Reject Reason Modal */}
            {showRejectReason && selectedRequest && (
                <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-md w-full">
                        <div className="p-6 border-b dark:border-dark-border">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-dark-text">
                                {t('renewalRequest.rejectTitle', 'Motivo da Recusa')}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
                                {t('renewalRequest.rejectDescription', 'Por favor, indique o motivo da recusa do pedido de renovação')}
                            </p>
                        </div>

                        <div className="p-6">
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder={t('renewalRequest.reasonPlaceholder', 'Ex: Limite de renovações atingido')}
                                className="w-full h-32 px-4 py-3 border dark:border-dark-border rounded-lg dark:bg-dark-bg-tertiary dark:text-dark-text focus:outline-none focus:ring-2 focus:ring-isla-accent"
                            />
                        </div>

                        <div className="flex gap-3 p-6 border-t dark:border-dark-border">
                            <button
                                onClick={() => {
                                    setShowRejectReason(false);
                                    setSelectedRequest(null);
                                    setRejectReason('');
                                }}
                                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-dark-bg-tertiary hover:bg-gray-300 dark:hover:bg-dark-bg-quaternary rounded-lg transition font-medium"
                            >
                                {t('common.cancel', 'Cancelar')}
                            </button>
                            <button
                                onClick={handleConfirmReject}
                                disabled={!rejectReason.trim()}
                                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition font-medium"
                            >
                                {t('common.confirm', 'Confirmar')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
