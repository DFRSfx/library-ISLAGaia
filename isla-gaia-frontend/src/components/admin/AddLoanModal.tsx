import React, { useState, useEffect } from 'react';
import { X, User, BookOpen, Calendar, Search, Check, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../hooks/useToast';

interface AddLoanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
    preSelectedBook?: Book | null;
}

interface User {
    id: number | null;
    email: string;
    nome: string;
    numero_estudante?: string;
    source?: 'ldap';
}

interface Book {
    id: number;
    titulo: string;
    autores?: string;
    tipo: string;
}

export const AddLoanModal: React.FC<AddLoanModalProps> = ({ isOpen, onClose, onSuccess, announce, preSelectedBook }) => {
    const { t } = useLanguage();
    const toast = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [users, setUsers] = useState<User[]>([]);
    const [books, setBooks] = useState<Book[]>([]);
    const [selectedLdapNumero, setSelectedLdapNumero] = useState('');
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
    const [dueDateDisplay, setDueDateDisplay] = useState('');

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    // Fetch users with debounce
    useEffect(() => {
        if (isOpen && userSearch.length >= 2) {
            const timer = setTimeout(async () => {
                try {
                    const response = await fetch(`${API_BASE_URL}/admin/users?search=${userSearch}&limit=10`, {
                        headers: getAuthHeaders(),
                        credentials: 'include'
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
        } else {
            setUsers([]);
        }
    }, [userSearch, isOpen]);

    // Fetch books with debounce
    useEffect(() => {
        if (isOpen && bookSearch.length >= 2) {
            const timer = setTimeout(async () => {
                try {
                    const response = await fetch(`${API_BASE_URL}/books?search=${bookSearch}&limit=10`, {
                        headers: getAuthHeaders(),
                        credentials: 'include'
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
        } else {
            setBooks([]);
        }
    }, [bookSearch, isOpen]);

    // Check for pending reservations
    useEffect(() => {
        if (formData.resourceId) {
            setIsLoadingReservations(true);
            const fetchReservationQueue = async () => {
                try {
                    const response = await fetch(
                        `${API_BASE_URL}/admin/reservations/queue/${formData.resourceId}`,
                        { 
                            headers: getAuthHeaders(),
                            credentials: 'include'
                        }
                    );
                    if (response.ok) {
                        const data = await response.json();
                        if (data.queue && data.queue.length > 0) {
                            setReservationQueue(data.queue);
                            setHasReservations(true);
                            // Se houver fila, limpar userSearch para forçar seleção da fila ou manual
                            if (!formData.userId) {
                                setUserSearch('');
                                setUsers([]);
                            }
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if ((!formData.userId && !selectedLdapNumero) || !formData.resourceId) {
            toast.error(t('adminPanel.selectUserAndBook') || 'Selecione um utilizador e um livro');
            return;
        }

        setIsSubmitting(true);

        try {
            let finalUserId: number;

            if (selectedLdapNumero) {
                // User was found in LDAP but not yet in DB — provision them first
                const provisionResponse = await fetch(`${API_BASE_URL}/admin/users/provision-from-ldap`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    credentials: 'include',
                    body: JSON.stringify({ numero_interno: selectedLdapNumero })
                });
                if (!provisionResponse.ok) {
                    const err = await provisionResponse.json();
                    toast.error(err.error || 'Erro ao registar utilizador LDAP');
                    return;
                }
                const provisionData = await provisionResponse.json();
                finalUserId = provisionData.data.id;
            } else {
                finalUserId = parseInt(formData.userId);
            }

            const response = await fetch(`${API_BASE_URL}/admin/loans`, {
                method: 'POST',
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify({
                    user_id: finalUserId,
                    resource_id: parseInt(formData.resourceId),
                    due_date: formData.dueDate,
                    notes: formData.notes || undefined
                })
            });

            if (response.ok) {
                toast.success(t('adminPanel.loanCreatedSuccess') || 'Empréstimo criado com sucesso!');
                announce(t('adminPanel.loanCreatedSuccess') || 'Empréstimo criado com sucesso!');
                onSuccess();
                handleClose();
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

    const resetForm = () => {
        setFormData({
            userId: '',
            resourceId: preSelectedBook?.id?.toString() || '',
            dueDate: '',
            notes: ''
        });
        setDueDateDisplay('');
        setUserSearch('');
        setBookSearch('');
        setUsers([]);
        setBooks([]);
        setReservationQueue([]);
        setHasReservations(false);
        setIsLoadingReservations(false);
        setSelectedBookDisplay(preSelectedBook || null);
        setSelectedLdapNumero('');
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    // Default due date: +15 days (local time to avoid UTC offset shifting the date)
    useEffect(() => {
        if (isOpen && !formData.dueDate) {
            const defaultDate = new Date();
            defaultDate.setDate(defaultDate.getDate() + 15);
            const y = defaultDate.getFullYear();
            const m = String(defaultDate.getMonth() + 1).padStart(2, '0');
            const d = String(defaultDate.getDate()).padStart(2, '0');
            setFormData(prev => ({ ...prev, dueDate: `${y}-${m}-${d}` }));
            setDueDateDisplay(`${d}/${m}/${y}`);
        }
    }, [isOpen]);

    const handleDateInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 8);
        let display = raw;
        if (raw.length > 4) display = `${raw.slice(0, 2)}/${raw.slice(2, 4)}/${raw.slice(4)}`;
        else if (raw.length > 2) display = `${raw.slice(0, 2)}/${raw.slice(2)}`;
        setDueDateDisplay(display);
        if (raw.length === 8) {
            const iso = `${raw.slice(4)}-${raw.slice(2, 4)}-${raw.slice(0, 2)}`;
            setFormData(prev => ({ ...prev, dueDate: iso }));
        } else {
            setFormData(prev => ({ ...prev, dueDate: '' }));
        }
    };

    // Handle pre-selection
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
        // OTIMIZAÇÃO: bg-black/75 em vez de backdrop-blur para performance
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[60] p-4 transition-opacity duration-200">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col transform transition-all">
                
                {/* Header */}
                <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                    <button
                        onClick={handleClose}
                        className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 transition-colors"
                        aria-label={t('common.close')}
                    >
                        <X size={20} />
                    </button>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                            <BookOpen size={24} className="text-white" />
                        </div>
                        <div className="flex-1 pt-1">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                {t('adminPanel.createLoan') || 'Criar Empréstimo'}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                Registar novo empréstimo de recurso
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                    <div className="p-8 space-y-8">
                        
                        {/* 1. Seleção do Livro */}
                        <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                <div className="w-6 h-6 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-xs font-bold">1</div>
                                {t('adminPanel.selectBook') || 'Selecionar Recurso'}
                            </h3>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                    {t('adminPanel.searchBook') || 'Pesquisar Livro'} *
                                </label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                    <input
                                        type="text"
                                        value={bookSearch}
                                        onChange={(e) => {
                                            if (selectedBookDisplay) {
                                                setSelectedBookDisplay(null);
                                                setFormData({ ...formData, resourceId: '' });
                                            }
                                            setBookSearch(e.target.value);
                                        }}
                                        placeholder={selectedBookDisplay ? selectedBookDisplay.titulo : (t('adminPanel.searchBookPlaceholder') || 'Digite título ou autor...')}
                                        className={`w-full pl-10 pr-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary transition-all ${
                                            selectedBookDisplay 
                                            ? 'border-isla-primary bg-isla-primary/5 text-isla-primary font-medium' 
                                            : 'border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text'
                                        }`}
                                        disabled={!!preSelectedBook}
                                    />
                                    {selectedBookDisplay && !preSelectedBook && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedBookDisplay(null);
                                                setFormData({ ...formData, resourceId: '' });
                                                setBookSearch('');
                                            }}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors"
                                        >
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>

                                {/* Resultados da pesquisa de livros */}
                                {books.length > 0 && !selectedBookDisplay && (
                                    <div className="mt-2 border border-gray-200 dark:border-dark-border rounded-xl bg-white dark:bg-dark-bg-secondary max-h-48 overflow-y-auto shadow-lg z-10 relative">
                                        {books.map((book) => (
                                            <button
                                                key={book.id}
                                                type="button"
                                                onClick={() => {
                                                    setFormData({ ...formData, resourceId: book.id.toString() });
                                                    setSelectedBookDisplay(book);
                                                    setBooks([]); // Limpa resultados para fechar dropdown
                                                    setBookSearch(''); // Limpa texto de pesquisa (opcional, visualmente melhor manter placeholder)
                                                }}
                                                className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors border-b border-gray-100 dark:border-dark-border last:border-0"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <BookOpen size={18} className="text-gray-400 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text truncate">
                                                            {book.titulo}
                                                        </p>
                                                        <p className="text-xs text-gray-500 dark:text-dark-text-muted truncate">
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

                        {/* 2. Seleção do Utilizador */}
                        <div className={`bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border transition-opacity ${!formData.resourceId ? 'opacity-50 pointer-events-none' : ''}`}>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                <div className="w-6 h-6 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-xs font-bold">2</div>
                                {t('adminPanel.selectUser') || 'Selecionar Utilizador'}
                            </h3>

                            {/* Alerta de Reservas */}
                            {hasReservations && formData.resourceId && (
                                <div className="mb-4 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800 flex items-start gap-3">
                                    <AlertCircle className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" size={18} />
                                    <div>
                                        <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                                            Fila de Espera Ativa
                                        </p>
                                        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                                            Este livro tem reservas pendentes. Por favor, priorize os utilizadores na lista abaixo.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Lista de Reservas (Prioritária) */}
                            {isLoadingReservations ? (
                                <div className="flex justify-center py-4">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-isla-primary"></div>
                                </div>
                            ) : hasReservations && reservationQueue.length > 0 ? (
                                <div className="mb-4 border border-gray-200 dark:border-dark-border rounded-xl bg-white dark:bg-dark-bg-secondary overflow-hidden">
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary px-4 py-2 border-b border-gray-200 dark:border-dark-border">
                                        <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Reservas Pendentes</span>
                                    </div>
                                    <div className="max-h-48 overflow-y-auto">
                                        {reservationQueue.map((item, index) => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => {
                                                    setFormData({ ...formData, userId: item.user_id.toString() });
                                                    setUserSearch(`${item.user_nome}`);
                                                }}
                                                className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors border-b border-gray-100 dark:border-dark-border last:border-0 flex items-center gap-3 ${
                                                    formData.userId === item.user_id.toString() ? 'bg-isla-primary/10' : ''
                                                }`}
                                            >
                                                <div className="flex items-center justify-center w-6 h-6 bg-isla-primary text-white rounded-full text-xs font-bold flex-shrink-0">
                                                    {index + 1}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                        {item.user_nome}
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                        Reservado em: {new Date(item.data_reserva).toLocaleDateString('pt-PT')}
                                                    </p>
                                                </div>
                                                {formData.userId === item.user_id.toString() && <Check size={16} className="text-isla-primary" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : null}

                            {/* Pesquisa Geral de Utilizadores */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                    {t('adminPanel.searchUser') || 'Pesquisar Outro Utilizador'} *
                                </label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                    <input
                                        type="text"
                                        value={userSearch}
                                        onChange={(e) => {
                                            setUserSearch(e.target.value);
                                            if (e.target.value === '' && !hasReservations) {
                                                setFormData({ ...formData, userId: '' });
                                                setSelectedLdapNumero('');
                                            }
                                        }}
                                        placeholder={t('adminPanel.searchUserPlaceholder') || 'Digite nome, email ou número...'}
                                        className={`w-full pl-10 pr-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary transition-all ${
                                            (formData.userId || selectedLdapNumero) && !hasReservations
                                            ? 'border-isla-primary bg-isla-primary/5 text-isla-primary font-medium'
                                            : 'border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text'
                                        }`}
                                    />
                                </div>

                                {/* Resultados de Utilizadores */}
                                {users.length > 0 && (
                                    <div className="mt-2 border border-gray-200 dark:border-dark-border rounded-xl bg-white dark:bg-dark-bg-secondary max-h-48 overflow-y-auto shadow-lg z-10 relative">
                                        {users.map((user, idx) => (
                                            <button
                                                key={user.id ?? `ldap-${user.numero_estudante}-${idx}`}
                                                type="button"
                                                onClick={() => {
                                                    if (user.source === 'ldap') {
                                                        setSelectedLdapNumero(user.numero_estudante || '');
                                                        setFormData({ ...formData, userId: '' });
                                                        setUserSearch(`${user.nome} (${user.numero_estudante})`);
                                                    } else {
                                                        setSelectedLdapNumero('');
                                                        setFormData({ ...formData, userId: user.id!.toString() });
                                                        setUserSearch(`${user.nome} (${user.email})`);
                                                    }
                                                    setUsers([]);
                                                }}
                                                className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors border-b border-gray-100 dark:border-dark-border last:border-0 ${
                                                    (user.source === 'ldap'
                                                        ? selectedLdapNumero === user.numero_estudante
                                                        : formData.userId === user.id?.toString())
                                                        ? 'bg-isla-primary/10' : ''
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <User size={18} className="text-gray-400 flex-shrink-0" />
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text truncate">
                                                                {user.nome}
                                                            </p>
                                                            {user.source === 'ldap' && (
                                                                <span className="flex-shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                                                                    Não Registado
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-gray-500 dark:text-dark-text-muted truncate">
                                                            {user.source === 'ldap'
                                                                ? `${user.numero_estudante} • Será registado no primeiro empréstimo`
                                                                : `${user.email}${user.numero_estudante ? ` • ${user.numero_estudante}` : ''}`}
                                                        </p>
                                                    </div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 3. Detalhes do Empréstimo */}
                        <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                <div className="w-6 h-6 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-xs font-bold">3</div>
                                {t('adminPanel.loanDetails') || 'Detalhes do Empréstimo'}
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('adminPanel.dueDate') || 'Data de Devolução'} *
                                    </label>
                                    <div className="relative">
                                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                        <input
                                            type="text"
                                            id="loan-dueDate"
                                            name="dueDate"
                                            required
                                            value={dueDateDisplay}
                                            onChange={handleDateInput}
                                            placeholder="DD/MM/AAAA"
                                            inputMode="numeric"
                                            maxLength={10}
                                            className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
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
                                        rows={1}
                                        placeholder="Observações..."
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="sticky bottom-0 bg-white dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-dark-border px-8 py-6 flex justify-end space-x-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors"
                            disabled={isSubmitting}
                        >
                            {t('common.cancel') || 'Cancelar'}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || (!formData.userId && !selectedLdapNumero) || !formData.resourceId}
                            className="px-8 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all flex items-center space-x-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>A Criar...</span>
                                </>
                            ) : (
                                <>
                                    <Check size={20} />
                                    <span>{t('adminPanel.createLoan') || 'Criar Empréstimo'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};