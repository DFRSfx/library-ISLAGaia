import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { booksService, Book, BookFilters } from '../services/books';
import { reservationsService } from '../services/reservations';
import { useAuth } from '../contexts/AuthContext';
import { 
  Search, 
  Filter, 
  BookOpen, 
  Calendar, 
  ChevronLeft, 
  ChevronRight,
  Download,
  Eye
} from 'lucide-react';
import toast from 'react-hot-toast';

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });
  
  const [filters, setFilters] = useState<BookFilters>({
    search: searchParams.get('search') || '',
    tipo: searchParams.get('tipo') || '',
    idioma: searchParams.get('idioma') || '',
    disponivel: searchParams.get('disponivel') === 'true' || false
  });
  
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadBooks();
  }, [pagination.page, filters]);

  const loadBooks = async () => {
    try {
      setIsLoading(true);
      const response = await booksService.getBooks(filters, {
        page: pagination.page,
        limit: pagination.limit
      });
      
      setBooks(response.data);
      setPagination(prev => ({
        ...prev,
        total: response.pagination.total,
        totalPages: response.pagination.totalPages
      }));
    } catch (error) {
      console.error('Error loading books:', error);
      toast.error('Erro ao carregar livros');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    updateSearchParams();
  };

  const handleFilterChange = (key: keyof BookFilters, value: string | boolean) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const updateSearchParams = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value.toString());
      }
    });
    setSearchParams(params);
  };

  const handleReserve = async (bookId: number) => {
    if (!user) {
      toast.error('Faça login para reservar livros');
      return;
    }

    try {
      await reservationsService.createReservation({ book_id: bookId });
      toast.success('Reserva criada com sucesso!');
      loadBooks(); // Reload to update availability
    } catch (error: any) {
      console.error('Error creating reservation:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar reserva');
    }
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      disponivel: { bg: 'bg-green-100', text: 'text-green-800', label: 'Disponível' },
      emprestado: { bg: 'bg-red-100', text: 'text-red-800', label: 'Emprestado' },
      reservado: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Reservado' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.disponivel;
    return (
      <span className={`inline-flex px-2 py-1 text-xs rounded ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const canReserve = (book: Book) => {
    return user && 
           ['STUDENT', 'TEACHER'].includes(user.role) && 
           book.disponibilidade_status !== 'disponivel' &&
           book.available_copies === 0;
  };

  const canBorrow = (book: Book) => {
    return user && 
           ['STUDENT', 'TEACHER'].includes(user.role) && 
           book.disponibilidade_status === 'disponivel' &&
           book.available_copies > 0;
  };

  if (isLoading && books.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Catálogo da Biblioteca</h1>
        
        {/* Search Form */}
        <form onSubmit={handleSearch} className="flex space-x-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Pesquisar por título, autor, ISBN..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Pesquisar
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <Filter className="h-5 w-5" />
          </button>
        </form>

        {/* Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                value={filters.tipo}
                onChange={(e) => handleFilterChange('tipo', e.target.value)}
              >
                <option value="">Todos</option>
                <option value="book">Livro</option>
                <option value="ebook">E-book</option>
                <option value="article">Artigo</option>
                <option value="thesis">Tese</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Idioma</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                value={filters.idioma}
                onChange={(e) => handleFilterChange('idioma', e.target.value)}
              >
                <option value="">Todos</option>
                <option value="portuguese">Português</option>
                <option value="english">Inglês</option>
                <option value="spanish">Espanhol</option>
                <option value="french">Francês</option>
              </select>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="disponivel"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                checked={filters.disponivel}
                onChange={(e) => handleFilterChange('disponivel', e.target.checked)}
              />
              <label htmlFor="disponivel" className="ml-2 block text-sm text-gray-900">
                Apenas disponíveis
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">
              {pagination.total} livros encontrados
            </h2>
            <div className="text-sm text-gray-500">
              Página {pagination.page} de {pagination.totalPages}
            </div>
          </div>
        </div>

        {books.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {books.map((book) => (
              <div key={book.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <BookOpen className="h-12 w-12 text-blue-600" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {book.titulo}
                        </h3>
                        {book.subtitulo && (
                          <p className="text-sm text-gray-600 mt-1">{book.subtitulo}</p>
                        )}
                        
                        <div className="mt-2 space-y-1">
                          <p className="text-sm text-gray-600">
                            <span className="font-medium">Autor(es):</span> {book.authors}
                          </p>
                          <p className="text-sm text-gray-600">
                            <span className="font-medium">Editora:</span> {book.editora} ({book.ano})
                          </p>
                          {book.isbn && (
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">ISBN:</span> {book.isbn}
                            </p>
                          )}
                          <p className="text-sm text-gray-600">
                            <span className="font-medium">Categorias:</span> {book.categories}
                          </p>
                        </div>
                        
                        {book.resumo && (
                          <p className="mt-3 text-sm text-gray-700 line-clamp-3">
                            {book.resumo}
                          </p>
                        )}
                      </div>
                      
                      <div className="flex-shrink-0 ml-4">
                        <div className="text-right space-y-2">
                          {getStatusBadge(book.disponibilidade_status)}
                          
                          <div className="text-sm text-gray-500">
                            {book.available_copies} de {book.total_copies} disponíveis
                          </div>
                          
                          <div className="space-y-2">
                            {canBorrow(book) && (
                              <button
                                onClick={() => handleReserve(book.id)}
                                className="w-full px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                              >
                                <Calendar className="h-4 w-4 inline mr-1" />
                                Emprestar
                              </button>
                            )}
                            
                            {canReserve(book) && (
                              <button
                                onClick={() => handleReserve(book.id)}
                                className="w-full px-3 py-1 bg-orange-600 text-white text-sm rounded hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
                              >
                                <Calendar className="h-4 w-4 inline mr-1" />
                                Reservar
                              </button>
                            )}
                            
                            {book.digital_only && book.ficheiro_url && (
                              <button className="w-full px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                                <Download className="h-4 w-4 inline mr-1" />
                                Download
                              </button>
                            )}
                            
                            <button className="w-full px-3 py-1 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500">
                              <Eye className="h-4 w-4 inline mr-1" />
                              Detalhes
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center">
            <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum livro encontrado</h3>
            <p className="mt-1 text-sm text-gray-500">
              Tente ajustar os filtros de pesquisa.
            </p>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Mostrando {((pagination.page - 1) * pagination.limit) + 1} a{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)} de{' '}
                {pagination.total} resultados
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`px-3 py-1 border rounded text-sm ${
                        page === pagination.page
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};