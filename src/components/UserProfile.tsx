import React from 'react';
import { User, Book, Clock, Star, Download } from 'lucide-react';

interface UserProfileProps {
  user: any;
  announce: (message: string) => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({ user, announce }) => {
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <nav aria-label="Breadcrumb" className="breadcrumb mb-6">
          <ol className="flex items-center space-x-2 text-sm">
            <li><a href="#" className="text-isla-primary hover:text-isla-accent transition-colors">Início</a></li>
            <li aria-hidden="true" className="text-gray-400">/</li>
            <li aria-current="page" className="text-gray-600 dark:text-dark-text-secondary">Meus Empréstimos</li>
          </ol>
        </nav>

        <div className="text-center bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-12">
          <User size={64} className="mx-auto text-gray-400 dark:text-dark-text-muted mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-4">Área do Utilizador</h2>
          <p className="text-gray-600 dark:text-dark-text-secondary mb-6">
            Faça login para aceder ao seu perfil e empréstimos.
          </p>
          <button className="px-6 py-3 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary">
            Fazer Login
          </button>
        </div>
      </div>
    );
  }

  const loans = [
    {
      id: 1,
      title: "Gestão Estratégica em Turismo",
      author: "Silva, M.",
      dueDate: "2024-02-15",
      renewable: true,
      status: "active"
    },
    {
      id: 2,
      title: "Inovação Digital",
      author: "Costa, J.",
      dueDate: "2024-02-20",
      renewable: false,
      status: "due_soon"
    },
    {
      id: 3,
      title: "Marketing Digital: Estratégias Avançadas",
      author: "Pereira, A.",
      dueDate: "2024-02-25",
      renewable: true,
      status: "active"
    }
  ];

  const reservations = [
    {
      id: 1,
      title: "Inteligência Artificial na Educação",
      author: "Oliveira, S.",
      position: 2,
      estimatedDate: "2024-02-10"
    }
  ];

  const favorites = [
    "Sustentabilidade Empresarial",
    "Blockchain Applications",
    "Turismo Sustentável"
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20';
      case 'due_soon': return 'text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-900/20';
      case 'overdue': return 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20';
      default: return 'text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Ativo';
      case 'due_soon': return 'Vence em breve';
      case 'overdue': return 'Em atraso';
      default: return 'Desconhecido';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <nav aria-label="Breadcrumb" className="breadcrumb mb-6">
        <ol className="flex items-center space-x-2 text-sm">
          <li><a href="#" className="text-isla-primary hover:text-isla-accent transition-colors">Início</a></li>
          <li aria-hidden="true" className="text-gray-400">/</li>
          <li aria-current="page" className="text-gray-600 dark:text-dark-text-secondary">Meus Empréstimos</li>
        </ol>
      </nav>

      <div className="max-w-6xl mx-auto">
        {/* User Info Card */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6 mb-6">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-isla-primary rounded-full flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">{user.name}</h1>
              <p className="text-gray-600 dark:text-dark-text-secondary">{user.type}</p>
              <p className="text-sm text-gray-500 dark:text-dark-text-muted">Membro desde 2023</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Book size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{loans.length}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">Empréstimos Ativos</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Clock size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{reservations.length}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">Reservas Pendentes</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Star size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{favorites.length}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">Favoritos</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Download size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">24</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">Downloads</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Loans Section */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">Meus Empréstimos</h2>

              {loans.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary">Não tem empréstimos ativos.</p>
              ) : (
                <div className="space-y-4">
                  {loans.map((loan) => (
                    <div key={loan.id} className="border border-gray-200 dark:border-dark-border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-dark-text">{loan.title}</h3>
                          <p className="text-sm text-gray-600 dark:text-dark-text-secondary">por {loan.author}</p>
                          <div className="flex items-center space-x-4 mt-2">
                            <p className="text-sm text-gray-500 dark:text-dark-text-muted">
                              Devolução: {new Date(loan.dueDate).toLocaleDateString('pt-PT')}
                            </p>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(loan.status)}`}>
                              {getStatusText(loan.status)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          {loan.renewable && (
                            <button className="px-3 py-1 text-sm bg-isla-primary text-white rounded hover:bg-isla-primary-dark focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors">
                              Renovar
                            </button>
                          )}
                          <button
                            className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                            aria-label={`Descarregar ${loan.title}`}
                          >
                            <Download size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Reservations */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Reservas</h2>
              {reservations.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">Não tem reservas pendentes.</p>
              ) : (
                <div className="space-y-3">
                  {reservations.map((reservation) => (
                    <div key={reservation.id} className="border border-gray-200 dark:border-dark-border rounded-lg p-3">
                      <h3 className="font-medium text-gray-900 dark:text-dark-text text-sm">{reservation.title}</h3>
                      <p className="text-xs text-gray-600 dark:text-dark-text-secondary">por {reservation.author}</p>
                      <div className="mt-2 text-xs text-gray-500 dark:text-dark-text-muted">
                        <p>Posição na fila: {reservation.position}</p>
                        <p>Disponível em: {new Date(reservation.estimatedDate).toLocaleDateString('pt-PT')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Favorites */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Favoritos Recentes</h2>
              {favorites.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">Ainda não tem favoritos.</p>
              ) : (
                <div className="space-y-2">
                  {favorites.map((favorite, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Star size={14} className="text-isla-accent flex-shrink-0" />
                      <span className="text-sm text-gray-600 dark:text-dark-text-secondary">{favorite}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">Ações Rápidas</h2>
              <div className="space-y-2">
                <button className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors">
                  Histórico de Empréstimos
                </button>
                <button className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors">
                  Configurações da Conta
                </button>
                <button className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors">
                  Contactar Biblioteca
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};