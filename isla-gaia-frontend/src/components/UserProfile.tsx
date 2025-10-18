import React, { useState, useEffect } from 'react';
import { User, Book, Clock, Star, Download, X } from 'lucide-react';
import { AppBreadcrumb } from './AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';
import { useFavorites } from '../contexts/FavoritesContext';

interface UserProfileProps {
  user: any;
  setUser: (user: any) => void;
  announce: (message: string) => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({ user, setUser, announce }) => {
  const { t } = useLanguage();
  const { favorites, removeFavorite } = useFavorites();
  const [favoriteBooks, setFavoriteBooks] = useState<any[]>([]);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  const handleLogin = () => {
    setUser({ name: 'Maria Silva', type: t('accountType.student') });
    announce(t('message.loginSuccess'));
  };

  // Fetch favorite books details
  useEffect(() => {
    if (user && favorites.length > 0) {
      fetchFavoriteBooks();
    } else {
      setFavoriteBooks([]);
    }
  }, [user, favorites]);

  const fetchFavoriteBooks = async () => {
    setIsLoadingFavorites(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/favorites`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setFavoriteBooks(data.favorites);
      }
    } catch (error) {
      console.error('Failed to fetch favorite books:', error);
    } finally {
      setIsLoadingFavorites(false);
    }
  };

  const handleRemoveFavorite = async (bookId: string, title: string) => {
    try {
      await removeFavorite(bookId, title);
    } catch (error) {
      // Errors are already handled by the FavoritesContext with toast notifications
      console.error('Error removing favorite:', error);
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <AppBreadcrumb currentView="profile" />

        <div className="text-center bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-12">
          <User size={64} className="mx-auto text-gray-400 dark:text-dark-text-muted mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-4">{t('userProfile.title')}</h2>
          <p className="text-gray-600 dark:text-dark-text-secondary mb-6">
            {t('userProfile.loginMessage')}
          </p>
          <button
            onClick={handleLogin}
            className="px-6 py-3 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
          >
            {t('userProfile.login')}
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
      case 'active': return t('userProfile.active');
      case 'due_soon': return t('userProfile.dueSoon');
      case 'overdue': return t('userProfile.overdue');
      default: return t('userProfile.unknown');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <AppBreadcrumb currentView="profile" />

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
              <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('userProfile.memberSince')} 2023</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Book size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{loans.length}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('common.activeLoans')}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Clock size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{reservations.length}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('userProfile.pendingReservations')}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Star size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{favoriteBooks.length}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('userProfile.favorites')}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Download size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">24</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('userProfile.downloads')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Loans Section */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">{t('userProfile.myLoans')}</h2>

              {loans.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary">{t('userProfile.noLoans')}</p>
              ) : (
                <div className="space-y-4">
                  {loans.map((loan) => (
                    <div key={loan.id} className="border border-gray-200 dark:border-dark-border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-dark-text">{loan.title}</h3>
                          <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('userProfile.by')} {loan.author}</p>
                          <div className="flex items-center space-x-4 mt-2">
                            <p className="text-sm text-gray-500 dark:text-dark-text-muted">
                              {t('userProfile.dueDate')} {new Date(loan.dueDate).toLocaleDateString('pt-PT')}
                            </p>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(loan.status)}`}>
                              {getStatusText(loan.status)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          {loan.renewable && (
                            <button className="px-3 py-1 text-sm bg-isla-primary text-white rounded hover:bg-isla-primary-dark focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors">
                              {t('userProfile.renew')}
                            </button>
                          )}
                          <button
                            className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                            aria-label={`${t('userProfile.download')} ${loan.title}`}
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
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">{t('userProfile.reservations')}</h2>
              {reservations.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">{t('userProfile.noReservations')}</p>
              ) : (
                <div className="space-y-3">
                  {reservations.map((reservation) => (
                    <div key={reservation.id} className="border border-gray-200 dark:border-dark-border rounded-lg p-3">
                      <h3 className="font-medium text-gray-900 dark:text-dark-text text-sm">{reservation.title}</h3>
                      <p className="text-xs text-gray-600 dark:text-dark-text-secondary">{t('userProfile.by')} {reservation.author}</p>
                      <div className="mt-2 text-xs text-gray-500 dark:text-dark-text-muted">
                        <p>{t('userProfile.queuePosition')} {reservation.position}</p>
                        <p>{t('userProfile.availableOn')} {new Date(reservation.estimatedDate).toLocaleDateString('pt-PT')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Favorites */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">{t('userProfile.recentFavorites')}</h2>
              {isLoadingFavorites ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">{t('common.loading')}...</p>
              ) : favoriteBooks.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">{t('userProfile.noFavorites')}</p>
              ) : (
                <div className="space-y-3">
                  {favoriteBooks.slice(0, 5).map((favorite) => (
                    <div key={favorite.book_id} className="flex items-start justify-between group">
                      <div className="flex items-start space-x-2 flex-1 min-w-0">
                        <Star size={14} className="text-isla-accent flex-shrink-0 mt-0.5" fill="currentColor" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 dark:text-dark-text font-medium truncate">
                            {favorite.titulo}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                            {favorite.autores || 'Autor desconhecido'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveFavorite(favorite.book_id.toString(), favorite.titulo)}
                        className="flex-shrink-0 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity focus:outline-none focus:opacity-100"
                        aria-label={`Remover ${favorite.titulo} dos favoritos`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">{t('userProfile.quickActions')}</h2>
              <div className="space-y-2">
                <button className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors">
                  {t('userProfile.loanHistory')}
                </button>
                <button className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors">
                  {t('userProfile.accountSettings')}
                </button>
                <button className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors">
                  {t('userProfile.contactLibrary')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};