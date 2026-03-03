import { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    Search,
    Eye,
    Edit,
    Trash2,
    Plus,
    RefreshCw,
    Book,
    MoreVertical,
    FileText,
    GraduationCap,
    Smartphone
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { AddBookModal } from '../../components/admin/AddBookModal';
import { ViewBookModal } from '../../components/admin/ViewBookModal';
import { EditBookModal } from '../../components/admin/EditBookModal';
import { AddLoanModal } from '../../components/admin/AddLoanModal';
import { ReservationQueueModal } from '../../components/admin/ReservationQueueModal';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { Input, CustomSelect } from '../../components/primitives';
import { useToast } from '../../hooks/useToast';

interface AdminOutletContext {
    user: any;
    announce: (message: string) => void;
}

interface BookItem {
    id: number;
    codigo?: string;
    tipo: string;
    titulo: string;
    subtitulo?: string;
    resumo?: string;
    isbn?: string;
    ano?: number;
    edicao?: string;
    idioma?: string;
    paginas?: number;
    editora?: string;
    imagens?: string;
    autores?: string;
    categorias?: string;
    disponibilidade_status: string;
    stock?: number;
    created_at: string;
    condicao?: string;
    notas_condicao?: string;
}

export default function BooksPage() {
    const { announce } = useOutletContext<AdminOutletContext>();
    const { t } = useLanguage();
    const toast = useToast();
    
    // Books state
    const [books, setBooks] = useState<BookItem[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    
    // Dropdown State
    const [openMenuBookId, setOpenMenuBookId] = useState<number | null>(null);

    // Modal state
    const [showAddBookModal, setShowAddBookModal] = useState(false);
    const [showEditBookModal, setShowEditBookModal] = useState(false);
    const [showViewBookModal, setShowViewBookModal] = useState(false);
    const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
    const [showAddLoanModal, setShowAddLoanModal] = useState(false);
    const [isReservationQueueOpen, setIsReservationQueueOpen] = useState(false);
    const [selectedBookForQueue, setSelectedBookForQueue] = useState<{ id: number; title: string } | null>(null);
    
    // Confirmation modal
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [bookToDelete, setBookToDelete] = useState<number | null>(null);
    const [isDeleteLoading, setIsDeleteLoading] = useState(false);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const fetchBooks = async (page = 1, search = '', type = '') => {
        try {
            setIsLoading(true);

            const params = new URLSearchParams({ page: page.toString(), limit: '10' });
            if (search) params.append('search', search);
            if (type) params.append('type', type);

            const response = await fetch(`${API_BASE_URL}/books?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (!response.ok) throw new Error('Failed to fetch books');

            const data = await response.json();
            setBooks(data.data);
            setTotalPages(Math.ceil(data.pagination.total / 10));
        } catch (error) {
            console.error('Books fetch error:', error);
            announce(t('adminPanel.errorLoadingBooks') || 'Erro ao carregar livros');
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenEditBookModal = (book: BookItem) => {
        setSelectedBook(book);
        setShowViewBookModal(false);
        setShowEditBookModal(true);
    };

    const handleOpenCreateLoanModal = (book: BookItem) => {
        setSelectedBook(book);
        setShowViewBookModal(false);
        setShowAddLoanModal(true);
    };

    const handleOpenReturnModal = () => {
        setShowViewBookModal(false);
        toast.info(t('viewBook.returnNotImplemented') || 'Funcionalidade de devolução em desenvolvimento');
    };

    const handleRemoveBook = async (bookId: number) => {
        setBookToDelete(bookId);
        setShowDeleteConfirm(true);
    };

    const handleConfirmDelete = async () => {
        if (!bookToDelete) return;
        
        setIsDeleteLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/books/${bookToDelete}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao abater recurso');
            }

            setBooks(books.filter(b => b.id !== bookToDelete));
            toast.success('Recurso abatido com sucesso');
            setShowDeleteConfirm(false);
            setBookToDelete(null);
            setOpenMenuBookId(null);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Erro ao abater recurso';
            toast.error(message);
        } finally {
            setIsDeleteLoading(false);
        }
    };

    useEffect(() => {
        fetchBooks(currentPage, debouncedSearchTerm, filterType);
    }, [currentPage, debouncedSearchTerm, filterType]);

    // Helper para ícone do tipo
    const getTypeIcon = (type: string) => {
        switch(type) {
            case 'article': return <FileText size={14} />;
            case 'thesis': return <GraduationCap size={14} />;
            case 'ebook': return <Smartphone size={14} />;
            default: return <Book size={14} />;
        }
    };

    // Build type filter options for CustomSelect
    const typeFilterOptions = useMemo(() => [
        { value: '', label: t('adminPanel.allTypes') || 'Todos os Tipos' },
        { value: 'book', label: t('resourceType.book') || 'Livro', icon: <Book size={14} /> },
        { value: 'article', label: t('resourceType.article') || 'Artigo', icon: <FileText size={14} /> },
        { value: 'thesis', label: t('resourceType.thesis') || 'Tese', icon: <GraduationCap size={14} /> },
        { value: 'ebook', label: t('resourceType.ebook') || 'E-book', icon: <Smartphone size={14} /> }
    ], [t]);

    return (
        <>
            <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                    {t('adminPanel.books') || 'Recursos'}
                </h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-dark-text-muted">
                    {t('adminPanel.booksDescription') || 'Gerir recursos da biblioteca'}
                </p>
            </div>

            {/* Search and Filters */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 sm:p-6">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between space-y-3 md:space-y-0 gap-3 md:gap-4">
                    <div className="flex-1 max-w-md w-full">
                        <Input
                            id="search-books"
                            label={t('adminPanel.searchBooks') || 'Pesquisar recursos'}
                            placeholder={t('adminPanel.searchBooks') || 'Pesquisar por título, autor, ISBN...'}
                            type="search"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                            leftIcon={<Search size={16} />}
                            showLabel={false}
                            variant="white"
                        />
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 w-full md:w-auto">
                        <div className="flex-1 md:flex-none min-w-[140px] sm:min-w-[180px]">
                            <CustomSelect
                                id="filter-type"
                                label={t('common.type') || 'Tipo'}
                                value={filterType}
                                options={typeFilterOptions}
                                onChange={(value) => {
                                    setFilterType(value);
                                    setCurrentPage(1);
                                }}
                                showLabel={false}
                            />
                        </div>

                        <button
                            onClick={() => fetchBooks(currentPage, debouncedSearchTerm, filterType)}
                            disabled={isLoading}
                            className="p-2 h-[44px] min-h-[44px] bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors flex-shrink-0 flex items-center justify-center"
                            aria-label="Refresh"
                        >
                            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                        </button>

                        <button
                            onClick={() => setShowAddBookModal(true)}
                            className="flex items-center justify-center space-x-2 px-4 h-[44px] min-h-[44px] bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors text-sm shadow-sm flex-shrink-0"
                        >
                            <Plus size={20} />
                            <span className="hidden sm:inline">{t('adminPanel.addBook') || 'Adicionar Livro'}</span>
                            <span className="sm:hidden">Novo</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Books Table */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-visible">
                <div className="overflow-x-auto min-h-[400px]">
                    <table className="min-w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-dark-bg-tertiary">
                            <tr>
                                {/* PADDING: px-3 no mobile, px-6 no desktop (como preferes) */}
                                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                    {t('type.book') || 'Recurso'}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden lg:table-cell">
                                    {t('common.type') || 'Tipo'}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden md:table-cell">
                                    {t('common.authors') || 'Autores'}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden lg:table-cell">
                                    {t('common.year') || 'Ano'}
                                </th>
                                {/* COLUNA STATUS: Escondida no Mobile, Visível no Desktop */}
                                <th className="hidden sm:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                    {t('adminPanel.status')}
                                </th>
                                <th className="px-2 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                    {t('adminPanel.actions') || 'Ações'}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                            {books.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-dark-text-muted">
                                        {isLoading ? (t('common.loading') || 'A carregar...') : (t('adminPanel.noBooksFound') || 'Nenhum recurso encontrado')}
                                    </td>
                                </tr>
                            ) : (
                                books.map((book, index) => {
                                    // Dropdown direction logic
                                    const isLastRows = index >= books.length - 2 && books.length > 2;

                                    return (
                                        <tr key={book.id} className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors">
                                            {/* Coluna Imagem + Título: px-3 mobile, px-6 desktop */}
                                            <td className="px-3 sm:px-6 py-4">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-16 w-12 bg-gray-100 dark:bg-gray-800 rounded shadow-sm overflow-hidden flex items-center justify-center">
                                                    {(() => {
                                                        let imageUrl: string | null = null;
                                                        if (book.imagens) {
                                                            try {
                                                                const parsed = JSON.parse(book.imagens);
                                                                if (Array.isArray(parsed) && parsed.length > 0) imageUrl = parsed[0];
                                                            } catch {
                                                                if (Array.isArray(book.imagens) && book.imagens.length > 0) imageUrl = book.imagens[0];
                                                                else if (typeof book.imagens === 'string') {
                                                                    const imageArray = book.imagens.split(',').map((img) => img.trim());
                                                                    if (imageArray.length > 0) imageUrl = imageArray[0];
                                                                }
                                                            }
                                                        }
                                                        return imageUrl ? (
                                                            <img src={imageUrl} alt={book.titulo} className="h-full w-full object-cover" />
                                                        ) : (
                                                            <Book size={20} className="text-gray-400" />
                                                        );
                                                    })()}
                                                    </div>
                                                    
                                                    {/* INFO DO LIVRO */}
                                                    <div className="ml-4">
                                                        <div className="text-sm font-medium text-gray-900 dark:text-dark-text line-clamp-2" title={book.titulo}>
                                                            {book.titulo}
                                                        </div>
                                                        <div className="text-xs text-gray-500 dark:text-dark-text-muted mt-0.5 font-mono">
                                                            {book.codigo || `ID: ${book.id}`}
                                                        </div>
                                                        {book.isbn && (
                                                            <div className="text-xs text-gray-400 dark:text-dark-text-muted">
                                                                ISBN: {book.isbn}
                                                            </div>
                                                        )}

                                                        {/* STATUS MOBILE ONLY: Otimizado para aparecer aqui apenas no mobile */}
                                                        <div className="mt-2 flex items-center sm:hidden">
                                                            <span className={`h-2 w-2 rounded-full mr-1.5 ${
                                                                book.stock && book.stock > 0 ? 'bg-green-500' : 'bg-red-500'
                                                            }`}></span>
                                                            <span className={`text-xs font-medium ${
                                                                book.stock && book.stock > 0
                                                                ? 'text-gray-700 dark:text-gray-300'
                                                                : 'text-red-600 dark:text-red-400'
                                                            }`}>
                                                                {book.stock && book.stock > 0 ? t('adminPanel.available') : t('adminPanel.unavailable')}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                                                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-dark-text bg-gray-100 dark:bg-dark-bg-tertiary px-2.5 py-1 rounded-full w-fit">
                                                    {getTypeIcon(book.tipo)}
                                                    <span className="capitalize">{
                                                        book.tipo === 'book' ? t('resourceType.book') :
                                                        book.tipo === 'article' ? t('resourceType.article') :
                                                        book.tipo === 'thesis' ? t('resourceType.thesis') :
                                                        book.tipo === 'ebook' ? t('resourceType.ebook') : book.tipo
                                                    }</span>
                                                </div>
                                            </td>
                                            
                                            <td className="px-6 py-4 hidden md:table-cell">
                                                <div className="text-sm text-gray-900 dark:text-dark-text line-clamp-2">
                                                    {book.autores || '-'}
                                                </div>
                                            </td>
                                            
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-dark-text-muted hidden lg:table-cell">
                                                {book.ano || '-'}
                                            </td>
                                            
                                            {/* COLUNA STATUS DESKTOP: Escondida no Mobile (sm:table-cell) */}
                                            <td className="hidden sm:table-cell px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <span className={`h-2.5 w-2.5 rounded-full mr-2 ${
                                                        book.stock && book.stock > 0 ? 'bg-green-500' : 'bg-red-500'
                                                    }`}></span>
                                                    <span className={`text-sm font-medium ${
                                                        book.stock && book.stock > 0
                                                        ? 'text-gray-700 dark:text-gray-300'
                                                        : 'text-red-600 dark:text-red-400'
                                                    }`}>
                                                        {book.stock && book.stock > 0 ? `${t('adminPanel.available')} (${book.stock})` : t('adminPanel.unavailable')}
                                                    </span>
                                                </div>
                                            </td>
                                            
                                            <td className="px-2 sm:px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="relative inline-block text-left">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setOpenMenuBookId(openMenuBookId === book.id ? null : book.id);
                                                        }}
                                                        className={`p-2 rounded-full transition-colors ${
                                                            openMenuBookId === book.id 
                                                            ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300' 
                                                            : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                                        }`}
                                                    >
                                                        <MoreVertical size={20} />
                                                    </button>

                                                    {openMenuBookId === book.id && (
                                                        <>
                                                            <div 
                                                                className="fixed inset-0 z-10 cursor-default" 
                                                                onClick={() => setOpenMenuBookId(null)} 
                                                            />
                                                            <div className={`absolute right-0 z-50 w-48 bg-white dark:bg-dark-bg-tertiary rounded-lg shadow-lg ring-1 ring-black ring-opacity-5 dark:ring-white dark:ring-opacity-10 overflow-hidden animate-in fade-in zoom-in-95 duration-100 ${
                                                                isLastRows ? 'bottom-full mb-2 origin-bottom-right' : 'top-full mt-2 origin-top-right'
                                                            }`}>
                                                                <div className="py-1">
                                                                    <button
                                                                        onClick={() => {
                                                                            setOpenMenuBookId(null);
                                                                            setSelectedBook(book);
                                                                            setShowViewBookModal(true);
                                                                        }}
                                                                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-bg-secondary flex items-center gap-2"
                                                                    >
                                                                        <Eye size={16} className="text-gray-400" />
                                                                        {t('adminPanel.viewDetails')}
                                                                    </button>
                                                                    
                                                                    <button
                                                                        onClick={() => {
                                                                            setOpenMenuBookId(null);
                                                                            setSelectedBook(book);
                                                                            setShowEditBookModal(true);
                                                                        }}
                                                                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-bg-secondary flex items-center gap-2"
                                                                    >
                                                                        <Edit size={16} className="text-gray-400" />
                                                                        {t('adminPanel.edit')}
                                                                    </button>

                                                                    <div className="border-t border-gray-100 dark:border-dark-border my-1"></div>

                                                                    <button
                                                                        onClick={() => handleRemoveBook(book.id)}
                                                                        className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 flex items-center gap-2"
                                                                    >
                                                                        <Trash2 size={16} />
                                                                        {t('adminPanel.deleteResource')}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-border">
                        <div className="flex items-center justify-between">
                            <div className="text-sm text-gray-500 dark:text-dark-text-muted">
                                {t('adminPanel.page')} {currentPage} {t('adminPanel.of')} {totalPages}
                            </div>
                            <div className="flex space-x-2">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                    disabled={currentPage === 1}
                                    className="px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                                >
                                    {t('adminPanel.previous') || 'Anterior'}
                                </button>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                    disabled={currentPage === totalPages}
                                    className="px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                                >
                                    {t('adminPanel.next') || 'Seguinte'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>

        {/* Modals - Outside space-y-6 to prevent inherited spacing */}
        <AddBookModal
            isOpen={showAddBookModal}
            onClose={() => setShowAddBookModal(false)}
            onSuccess={() => {
                setShowAddBookModal(false);
                fetchBooks(currentPage, debouncedSearchTerm, filterType);
            }}
            announce={announce}
        />

        <ViewBookModal
            isOpen={showViewBookModal}
            onClose={() => {
                setShowViewBookModal(false);
                setSelectedBook(null);
            }}
            book={selectedBook}
            onOpenEditBookModal={handleOpenEditBookModal}
            onOpenCreateLoanModal={handleOpenCreateLoanModal}
            onOpenReturnModal={handleOpenReturnModal}
            onRemoveBook={handleRemoveBook}
        />

        <EditBookModal
            isOpen={showEditBookModal}
            onClose={() => {
                setShowEditBookModal(false);
                setSelectedBook(null);
            }}
            onSuccess={() => {
                setShowEditBookModal(false);
                setSelectedBook(null);
                fetchBooks(currentPage, debouncedSearchTerm, filterType);
            }}
            announce={announce}
            book={selectedBook}
        />

        <AddLoanModal
            isOpen={showAddLoanModal}
            onClose={() => {
                setShowAddLoanModal(false);
                setSelectedBook(null);
            }}
            onSuccess={() => {
                setShowAddLoanModal(false);
                setSelectedBook(null);
                fetchBooks(currentPage, debouncedSearchTerm, filterType);
            }}
            announce={announce}
            preSelectedBook={selectedBook}
        />

        <ReservationQueueModal
            isOpen={isReservationQueueOpen}
            onClose={() => {
                setIsReservationQueueOpen(false);
                setSelectedBookForQueue(null);
            }}
            bookId={selectedBookForQueue?.id || null}
            bookTitle={selectedBookForQueue?.title}
        />

        <ConfirmationModal
            isOpen={showDeleteConfirm}
            title={t('adminPanel.deleteResource')}
            message={t('adminPanel.deleteResourceConfirm')}
            confirmText={t('common.delete')}
            cancelText={t('common.cancel')}
            isDangerous={true}
            isLoading={isDeleteLoading}
            onConfirm={handleConfirmDelete}
            onCancel={() => {
                setShowDeleteConfirm(false);
                setBookToDelete(null);
            }}
        />
        </>
    );
}