import React, { useState, useEffect } from 'react';
import { X, User, BookOpen, Calendar, Search } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';

interface AddLoanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
    preSelectedBook?: Book | null;
}

interface User {
    id: number;
    email: string;
    nome: string;
    numero_estudante?: string;
}

interface Book {
    id: number;
    titulo: string;
    autores?: string;
    tipo: string;
}

/**
 * Modal component for creating new book loans by administrators.
 * Provides a form to search for users and books, then create a loan with a due date.
 * 
 * Features:
 * - Real-time search for users (min 2 characters) with 300ms debounce
 * - Real-time search for books (min 2 characters) with 300ms debounce
 * - Auto-sets due date to 15 days from now
 * - Validates required fields before submission
 * - Toast notifications for success/error states
 * 
 * @param {AddLoanModalProps} props - Component props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSuccess - Callback executed on successful loan creation
 * @param {Function} props.announce - Function to announce messages to screen readers
 * 
 * @returns {JSX.Element | null} Modal for creating loans or null if not open
 */
export const AddLoanModal: React.FC<AddLoanModalProps> = ({ isOpen, onClose, onSuccess, announce, preSelectedBook }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [users, setUsers] = useState<User[]>([]);
    const [books, setBooks] = useState<Book[]>([]);
    const [userSearch, setUserSearch] = useState('');
    const [bookSearch, setBookSearch] = useState('');
    const [reservationQueue, setReservationQueue] = useState<any[]>([]);
    const [hasReservations, setHasReservations] = useState(false);
    const [isLoadingReservations, setIsLoadingReservations] = useState(false);
    const [selectedBookDisplay, setSelectedBookDisplay] = useState<Book | null>(preSelectedBook || null);
    const [formData, setFormData] = useState({
        userId: '',
        resourceId: preSelectedBook?.id?.toString() || '',
        dueDate: '',
        notes: ''
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Generates authentication headers for API requests.
     * Retrieves the JWT token from localStorage and constructs authorization headers.
     * 
     * @returns {Object} HTTP headers object with Authorization Bearer token and Content-Type
     */
    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    // Fetch users
    useEffect(() => {
        if (isOpen && userSearch.length >= 2) {
            const timer = setTimeout(async () => {
                try {
                    const response = await fetch(`${API_BASE_URL}/admin/users?search=${userSearch}&limit=10`, {
                        headers: getAuthHeaders()
                    });
                    if (response.ok) {
                        const data = await response.json();
                        setUsers(data.data || []);
                    }
                } catch (error) {
                    console.error('Error fetching users:', error);
                }
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [userSearch, isOpen]);

    // Fetch books
    useEffect(() => {
        if (isOpen && bookSearch.length >= 2) {
            const timer = setTimeout(async () => {
                try {
                    const response = await fetch(`${API_BASE_URL}/books?search=${bookSearch}&limit=10`, {
                        headers: getAuthHeaders()
                    });
                    if (response.ok) {
                        const data = await response.json();
                        setBooks(data.data || []);
                    }
                } catch (error) {
                    console.error('Error fetching books:', error);
                }
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [bookSearch, isOpen]);

    // Check for pending reservations when book is selected
    useEffect(() => {
        if (formData.resourceId) {
            setIsLoadingReservations(true);
            const fetchReservationQueue = async () => {
                try {
                    const response = await fetch(
                        `${API_BASE_URL}/admin/reservations/queue/${formData.resourceId}`,
                        { headers: getAuthHeaders() }
                    );
                    if (response.ok) {
                        const data = await response.json();
                        if (data.queue && data.queue.length > 0) {
                            setReservationQueue(data.queue);
                            setHasReservations(true);
                            setUserSearch(''); // Clear user search
                            setUsers([]); // Clear user results
                        } else {
                            setReservationQueue([]);
                            setHasReservations(false);
                        }
                    }
                } catch (error) {
                    console.error('Error fetching reservation queue:', error);
                    setHasReservations(false);
                    setReservationQueue([]);
                } finally {
                    setIsLoadingReservations(false);
                }
            };
            fetchReservationQueue();
        } else {
            setReservationQueue([]);
            setHasReservations(false);
        }
    }, [formData.resourceId]);

    /**
     * Handles form submission to create a new loan.
     * Validates that both user and resource are selected before submitting.
     * 
     * Logic:
     * - Validates userId and resourceId are present
     * - Converts string IDs to integers for API
     * - Includes optional notes in request
     * - Shows toast notifications for success/error
     * 
     * Side effects:
     * - Sets isSubmitting to true during API call
     * - Calls onSuccess callback on successful creation
     * - Calls resetForm to clear the form
     * - Calls announce function with status messages
     * - Resets isSubmitting state in finally block
     * 
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>} Promise that resolves when submission completes
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.userId || !formData.resourceId) {
            toast.error(t('adminPanel.selectUserAndBook') || 'Selecione um utilizador e um livro');
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_BASE_URL}/admin/loans`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    user_id: parseInt(formData.userId),
                    resource_id: parseInt(formData.resourceId),
                    due_date: formData.dueDate,
                    notes: formData.notes || undefined
                })
            });

            if (response.ok) {
                toast.success(t('adminPanel.loanCreatedSuccess') || 'Empréstimo criado com sucesso!');
                announce(t('adminPanel.loanCreatedSuccess') || 'Empréstimo criado com sucesso!');
                onSuccess();
                resetForm();
            } else {
                const error = await response.json();
                toast.error(error.error || t('adminPanel.errorCreatingLoan') || 'Erro ao criar empréstimo');
                announce(t('adminPanel.errorCreatingLoan') || 'Erro ao criar empréstimo');
            }
        } catch (error) {
            console.error('Error creating loan:', error);
            toast.error(t('adminPanel.errorCreatingLoan') || 'Erro ao criar empréstimo');
            announce(t('adminPanel.errorCreatingLoan') || 'Erro ao criar empréstimo');
        } finally {
            setIsSubmitting(false);
        }
    };

    /**
     * Resets all form fields and search states to initial values.
     * Clears user/book selections, search terms, and result lists.
     * 
     * Side effects:
     * - Resets formData to empty values
     * - Clears userSearch and bookSearch strings
     * - Empties users and books result arrays
     * 
     * @returns {void}
     */
    const resetForm = () => {
        setFormData({
            userId: '',
            resourceId: preSelectedBook?.id?.toString() || '',
            dueDate: '',
            notes: ''
        });
        setUserSearch('');
        setBookSearch('');
        setUsers([]);
        setBooks([]);
        setReservationQueue([]);
        setHasReservations(false);
        setIsLoadingReservations(false);
        setSelectedBookDisplay(preSelectedBook || null);
    };

    /**
     * Closes the modal and resets the form.
     * Combines form reset with modal closure callback.
     * 
     * Side effects:
     * - Calls resetForm to clear all fields
     * - Calls onClose callback to hide modal
     * 
     * @returns {void}
     */
    const handleClose = () => {
        resetForm();
        onClose();
    };

    // Set default due date (15 days from now)
    useEffect(() => {
        if (isOpen && !formData.dueDate) {
            const defaultDate = new Date();
            defaultDate.setDate(defaultDate.getDate() + 15);
            setFormData(prev => ({
                ...prev,
                dueDate: defaultDate.toISOString().split('T')[0]
            }));
        }
    }, [isOpen]);

    // Handle pre-selected book
    useEffect(() => {
        if (isOpen && preSelectedBook) {
            setSelectedBookDisplay(preSelectedBook);
            setFormData(prev => ({
                ...prev,
                resourceId: preSelectedBook.id.toString()
            }));
        }
    }, [isOpen, preSelectedBook]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border sticky top-0 bg-white dark:bg-dark-bg-secondary z-10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.createLoan') || 'Criar Empréstimo'}
                    </h2>
                    <button
                        onClick={handleClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        aria-label={t('common.close')}
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Book Selection - FIRST */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.selectBook') || 'Selecionar Livro'}
                        </h3>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('adminPanel.searchBook') || 'Pesquisar Livro'} *
                            </label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    type="text"
                                    id="loan-bookSearch"
                                    name="bookSearch"
                                    value={bookSearch || (selectedBookDisplay ? selectedBookDisplay.titulo : '')}
                                    onChange={(e) => {
                                        if (selectedBookDisplay) {
                                            // Clear selection if user starts typing
                                            setSelectedBookDisplay(null);
                                            setFormData({ ...formData, resourceId: '' });
                                        }
                                        setBookSearch(e.target.value);
                                    }}
                                    placeholder={t('adminPanel.searchBookPlaceholder') || 'Digite título ou autor...'}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    disabled={!!selectedBookDisplay && !!preSelectedBook}
                                />
                            </div>

                            {/* Selected Book Display */}
                            {selectedBookDisplay && (
                                <div className="mt-2 p-3 bg-isla-primary/10 dark:bg-isla-primary/20 border border-isla-primary rounded-lg">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-2">
                                            <BookOpen size={16} className="text-isla-primary" />
                                            <div>
                                                <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                    {selectedBookDisplay.titulo}
                                                </p>
                                                <p className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                    {selectedBookDisplay.autores || t('bookDetail.unknownAuthor')} • {selectedBookDisplay.tipo}
                                                </p>
                                            </div>
                                        </div>
                                        {!preSelectedBook && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedBookDisplay(null);
                                                    setFormData({ ...formData, resourceId: '' });
                                                    setBookSearch('');
                                                }}
                                                className="text-gray-400 hover:text-gray-600"
                                            >
                                                <X size={16} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Book Results */}
                            {books.length > 0 && (
                                <div className="mt-2 border border-gray-200 dark:border-dark-border rounded-lg max-h-48 overflow-y-auto">
                                    {books.map((book) => (
                                        <button
                                            key={book.id}
                                            type="button"
                                            onClick={() => {
                                                setFormData({ ...formData, resourceId: book.id.toString() });
                                                setBookSearch(book.titulo);
                                                setBooks([]);
                                            }}
                                            className={`w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors ${
                                                formData.resourceId === book.id.toString() ? 'bg-isla-primary/10' : ''
                                            }`}
                                        >
                                            <div className="flex items-center space-x-2">
                                                <BookOpen size={16} className="text-gray-400" />
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                        {book.titulo}
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                        {book.autores || t('bookDetail.unknownAuthor')} • {book.tipo}
                                                    </p>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* User Selection - SECOND (depends on book selection) */}
                    <div className="space-y-4 border-t border-gray-200 dark:border-dark-border pt-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.selectUser') || 'Selecionar Utilizador'}
                        </h3>

                        {/* Show Reservation Queue if Book Selected and Has Reservations */}
                        {hasReservations && formData.resourceId ? (
                            <div>
                                <div className="mb-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                    <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                                        {t('adminPanel.reservationQueueInfo') || 'Este livro tem reservas pendentes. Selecione um utilizador da fila:'}
                                    </p>
                                </div>

                                {isLoadingReservations ? (
                                    <div className="flex items-center justify-center py-4">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-isla-primary"></div>
                                    </div>
                                ) : (
                                    <div className="border border-gray-200 dark:border-dark-border rounded-lg max-h-48 overflow-y-auto">
                                        {reservationQueue.map((item, index) => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => {
                                                    setFormData({ ...formData, userId: item.user_id.toString() });
                                                    setUserSearch(`${item.user_nome} (${item.email})`);
                                                }}
                                                className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors border-b border-gray-100 dark:border-gray-800 last:border-b-0 ${
                                                    formData.userId === item.user_id.toString() ? 'bg-isla-primary/10' : ''
                                                }`}
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div className="flex items-start space-x-3 flex-1">
                                                        <div className="flex items-center justify-center w-6 h-6 bg-isla-primary text-white rounded-full text-xs font-bold flex-shrink-0 mt-0.5">
                                                            {index + 1}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                                {item.user_nome}
                                                            </p>
                                                            <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                                {item.email}
                                                            </p>
                                                            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">
                                                                {t('adminPanel.reservedOn') || 'Reservado em'}: {new Date(item.data_reserva).toLocaleDateString('pt-PT')}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            // Normal User Search
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                    {t('adminPanel.searchUser') || 'Pesquisar Utilizador'} *
                                </label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                    <input
                                        type="text"
                                        id="loan-userSearch"
                                        name="userSearch"
                                        value={userSearch}
                                        onChange={(e) => setUserSearch(e.target.value)}
                                        placeholder={t('adminPanel.searchUserPlaceholder') || 'Digite nome, email ou número...'}
                                        className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>

                                {/* User Results */}
                                {users.length > 0 && (
                                    <div className="mt-2 border border-gray-200 dark:border-dark-border rounded-lg max-h-48 overflow-y-auto">
                                        {users.map((user) => (
                                            <button
                                                key={user.id}
                                                type="button"
                                                onClick={() => {
                                                    setFormData({ ...formData, userId: user.id.toString() });
                                                    setUserSearch(`${user.nome} (${user.email})`);
                                                    setUsers([]);
                                                }}
                                                className={`w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors ${
                                                    formData.userId === user.id.toString() ? 'bg-isla-primary/10' : ''
                                                }`}
                                            >
                                                <div className="flex items-center space-x-2">
                                                    <User size={16} className="text-gray-400" />
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                            {user.nome}
                                                        </p>
                                                        <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                            {user.email} {user.numero_estudante && `• ${user.numero_estudante}`}
                                                        </p>
                                                    </div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Loan Details */}
                    <div className="space-y-4 border-t border-gray-200 dark:border-dark-border pt-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.loanDetails') || 'Detalhes do Empréstimo'}
                        </h3>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('adminPanel.dueDate') || 'Data de Devolução'} *
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    type="date"
                                    id="loan-dueDate"
                                    name="dueDate"
                                    required
                                    value={formData.dueDate}
                                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                    min={new Date().toISOString().split('T')[0]}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('adminPanel.notes') || 'Notas (Opcional)'}
                            </label>
                            <textarea
                                id="loan-notes"
                                name="notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                rows={3}
                                placeholder={t('adminPanel.notesPlaceholder') || 'Observações sobre o empréstimo...'}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end space-x-3 border-t border-gray-200 dark:border-dark-border pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="px-4 py-2 text-gray-700 dark:text-dark-text bg-gray-100 dark:bg-dark-bg-tertiary rounded-lg hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                            disabled={isSubmitting}
                        >
                            {t('common.cancel') || 'Cancelar'}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !formData.userId || !formData.resourceId}
                            className="px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>{t('common.creating') || 'A criar...'}</span>
                                </>
                            ) : (
                                <span>{t('adminPanel.createLoan') || 'Criar Empréstimo'}</span>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
