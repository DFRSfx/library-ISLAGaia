import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Clock, Eye } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ReservationQueueModal } from '../../components/admin/ReservationQueueModal';

export const ReservationsPage: React.FC = () => {
    const { user, announce } = useOutletContext<{ user: any; announce: (msg: string) => void }>();
    const { t } = useLanguage();

    const [booksWithReservations, setBooksWithReservations] = useState<any[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [isReservationQueueOpen, setIsReservationQueueOpen] = useState(false);
    const [selectedBookForQueue, setSelectedBookForQueue] = useState<{ id: number; title: string } | null>(null);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
    const getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

    const fetchBooksWithReservations = async (page = 1) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: page.toString(), limit: '50' });
            const response = await fetch(`${API_BASE_URL}/admin/books-with-reservations?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (!response.ok) throw new Error('Failed to fetch books with reservations');

            const data = await response.json();
            setBooksWithReservations(data.data);
            setTotalPages(data.pagination.totalPages);
            setCurrentPage(page);
        } catch (error) {
            console.error('Books with reservations fetch error:', error);
            announce(t('adminPanel.errorLoadingBooks') || 'Erro ao carregar livros com reservas');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchBooksWithReservations(currentPage);
    }, [currentPage]);

    return (
        <>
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

            {/* Modals - Outside space-y-6 to prevent inherited spacing */}
            <ReservationQueueModal
                isOpen={isReservationQueueOpen}
                onClose={() => { setIsReservationQueueOpen(false); setSelectedBookForQueue(null); }}
                bookId={selectedBookForQueue?.id || null}
                bookTitle={selectedBookForQueue?.title}
            />
        </>
    );
};

export default ReservationsPage;
