import React, { useState, useEffect } from 'react';
import { X, Users, ChevronUp, ChevronDown, Calendar, Mail, AlertCircle, Send } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../hooks/useToast';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

interface QueueItem {
    id: number;
    user_nome: string;
    email: string;
    numero_interno: string;
    data_reserva: string;
    position: number;
    estado?: string;
}

interface ReservationQueueModalProps {
    isOpen: boolean;
    onClose: () => void;
    bookId: number | null;
    bookTitle?: string;
}

export const ReservationQueueModal: React.FC<ReservationQueueModalProps> = ({
    isOpen,
    onClose,
    bookId,
    bookTitle
}) => {
    const { t } = useLanguage();
    const toast = useToast();
    const [queue, setQueue] = useState<QueueItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);
    const [sendingNotificationId, setSendingNotificationId] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen && bookId) {
            fetchQueue();
        }
    }, [isOpen, bookId]);

    const fetchQueue = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/admin/reservations/queue/${bookId}`, {
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                setQueue(data.queue);
                setHasChanges(false);
            } else {
                toast.error(t('admin.errorLoadingQueue'));
            }
        } catch (error) {
            console.error('Erro ao carregar fila:', error);
            toast.error(t('admin.errorLoadingQueue'));
        } finally {
            setIsLoading(false);
        }
    };

    const moveUp = (index: number) => {
        if (index === 0) return;
        const newQueue = [...queue];
        [newQueue[index - 1], newQueue[index]] = [newQueue[index], newQueue[index - 1]];
        setQueue(newQueue);
        setHasChanges(true);
    };

    const moveDown = (index: number) => {
        if (index === queue.length - 1) return;
        const newQueue = [...queue];
        [newQueue[index], newQueue[index + 1]] = [newQueue[index + 1], newQueue[index]];
        setQueue(newQueue);
        setHasChanges(true);
    };

    const resendNotification = async (reservationId: number, userEmail: string) => {
        setSendingNotificationId(reservationId);
        try {
            const response = await fetch(`${API_BASE_URL}/reservations/${reservationId}/resend-notification`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include'
            });

            const data = await response.json();

            if (response.ok) {
                toast.success(t('admin.notificationSent') || 'Notificação reenviada com sucesso');
                console.log(`Notificação reenviada para ${userEmail}`);
            } else if (response.status === 400) {
                if (data.alreadySent) {
                    toast.info(t('admin.notificationAlreadySent') || 'A notificação já foi enviada hoje');
                } else {
                    toast.error(data.error || t('admin.errorSendingNotification') || 'Erro ao enviar notificação');
                }
            } else {
                toast.error(data.error || t('admin.errorSendingNotification') || 'Erro ao enviar notificação');
            }
        } catch (error) {
            console.error('Erro ao reenviar notificação:', error);
            toast.error(t('admin.errorSendingNotification') || 'Erro ao enviar notificação');
        } finally {
            setSendingNotificationId(null);
        }
    };

    const saveChanges = async () => {
        setIsSaving(true);
        try {
            const response = await fetch(`${API_BASE_URL}/admin/reservations/reorder`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    bookId,
                    newOrder: queue.map((item, index) => ({
                        reservationId: item.id,
                        newPosition: index
                    }))
                })
            });

            if (response.ok) {
                toast.success(t('admin.queueReordered'));
                setHasChanges(false);
                await fetchQueue();
            } else {
                toast.error(t('admin.errorReordering'));
            }
        } catch (error) {
            console.error('Erro ao reordenar:', error);
            toast.error(t('admin.errorReordering'));
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="relative px-6 pt-6 pb-4 border-b border-gray-200 dark:border-dark-border">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors"
                    >
                        <X size={20} />
                    </button>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center flex-shrink-0">
                            <Users className="text-white" size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text">
                                {t('admin.reservationQueue')}
                            </h2>
                            <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
                                {bookTitle}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 py-4">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-isla-primary"></div>
                        </div>
                    ) : queue.length === 0 ? (
                        <div className="text-center py-12">
                            <AlertCircle size={48} className="mx-auto text-gray-400 dark:text-gray-600 mb-3" />
                            <p className="text-gray-600 dark:text-dark-text-secondary">
                                {t('admin.noReservationsInQueue')}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {queue.map((item, index) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl border border-gray-200 dark:border-dark-border relative"
                                >
                                    {/* Top Row: Position & User Info */}
                                    <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0 pr-8 sm:pr-0">
                                        {/* Position Bubble */}
                                        <div className="flex items-center justify-center w-10 h-10 bg-isla-primary text-white rounded-full font-bold flex-shrink-0 shadow-sm mt-1 sm:mt-0">
                                            {index + 1}
                                        </div>

                                        {/* User Details */}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-gray-900 dark:text-dark-text truncate text-[15px] sm:text-base">
                                                {item.user_nome}
                                            </p>
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mt-1 text-xs text-gray-500 dark:text-dark-text-secondary">
                                                <span className="flex items-center gap-1.5 truncate">
                                                    <Mail size={12} className="flex-shrink-0" />
                                                    <span className="truncate">{item.email}</span>
                                                </span>
                                                <span className="flex items-center gap-1.5 flex-shrink-0 text-gray-400 sm:text-gray-500">
                                                    <Calendar size={12} />
                                                    {new Date(item.data_reserva).toLocaleDateString('pt-PT')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bottom/Right Action Area */}
                                    <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto border-t border-gray-200 dark:border-dark-border sm:border-0 pt-3 sm:pt-0 mt-2 sm:mt-0">
                                        
                                        {/* Resend Notification Button */}
                                        {index === 0 ? (
                                            <button
                                                onClick={() => resendNotification(item.id, item.email)}
                                                disabled={sendingNotificationId === item.id}
                                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-white rounded-lg transition-all text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 bg-isla-primary hover:bg-isla-primary-dark dark:bg-isla-accent dark:hover:bg-isla-accent-dark focus:ring-isla-primary shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {sendingNotificationId === item.id ? (
                                                    <>
                                                        <Send size={16} className="animate-pulse" />
                                                        <span className="hidden xs:inline">{t('common.sending') || 'A Enviar...'}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Send size={16} />
                                                        <span className="whitespace-nowrap">{t('admin.resendNotificationSmall')}</span>
                                                    </>
                                                )}
                                            </button>
                                        ) : (
                                            <div className="flex-1 sm:hidden"></div>
                                        )}

                                        {/* Mobile Absolute Reorder Buttons OR Desktop Flex Reorder Buttons */}
                                        <div className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 flex flex-col sm:flex-row gap-1">
                                            <button
                                                onClick={() => moveUp(index)}
                                                disabled={index === 0}
                                                className="p-1.5 text-gray-500 bg-white sm:bg-transparent dark:bg-dark-bg-secondary sm:dark:bg-transparent shadow-sm sm:shadow-none hover:text-isla-primary hover:bg-white dark:hover:bg-dark-bg-secondary rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed border border-gray-100 sm:border-transparent dark:border-dark-border sm:dark:border-transparent"
                                                title={t('admin.moveUp')}
                                            >
                                                <ChevronUp size={20} className="sm:w-[18px] sm:h-[18px]" />
                                            </button>
                                            <button
                                                onClick={() => moveDown(index)}
                                                disabled={index === queue.length - 1}
                                                className="p-1.5 text-gray-500 bg-white sm:bg-transparent dark:bg-dark-bg-secondary sm:dark:bg-transparent shadow-sm sm:shadow-none hover:text-isla-primary hover:bg-white dark:hover:bg-dark-bg-secondary rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed border border-gray-100 sm:border-transparent dark:border-dark-border sm:dark:border-transparent"
                                                title={t('admin.moveDown')}
                                            >
                                                <ChevronDown size={20} className="sm:w-[18px] sm:h-[18px]" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-bg-tertiary rounded-b-2xl">
                    <div>
                        {hasChanges && (
                            <p className="text-sm text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                <AlertCircle size={14} />
                                {t('admin.unsavedChanges')}
                            </p>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border border-gray-300 dark:border-dark-border rounded-lg font-medium text-gray-700 dark:text-dark-text hover:bg-gray-50 dark:hover:bg-dark-bg-secondary transition-colors"
                        >
                            {t('common.close')}
                        </button>
                        {hasChanges && (
                            <button
                                onClick={saveChanges}
                                disabled={isSaving}
                                className="px-4 py-2 bg-isla-primary text-white rounded-lg font-medium hover:bg-isla-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSaving ? t('common.saving') : t('admin.saveChanges')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
