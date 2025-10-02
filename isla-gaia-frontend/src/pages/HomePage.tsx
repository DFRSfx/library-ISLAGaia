import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { booksService, Book } from '../services/books';
import { loansService, Loan } from '../services/loans';
import { reservationsService, Reservation } from '../services/reservations';
import { BookOpen, Calendar, Clock, Search, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [userLoans, setUserLoans] = useState<Loan[]>([]);
  const [userReservations, setUserReservations] = useState<Reservation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Load recent books
      const booksResponse = await booksService.getBooks({}, { limit: 6 });
      setRecentBooks(booksResponse.data);

      // Load user-specific data if user is student or teacher
      if (user && ['STUDENT', 'TEACHER'].includes(user.role)) {
        const [loans, reservations] = await Promise.all([
          loansService.getUserLoans(user.id),
          reservationsService.getUserReservations(user.id)
        ]);
        
        setUserLoans(loans.filter(loan => loan.estado === 'activo'));
        setUserReservations(reservations.filter(res => res.estado === 'pendente'));
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Erro ao carregar dados do dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/catalog?search=${encodeURIComponent(searchQuery)}`;
    }
  };

  const getWelcomeMessage = () => {
    const roleMessages = {
      ADMIN: 'Bem-vindo ao painel de administração',
      LIBRARIAN: 'Bem-vindo ao sistema de gestão da biblioteca',
      TEACHER: 'Bem-vindo à biblioteca digital',
      STUDENT: 'Bem-vindo à biblioteca digital'
    };
    return roleMessages[user?.role as keyof typeof roleMessages] || 'Bem-vindo';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {getWelcomeMessage()}, {user?.nome}!
        </h1>
        <p className="text-gray-600">
          Explore o catálogo, gerencie seus empréstimos e descubra novos recursos.
        </p>
      </div>

      {/* Search Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Pesquisa Rápida</h2>
        <form onSubmit={handleSearch} className="flex space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Pesquisar livros, autores, categorias..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Pesquisar
          </button>
        </form>
      </div>

      {/* User Dashboard Cards */}
      {user && ['STUDENT', 'TEACHER'].includes(user.role) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Active Loans */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Empréstimos Ativos</h3>
              <Calendar className="h-5 w-5 text-blue-600" />
            </div>
            {userLoans.length > 0 ? (
              <div className="space-y-3">
                {userLoans.slice(0, 3).map((loan) => (
                  <div key={loan.id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <div>
                      <p className="font-medium text-sm">{loan.book_title}</p>
                      <p className="text-xs text-gray-500">
                        Devolução: {new Date(loan.data_fim_prevista).toLocaleDateString('pt-PT')}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded ${
                      new Date(loan.data_fim_prevista) < new Date() 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {new Date(loan.data_fim_prevista) < new Date() ? 'Atrasado' : 'Ativo'}
                    </span>
                  </div>
                ))}
                <Link 
                  to="/my-loans" 
                  className="block text-center text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Ver todos os empréstimos
                </Link>
              </div>
            ) : (
              <p className="text-gray-500 text-sm">Nenhum empréstimo ativo</p>
            )}
          </div>

          {/* Active Reservations */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Reservas Pendentes</h3>
              <Clock className="h-5 w-5 text-orange-600" />
            </div>
            {userReservations.length > 0 ? (
              <div className="space-y-3">
                {userReservations.slice(0, 3).map((reservation) => (
                  <div key={reservation.id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <div>
                      <p className="font-medium text-sm">{reservation.book_title}</p>
                      <p className="text-xs text-gray-500">
                        Reservado em: {new Date(reservation.data_reserva).toLocaleDateString('pt-PT')}
                      </p>
                    </div>
                    <span className="px-2 py-1 text-xs rounded bg-orange-100 text-orange-800">
                      Pendente
                    </span>
                  </div>
                ))}
                <Link 
                  to="/my-reservations" 
                  className="block text-center text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Ver todas as reservas
                </Link>
              </div>
            ) : (
              <p className="text-gray-500 text-sm">Nenhuma reserva pendente</p>
            )}
          </div>
        </div>
      )}

      {/* Recent Books */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Livros Recentes</h2>
          <Link 
            to="/catalog" 
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Ver catálogo completo
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentBooks.map((book) => (
            <div key={book.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <BookOpen className="h-8 w-8 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-gray-900 truncate">
                    {book.titulo}
                  </h3>
                  <p className="text-sm text-gray-500 truncate">
                    {book.authors}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {book.ano} • {book.editora}
                  </p>
                  <div className="mt-2">
                    <span className={`inline-flex px-2 py-1 text-xs rounded ${
                      book.disponibilidade_status === 'disponivel'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {book.disponibilidade_status === 'disponivel' ? 'Disponível' : 'Indisponível'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Ações Rápidas</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/catalog"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <BookOpen className="h-6 w-6 text-blue-600 mr-3" />
            <span className="font-medium">Explorar Catálogo</span>
          </Link>
          
          {user && ['STUDENT', 'TEACHER'].includes(user.role) && (
            <Link
              to="/my-loans"
              className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Calendar className="h-6 w-6 text-green-600 mr-3" />
              <span className="font-medium">Meus Empréstimos</span>
            </Link>
          )}
          
          {user && ['LIBRARIAN', 'ADMIN'].includes(user.role) && (
            <Link
              to="/reports"
              className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <TrendingUp className="h-6 w-6 text-purple-600 mr-3" />
              <span className="font-medium">Relatórios</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};