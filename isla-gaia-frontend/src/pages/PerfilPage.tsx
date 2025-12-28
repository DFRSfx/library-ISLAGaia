import React, { useState, useEffect } from 'react';
import { useOutletContext, Navigate, useNavigate } from 'react-router-dom';
import { User, Book, Clock, Star, Download, X, XCircle, BookOpen, AlertTriangle, ClipboardCheck, RefreshCw } from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { LoanHistoryModal } from '../components/LoanHistoryModal';
import { AccountSettingsModal } from '../components/AccountSettingsModal';
import { ProfessorRequirementsModal } from '../components/ProfessorRequirementsModal';
import { OverdueLoansModal } from '../components/admin/OverdueLoansModal';
import { AdminRequirementsModal } from '../components/admin/AdminRequirementsModal';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { DueDateBadge } from '../components/DueDateBadge';
import { calculateDaysRemaining } from '../utils/dateUtils';
import { useLanguage } from '../contexts/LanguageContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { useToast } from '../hooks/useToast';
import { ROUTES } from '../routes';

interface PerfilContext {
  user: any;
  setUser: (user: any) => void;
  announce: (message: string) => void;
}

export const PerfilPage: React.FC = () => {
  const { user, setUser, announce } = useOutletContext<PerfilContext>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { favorites, removeFavorite } = useFavorites();
  const toast = useToast();
  const [favoriteBooks, setFavoriteBooks] = useState<any[]>([]);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(false);
  const [loans, setLoans] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [stats, setStats] = useState({
    activeLoans: 0,
    pendingReservations: 0,
    favorites: 0,
    downloads: 0,
    memberSince: '2023'
  });
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isLoanHistoryOpen, setIsLoanHistoryOpen] = useState(false);
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isProfessorRequirementsOpen, setIsProfessorRequirementsOpen] = useState(false);
  const [isOverdueLoansOpen, setIsOverdueLoansOpen] = useState(false);
  const [isAdminRequirementsOpen, setIsAdminRequirementsOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [reservationToCancel, setReservationToCancel] = useState<any>(null);
  const [isCancellingReservation, setIsCancellingReservation] = useState(false);
  const [isRenewing, setIsRenewing] = useState<number | null>(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  const handleNavigateToHelp = () => {
    navigate(ROUTES.AJUDA);
  };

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

  // Fetch user data (loans, reservations, stats)
  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  // Redirect to home if not logged in (AFTER all hooks are called)
  if (!user) {
    return <Navigate to="/" replace />;
  }

  const fetchUserData = async () => {
    setIsLoadingData(true);
    try {
      const token = localStorage.getItem('authToken');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // Fetch all data in parallel
      const [loansRes, reservationsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/loans/my-loans`, { headers }),
        fetch(`${API_BASE_URL}/reservations/my-reservations`, { headers }),
        fetch(`${API_BASE_URL}/users/stats`, { headers })
      ]);

      if (loansRes.ok) {
        const loansData = await loansRes.json();
        setLoans(loansData);
      }

      if (reservationsRes.ok) {
        const reservationsData = await reservationsRes.json();
        setReservations(reservationsData);
      }

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats({
          activeLoans: statsData.activeLoans,
          pendingReservations: statsData.pendingReservations,
          favorites: statsData.favorites,
          downloads: statsData.downloads,
          memberSince: new Date(statsData.memberSince).getFullYear().toString()
        });
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    } finally {
      setIsLoadingData(false);
    }
  };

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
      // Refetch stats after removing favorite
      const token = localStorage.getItem('authToken');
      const statsRes = await fetch(`${API_BASE_URL}/users/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(prev => ({ ...prev, favorites: statsData.favorites }));
      }
    } catch (error) {
      // Errors are already handled by the FavoritesContext with toast notifications
      console.error('Error removing favorite:', error);
    }
  };


  const handleOpenCancelConfirm = (reservation: any) => {
    setReservationToCancel(reservation);
    setCancelConfirmOpen(true);
  };

  const handleCloseCancelConfirm = () => {
    setCancelConfirmOpen(false);
    setReservationToCancel(null);
  };

  const handleCancelReservation = async () => {
    if (!reservationToCancel) return;

    setIsCancellingReservation(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/reservations/${reservationToCancel.id}/cancel`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        toast.success(t('userProfile.reservationCancelled') || 'Reserva cancelada com sucesso');
        announce(t('userProfile.reservationCancelled') || 'Reserva cancelada');
        handleCloseCancelConfirm();
        fetchUserData();
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || t('userProfile.reservationCancelError') || 'Erro ao cancelar reserva');
      }
    } catch (error) {
      console.error('Failed to cancel reservation:', error);
      toast.error(t('userProfile.reservationCancelError') || 'Erro ao cancelar reserva');
    } finally {
      setIsCancellingReservation(false);
    }
  };

  const handleRenewLoan = async (loanId: number) => {
    setIsRenewing(loanId);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/loans/${loanId}/renew`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const newDate = new Date(data.newDueDate).toLocaleDateString('pt-PT');
        toast.success(`${t('loan.renewSuccess')} Novo prazo: ${newDate}`);
        announce(t('loan.renewSuccess'));
        fetchUserData();
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || t('loan.renewError'));
      }
    } catch (error) {
      console.error('Erro ao renovar:', error);
      toast.error(t('loan.renewError'));
    } finally {
      setIsRenewing(null);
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

  const getLoanStatus = (loan: any) => {
    if (loan.estado === 'atrasado') return 'overdue';
    
    const dueDate = new Date(loan.data_fim_prevista);
    const today = new Date();
    const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilDue <= 3) return 'due_soon';
    return 'active';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-800 bg-green-50 dark:text-green-300 dark:bg-green-900/30';
      case 'due_soon': return 'text-yellow-800 bg-yellow-50 dark:text-yellow-300 dark:bg-yellow-900/30';
      case 'overdue': return 'text-red-800 bg-red-50 dark:text-red-300 dark:bg-red-900/30';
      default: return 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-800';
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
            <div className="w-16 h-16 bg-isla-primary rounded-full flex items-center justify-center overflow-hidden">
              {user.profile_img ? (
                <img
                  src={user.profile_img}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={32} className="text-white" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">{user.name}</h1>
              <p className="text-gray-600 dark:text-dark-text-secondary">{user.type ? t(`userType.${user.type}`) : ''}</p>
              <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('userProfile.memberSince')} {stats.memberSince}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Book size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{stats.activeLoans}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('common.activeLoans')}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Clock size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{stats.pendingReservations}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('userProfile.pendingReservations')}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Star size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{stats.favorites}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('userProfile.favorites')}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
              <Download size={24} className="mx-auto text-isla-primary mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-dark-text">{stats.downloads}</p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{t('userProfile.downloads')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Loans Section */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">{t('userProfile.myLoans')}</h2>

              {isLoadingData ? (
                <p className="text-gray-600 dark:text-dark-text-secondary">{t('common.loading')}...</p>
              ) : loans.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary">{t('userProfile.noLoans')}</p>
              ) : (
                <div className="space-y-4">
                  {loans.map((loan) => {
                    const status = getLoanStatus(loan);
                    const daysRemaining = calculateDaysRemaining(loan.data_fim_prevista);
                    const canRenew = loan.numero_renovacoes < 2 && loan.estado === 'activo' && daysRemaining >= 0;

                    return (
                      <div key={loan.id} className="border border-gray-200 dark:border-dark-border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 dark:text-dark-text truncate">{loan.titulo}</h3>
                            <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
                              {loan.autores ? `${t('userProfile.by')} ${loan.autores}` : t('userProfile.by') + ' ' + t('common.unknownAuthor')}
                            </p>

                            <div className="flex flex-wrap items-center gap-2 mt-3">
                              <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                                {t('userProfile.dueDate')} {new Date(loan.data_fim_prevista).toLocaleDateString('pt-PT')}
                              </p>
                              <DueDateBadge dueDate={loan.data_fim_prevista} size="sm" />
                            </div>

                            {loan.numero_renovacoes > 0 && (
                              <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-2">
                                {t('loan.renewed')} {loan.numero_renovacoes}x
                              </p>
                            )}
                          </div>

                          <div className="flex-shrink-0 flex flex-col items-end gap-2">
                            {canRenew && (
                              <button
                                onClick={() => handleRenewLoan(loan.id)}
                                disabled={isRenewing === loan.id}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-isla-primary border border-isla-primary rounded-lg hover:bg-isla-primary hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                aria-label={`${t('loan.renew')} ${loan.titulo}`}
                              >
                                {isRenewing === loan.id ? (
                                  <>
                                    <RefreshCw size={14} className="animate-spin" />
                                    <span>{t('loan.renewing')}</span>
                                  </>
                                ) : (
                                  <>
                                    <RefreshCw size={14} />
                                    <span>{t('loan.renew')}</span>
                                  </>
                                )}
                              </button>
                            )}

                            {loan.tipo && loan.tipo.toLowerCase() === 'ebook' && (
                              <button
                                className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-colors"
                                aria-label={`${t('userProfile.download')} ${loan.titulo}`}
                              >
                                <Download size={16} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Reservations */}
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">{t('userProfile.reservations')}</h2>
              {isLoadingData ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">{t('common.loading')}...</p>
              ) : reservations.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">{t('userProfile.noReservations')}</p>
              ) : (
                <div className="space-y-3">
                  {reservations.map((reservation) => (
                    <div key={reservation.id} className="border border-gray-200 dark:border-dark-border rounded-lg p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 dark:text-dark-text text-sm">{reservation.titulo}</h3>
                          <p className="text-xs text-gray-600 dark:text-dark-text-secondary">
                            {reservation.autores ? `${t('userProfile.by')} ${reservation.autores}` : t('userProfile.by') + ' ' + t('common.unknownAuthor')}
                          </p>
                          <div className="mt-2 text-xs text-gray-500 dark:text-dark-text-muted">
                            <p>{t('userProfile.queuePosition')} {reservation.position}</p>
                            <p>{t('userProfile.reservedOn')} {new Date(reservation.data_reserva).toLocaleDateString('pt-PT')}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleOpenCancelConfirm(reservation)}
                          className="flex-shrink-0 p-2 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                          aria-label={`${t('userProfile.cancelReservation')} ${reservation.titulo}`}
                          title={t('userProfile.cancelReservation')}
                        >
                          <XCircle size={18} />
                        </button>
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
                <button
                  onClick={() => setIsLoanHistoryOpen(true)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                >
                  {t('userProfile.loanHistory')}
                </button>
                <button
                  onClick={() => setIsAccountSettingsOpen(true)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                >
                  {t('userProfile.accountSettings')}
                </button>
                <button
                  onClick={() => {
                    if (handleNavigateToHelp) {
                      handleNavigateToHelp();
                      // Scroll to "Precisa de Mais Ajuda?" section after navigation
                      setTimeout(() => {
                        const contactSection = document.getElementById('contact-section');
                        if (contactSection) {
                          contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }, 200);
                    }
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                >
                  {t('userProfile.contactLibrary')}
                </button>

                {/* Professor Requirements Button */}
                {user && user.role === 'PROFESSOR' && (
                  <button
                    onClick={() => setIsProfessorRequirementsOpen(true)}
                    className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary flex items-center"
                  >
                    <BookOpen size={16} className="mr-2" />
                    {t('professor.courseRequirements') || 'Livros para Disciplinas'}
                  </button>
                )}

                {/* Overdue Loans Button */}
                {user && (user.role === 'ADMIN' || user.role === 'LIBRARIAN') && (
                  <>
                    <button
                      onClick={() => setIsOverdueLoansOpen(true)}
                      className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary flex items-center"
                    >
                      <AlertTriangle size={16} className="mr-2" />
                      {t('secretary.overdueLoans') || 'Empréstimos em Atraso'}
                    </button>
                    <button
                      onClick={() => setIsAdminRequirementsOpen(true)}
                      className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary flex items-center"
                    >
                      <ClipboardCheck size={16} className="mr-2" />
                      {t('admin.manageRequirements') || 'Gerir Requisitos'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {/* Cancel Reservation Confirmation Modal */}
      {cancelConfirmOpen && reservationToCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={handleCloseCancelConfirm}>
          <div
            className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-labelledby="cancel-modal-title"
            aria-describedby="cancel-modal-description"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 id="cancel-modal-title" className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                {t('userProfile.confirmCancelTitle') || 'Cancelar Reserva'}
              </h3>
              <button
                onClick={handleCloseCancelConfirm}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-isla-primary"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <div id="cancel-modal-description" className="mb-6">
              <p className="text-gray-700 dark:text-dark-text-secondary mb-2">
                {t('userProfile.confirmCancelMessage') || 'Tem a certeza que deseja cancelar a reserva do livro:'}
              </p>
              <p className="font-medium text-gray-900 dark:text-dark-text">
                "{reservationToCancel.titulo}"
              </p>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-2">
                {t('userProfile.confirmCancelWarning') || 'Esta ação não pode ser desfeita. Perderá a sua posição na fila de espera.'}
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={handleCloseCancelConfirm}
                disabled={isCancellingReservation}
                className="px-4 py-2 text-gray-700 dark:text-dark-text-secondary bg-gray-100 dark:bg-dark-bg-tertiary hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary disabled:opacity-50"
              >
                {t('common.cancel') || 'Cancelar'}
              </button>
              <button
                onClick={handleCancelReservation}
                disabled={isCancellingReservation}
                className="px-4 py-2 bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isCancellingReservation ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>{t('userProfile.cancelling') || 'A cancelar...'}</span>
                  </>
                ) : (
                  <>
                    <XCircle size={18} />
                    <span>{t('userProfile.confirmCancel') || 'Confirmar Cancelamento'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <LoanHistoryModal
        isOpen={isLoanHistoryOpen}
        onClose={() => setIsLoanHistoryOpen(false)}
        announce={announce}
      />
      <AccountSettingsModal
        isOpen={isAccountSettingsOpen}
        onClose={() => setIsAccountSettingsOpen(false)}
        announce={announce}
        user={user}
        onUpdateUser={setUser}
        onOpenForgotPassword={() => setIsForgotPasswordOpen(true)}
      />
      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        announce={announce}
      />
      <ProfessorRequirementsModal
        isOpen={isProfessorRequirementsOpen}
        onClose={() => setIsProfessorRequirementsOpen(false)}
      />
      <OverdueLoansModal
        isOpen={isOverdueLoansOpen}
        onClose={() => setIsOverdueLoansOpen(false)}
      />
      <AdminRequirementsModal
        isOpen={isAdminRequirementsOpen}
        onClose={() => setIsAdminRequirementsOpen(false)}
      />
    </div>
  );
};