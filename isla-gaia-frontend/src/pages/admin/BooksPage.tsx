import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    BookOpen,
    Search,
    Eye,
    Edit,
    Trash2,
    Plus,
    Calendar,
    Clock,
    RefreshCw,
    Book
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { AddBookModal } from '../../components/admin/AddBookModal';
import { ViewBookModal } from '../../components/admin/ViewBookModal';
import { EditBookModal } from '../../components/admin/EditBookModal';
import { AddLoanModal } from '../../components/admin/AddLoanModal';
import { ReservationQueueModal } from '../../components/admin/ReservationQueueModal';
import toast from 'react-hot-toast';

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
    const { user, announce } = useOutletContext<AdminOutletContext>();
    const { t } = useLanguage();
    
    // Books state
    const [books, setBooks] = useState<BookItem[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [showLoading, setShowLoading] = useState(false);
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    
    // Modal state
    const [showAddBookModal, setShowAddBookModal] = useState(false);
    const [showEditBookModal, setShowEditBookModal] = useState(false);
    const [showViewBookModal, setShowViewBookModal] = useState(false);
    const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
    const [showAddLoanModal, setShowAddLoanModal] = useState(false);
    const [isReservationQueueOpen, setIsReservationQueueOpen] = useState(false);
    const [selectedBookForQueue, setSelectedBookForQueue] = useState<{ id: number; title: string } | null>(null);
    const [booksWithReservations, setBooksWithReservations] = useState<any[]>([]);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Generates authentication headers for API requests.
     */
    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    /**
     * Debounce search term to avoid too many API calls
     */
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    /**
     * Fetches paginated list of books with optional search and type filtering.
     * Implements delayed loading overlay (shown only if request takes > 500ms).
     * 
     * @param {number} [page=1] - Page number to fetch
     * @param {string} [search=''] - Search term for filtering books
     * @param {string} [type=''] - Book type filter (book, article, thesis, ebook)
     */
    const fetchBooks = async (page = 1, search = '', type = '') => {
        try {
            setIsLoading(true);

            // Only show loading overlay if request takes more than 500ms
            const loadingTimer = setTimeout(() => {
                if (isLoading) {
                    setShowLoading(true);
                }
            }, 500);

            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10'
            });

            if (search) params.append('search', search);
            if (type) params.append('type', type);

            const response = await fetch(`${API_BASE_URL}/books?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            clearTimeout(loadingTimer);

            if (!response.ok) {
                throw new Error('Failed to fetch books');
            }

            const data = await response.json();
            setBooks(data.data);
            setTotalPages(Math.ceil(data.pagination.total / 10));
        } catch (error) {
            console.error('Books fetch error:', error);
            announce(t('adminPanel.errorLoadingBooks') || 'Erro ao carregar livros');
        } finally {
            setIsLoading(false);
            setShowLoading(false);
        }
    };

    /**
     * Fetches books with pending reservations for queue management.
     * 
     * @param {number} [page=1] - Page number to fetch
     */
    const fetchBooksWithReservations = async (page = 1) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '50'
            });

            const response = await fetch(`${API_BASE_URL}/admin/books-with-reservations?${params}`, {
                credentials: 'include',
                headers: getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Failed to fetch books with reservations');
            }

            const data = await response.json();
            setBooksWithReservations(data.data);
            setTotalPages(data.pagination.totalPages);
            setCurrentPage(page);
        } catch (error) {
            console.error('Books with reservations fetch error:', error);
            announce(t('adminPanel.errorLoadingBooks') || 'Erro ao carregar livros com reservas');
        } finally {
            setIsLoading(false);
            setShowLoading(false);
        }
    };

    /**
     * Handle opening edit book modal with selected book
     */
    const handleOpenEditBookModal = (book: BookItem) => {
        setSelectedBook(book);
        setShowViewBookModal(false);
        setShowEditBookModal(true);
    };

    /**
     * Handle opening create loan modal with selected book
     */
    const handleOpenCreateLoanModal = (book: BookItem) => {
        setSelectedBook(book);
        setShowViewBookModal(false);
        setShowAddLoanModal(true);
    };

    /**
     * Handle removing/deleting a book
     */
    const handleRemoveBook = async (bookId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/books/${bookId}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao abater recurso');
            }

            // Refresh the books list
            setBooks(books.filter(b => b.id !== bookId));
            toast.success('Recurso abatido com sucesso');
            announce('Recurso abatido com sucesso');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Erro ao abater recurso';
            toast.error(message);
            announce(`Erro: ${message}`);
            throw error;
        }
    };

    /**
     * Fetch books when component mounts or filters change
     */
    useEffect(() => {
        fetchBooks(currentPage, debouncedSearchTerm, filterType);
    }, [currentPage, debouncedSearchTerm, filterType]);

    return (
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
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
                    <div className="flex-1 max-w-md">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="search"
                                placeholder={t('adminPanel.searchBooks') || 'Pesquisar livros...'}
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            value={filterType}
                            onChange={(e) => {
                                setFilterType(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary text-sm"
                        >
                            <option value="">{t('adminPanel.allTypes') || 'Todos os Tipos'}</option>
                            <option value="book">{t('resourceType.book') || 'Livro'}</option>
                            <option value="article">{t('resourceType.article') || 'Artigo'}</option>
                            <option value="thesis">{t('resourceType.thesis') || 'Tese'}</option>
                            <option value="ebook">{t('resourceType.ebook') || 'E-book'}</option>
                        </select>

                        <button
                            onClick={() => fetchBooks(currentPage, debouncedSearchTerm, filterType)}
                            disabled={isLoading}
                            className="p-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors flex-shrink-0 flex items-center justify-center" 
                            aria-label="Refresh"
                        >
                            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                        </button>

                        <button
                            onClick={() => setShowAddBookModal(true)}
                            className="flex items-center space-x-2 px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors text-sm whitespace-nowrap"
                        >
                            <Plus size={20} />
                            <span className="hidden sm:inline">{t('adminPanel.addBook') || 'Adicionar Livro'}</span>
                            <span className="sm:hidden">{t('adminPanel.actionCreateBook') || 'Adicionar'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Books Table */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.books') || 'Livros'}
                    </h3>
                </div>

                <div className="overflow-x-auto -mx-px">
                    <div className="inline-block min-w-full align-middle">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-dark-bg-tertiary">
                                <tr>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                        {t('type.book') || 'Livro'}
                                    </th>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden xl:table-cell">
                                        Código
                                    </th>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden lg:table-cell">
                                        {t('common.type') || 'Tipo'}
                                    </th>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden md:table-cell">
                                        {t('common.authors') || 'Autores'}
                                    </th>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden lg:table-cell">
                                        {t('common.year') || 'Ano'}
                                    </th>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                        Stock
                                    </th>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider hidden md:table-cell">
                                        {t('common.status') || 'Estado'}
                                    </th>
                                    <th className="px-3 md:px-6 py-2 md:py-3 text-right text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider">
                                        {t('adminPanel.actions') || 'Ações'}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                                {books.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center text-gray-500 dark:text-dark-text-muted">
                                            {isLoading ? (t('common.loading') || 'A carregar...') : (t('adminPanel.noBooksFound') || 'Nenhum livro encontrado')}
                                        </td>
                                    </tr>
                                ) : (
                                    books.map((book) => (
                                        <tr key={book.id} className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary">
                                            <td className="px-3 md:px-6 py-2 md:py-4">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-12 w-10 md:h-16 md:w-12">
                                                    {(() => {
                                                        let imageUrl: string | null = null;

                                                        if (book.imagens) {
                                                        try {
                                                            // If imagens is a JSON string
                                                            const parsed = JSON.parse(book.imagens);
                                                            if (Array.isArray(parsed) && parsed.length > 0) {
                                                            imageUrl = parsed[0];
                                                            }
                                                        } catch {
                                                            // If imagens is already an array
                                                            if (Array.isArray(book.imagens) && book.imagens.length > 0) {
                                                            imageUrl = book.imagens[0];
                                                            }
                                                            // If imagens is a string, use comma-split fallback
                                                            else if (typeof book.imagens === 'string') {
                                                            const imageArray = book.imagens.split(',').map((img) => img.trim());
                                                            if (imageArray.length > 0 && imageArray[0]) {
                                                                imageUrl = imageArray[0];
                                                            }
                                                            }
                                                        }
                                                        }

                                                        return imageUrl ? (
                                                        <img
                                                            src={imageUrl}
                                                            alt={book.titulo}
                                                            className="h-16 w-12 object-cover rounded"
                                                        />
                                                        ) : (
                                                        <div className="h-16 w-12 bg-gray-200 dark:bg-dark-bg-tertiary rounded flex items-center justify-center">
                                                            <Book size={20} className="text-gray-400" />
                                                        </div>
                                                        );
                                                    })()}
                                                    </div>

                                                    <div className="ml-4">
                                                    <div className="text-sm font-medium text-gray-900 dark:text-dark-text line-clamp-2">
                                                        {book.titulo}
                                                    </div>
                                                    {book.subtitulo && (
                                                        <div className="text-xs text-gray-500 dark:text-dark-text-muted line-clamp-1">
                                                        {book.subtitulo}
                                                        </div>
                                                    )}
                                                    {book.isbn && (
                                                        <div className="text-xs text-gray-400 dark:text-dark-text-muted">
                                                        ISBN: {book.isbn}
                                                        </div>
                                                    )}
                                                    </div>
                                                </div>
                                                </td>
                                            <td className="px-6 py-4 whitespace-nowrap hidden xl:table-cell">
                                                <div className="text-sm text-gray-900 dark:text-dark-text">
                                                    {book.codigo || '-'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-dark-bg-tertiary text-gray-800 dark:text-dark-text">
                                                    {book.tipo === 'book' ? t('resourceType.book') || 'Livro' :
                                                     book.tipo === 'article' ? t('resourceType.article') || 'Artigo' :
                                                     book.tipo === 'thesis' ? t('resourceType.thesis') || 'Tese' :
                                                     book.tipo === 'ebook' ? t('resourceType.ebook') || 'E-book' : book.tipo}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 hidden md:table-cell">
                                                <div className="text-sm text-gray-900 dark:text-dark-text line-clamp-2">
                                                    {book.autores || '-'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-dark-text-muted hidden lg:table-cell">
                                                {book.ano || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                    {book.stock !== undefined ? book.stock : 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                    book.stock && book.stock > 0
                                                        ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400'
                                                        : 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400'
                                                }`}>
                                                    {book.stock && book.stock > 0
                                                        ? `${t('common.available') || 'Disponível'} (${book.stock})`
                                                        : (t('common.unavailable') || 'Indisponível')}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                <button
                                                    onClick={() => {
                                                        setSelectedBook(book);
                                                        setShowViewBookModal(true);
                                                    }}
                                                    className="inline-flex items-center px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg rounded-md text-xs font-medium transition-colors"
                                                >
                                                    <Eye size={12} className="mr-1" />
                                                    {t('adminPanel.view') || 'Ver'}
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setSelectedBook(book);
                                                        setShowEditBookModal(true);
                                                    }}
                                                    className="inline-flex items-center px-3 py-1 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg rounded-md text-xs font-medium transition-colors"
                                                >
                                                    <Edit size={12} className="mr-1" />
                                                    {t('common.edit') || 'Editar'}
                                                </button>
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

            {/* Add Book Modal */}
            <AddBookModal
                isOpen={showAddBookModal}
                onClose={() => setShowAddBookModal(false)}
                onSuccess={() => {
                    setShowAddBookModal(false);
                    fetchBooks(currentPage, debouncedSearchTerm, filterType);
                }}
                announce={announce}
            />

            {/* View Book Modal */}
            <ViewBookModal
                isOpen={showViewBookModal}
                onClose={() => {
                    setShowViewBookModal(false);
                    setSelectedBook(null);
                }}
                book={selectedBook}
                onOpenEditBookModal={handleOpenEditBookModal}
                onOpenCreateLoanModal={handleOpenCreateLoanModal}
                onRemoveBook={handleRemoveBook}
            />

            {/* Edit Book Modal */}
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

            {/* Add Loan Modal */}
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

            {/* Reservation Queue Modal */}
            <ReservationQueueModal
                isOpen={isReservationQueueOpen}
                onClose={() => {
                    setIsReservationQueueOpen(false);
                    setSelectedBookForQueue(null);
                }}
                bookId={selectedBookForQueue?.id || null}
                bookTitle={selectedBookForQueue?.title}
            />
        </div>
    );
}
