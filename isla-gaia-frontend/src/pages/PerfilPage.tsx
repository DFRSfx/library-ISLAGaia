import React, { useState, useEffect } from 'react';
import { useOutletContext, Navigate, useNavigate } from 'react-router-dom';
import { User, Book, Clock, Star, Download, X, XCircle, BookOpen, RefreshCw, FileDown, Trash2 } from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { LoanHistoryModal } from '../components/LoanHistoryModal';
import { FavoritesExportModal } from '../components/FavoritesExportModal';
import { AccountSettingsModal } from '../components/AccountSettingsModal';
import { ProfessorRequirementsModal } from '../components/ProfessorRequirementsModal';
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
  isAuthChecking: boolean;
}

export const PerfilPage: React.FC = () => {
  const { user, setUser, announce, isAuthChecking } = useOutletContext<PerfilContext>();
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
  const [isProfessorRequirementsOpen, setIsProfessorRequirementsOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [reservationToCancel, setReservationToCancel] = useState<any>(null);
  const [isCancellingReservation, setIsCancellingReservation] = useState(false);
  const [isRenewing, setIsRenewing] = useState<number | null>(null);
  const [showFavoritesExportModal, setShowFavoritesExportModal] = useState(false);
  const [readingStats, setReadingStats] = useState({
    totalBooksLoaned: 0,
    favoriteCategory: '',
    mostLoanedBook: { title: '', count: 0 },
    categories: [] as { name: string; count: number; percentage: number }[],
    mostLoanedBooks: [] as { id: string; title: string; count: number; image: string; autores: string }[]
  });
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  const handleNavigateToHelp = () => {
    navigate(ROUTES.AJUDA);
  };

  const handleLogin = () => {
    setUser({ name: 'Maria Silva', type: t('accountType.student') });
    announce(t('message.loginSuccess'));
  };

  // Fetch favorite books details only on initial load / user change
  useEffect(() => {
    if (user && favorites.length > 0) {
      fetchFavoriteBooks();
    } else if (user) {
      setFavoriteBooks([]);
    }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch user data (loans, reservations, stats)
  useEffect(() => {
    if (user) {
      fetchUserData();
      fetchReadingStatistics();
    }
  }, [user]);

  // Redirect to home if not logged in (AFTER all hooks are called)
  // But wait for auth check to complete to avoid premature redirect
  if (!isAuthChecking && !user) {
    return <Navigate to="/" replace />;
  }

  // Show loading state while checking authentication
  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-isla-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-dark-text-secondary">{t('common.loading')}...</p>
        </div>
      </div>
    );
  }

  const fetchUserData = async () => {
    setIsLoadingData(true);
    try {
      const headers = {
        'Content-Type': 'application/json'
      };
      const fetchOptions = {
        headers,
        credentials: 'include' as const
      };

      // Fetch all data in parallel
      const [loansRes, reservationsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/loans/my-loans`, fetchOptions),
        fetch(`${API_BASE_URL}/reservations/my-reservations`, fetchOptions),
        fetch(`${API_BASE_URL}/users/stats`, fetchOptions)
      ]);

      if (loansRes.ok) {
        const loansData = await loansRes.json();
        setLoans(loansData.data || loansData); // Support both old and new format
      }

      if (reservationsRes.ok) {
        const reservationsData = await reservationsRes.json();
        setReservations(reservationsData.data || reservationsData); // Support both old and new format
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
      const response = await fetch(`${API_BASE_URL}/favorites`, {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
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

  const fetchReadingStatistics = async () => {
    setIsLoadingStats(true);
    try {
      // Fetch complete loan history
      const response = await fetch(
        `${API_BASE_URL}/loans/history?page=1&limit=1000`,
        {
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        }
      );

      if (response.ok) {
        const data = await response.json();
        let loans = [];

        // Handle different response formats
        if (Array.isArray(data)) {
          loans = data;
        } else if (Array.isArray(data.data)) {
          loans = data.data;
        } else if (data.loans && Array.isArray(data.loans)) {
          loans = data.loans;
        }

        // Filter completed loans (devolvidos)
        const completedLoans = loans.filter((loan: any) =>
          loan.estado === 'concluido' || loan.data_devolucao
        );

        if (completedLoans.length === 0) {
          setReadingStats({
            totalBooksLoaned: 0,
            favoriteCategory: '',
            mostLoanedBook: { title: '', count: 0 },
            categories: [],
            mostLoanedBooks: []
          });
          return;
        }

        // 1. Count categories and prepare book map
        const categoryMap = new Map<string, number>();
        const bookMap = new Map<string, { count: number; image: string; autores: string; bookId: string }>();

        for (const loan of completedLoans) {
          // Get category
          const category = loan.categorias || loan.area || 'Geral';
          categoryMap.set(category, (categoryMap.get(category) || 0) + 1);

          // Track books by title
          const bookTitle = loan.titulo || 'Livro desconhecido';
          if (!bookMap.has(bookTitle)) {
            bookMap.set(bookTitle, {
              count: 0,
              image: '',
              autores: loan.autores || '',
              bookId: loan.book_id || ''
            });
          }
          const bookData = bookMap.get(bookTitle)!;
          bookData.count += 1;

          // Store first image found from loan data
          if (!bookData.image && loan.imagens) {
            try {
              const imgs = typeof loan.imagens === 'string' ? JSON.parse(loan.imagens) : loan.imagens;
              bookData.image = Array.isArray(imgs) && imgs.length > 0 ? imgs[0] : '';
            } catch {
              bookData.image = '';
            }
          }
        }

        // 2. Fetch missing images from book details
        for (const [, bookData] of bookMap.entries()) {
          if (!bookData.image && bookData.bookId) {
            try {
              const bookRes = await fetch(`${API_BASE_URL}/books/${bookData.bookId}`, {
                headers: {
                  'Content-Type': 'application/json'
                },
                credentials: 'include'
              });

              if (bookRes.ok) {
                const fullBookData = await bookRes.json();
                if (fullBookData.imagens) {
                  try {
                    const imgs = typeof fullBookData.imagens === 'string'
                      ? JSON.parse(fullBookData.imagens)
                      : fullBookData.imagens;
                    bookData.image = Array.isArray(imgs) && imgs.length > 0 ? imgs[0] : '';
                  } catch {
                    bookData.image = '';
                  }
                }
              }
            } catch (error) {
              console.error('Failed to fetch book image:', error);
            }
          }
        }

        // 3. Build categories array with percentages
        const total = completedLoans.length;
        const categoriesArray = Array.from(categoryMap.entries())
          .map(([name, count]) => ({
            name,
            count,
            percentage: Math.round((count / total) * 100)
          }))
          .sort((a, b) => b.count - a.count);

        // 4. Get favorite category (first in sorted list)
        const favoriteCategory = categoriesArray.length > 0 ? categoriesArray[0].name : '';

        // 5. Get most loaned book
        const mostLoanedBook = Array.from(bookMap.entries())
          .sort((a, b) => b[1].count - a[1].count)[0];

        const mostLoanedBookData = {
          title: mostLoanedBook ? mostLoanedBook[0] : '',
          count: mostLoanedBook ? mostLoanedBook[1].count : 0
        };

        // 6. Build most loaned books array (top 6)
        const mostLoanedBooks = Array.from(bookMap.entries())
          .sort((a, b) => b[1].count - a[1].count)
          .slice(0, 6)
          .map(([title, data]) => ({
            id: data.bookId,
            title,
            count: data.count,
            image: data.image,
            autores: data.autores
          }));

        setReadingStats({
          totalBooksLoaned: total,
          favoriteCategory,
          mostLoanedBook: mostLoanedBookData,
          categories: categoriesArray,
          mostLoanedBooks
        });
      }
    } catch (error) {
      console.error('Failed to fetch reading statistics:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const handleRemoveFavorite = async (bookId: string, title: string) => {
    const bookIdNum = parseInt(bookId);
    // Optimistic update — remove instantly, no flash
    const previousBooks = favoriteBooks;
    setFavoriteBooks(prev => prev.filter(f => f.book_id !== bookIdNum));
    setStats(prev => ({ ...prev, favorites: Math.max(0, prev.favorites - 1) }));
    try {
      await removeFavorite(bookId, title);
    } catch (error) {
      // Revert on failure
      setFavoriteBooks(previousBooks);
      setStats(prev => ({ ...prev, favorites: prev.favorites + 1 }));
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
      const response = await fetch(`${API_BASE_URL}/reservations/${reservationToCancel.id}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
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
      const response = await fetch(`${API_BASE_URL}/loans/${loanId}/renew`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();

        // Check if response indicates a renewal request was created (requires approval)
        if (data.type === 'renewal_request_created') {
          toast.success(t('loan.renewalRequestCreated') || 'Pedido de renovação enviado. Aguarde aprovação do bibliotecário.');
          announce(t('loan.renewalRequestCreated') || 'Pedido de renovação enviado');
        } else {
          // Direct renewal (if applicable)
          const newDate = new Date(data.newDueDate).toLocaleDateString('pt-PT');
          toast.success(`${t('loan.renewSuccess')} Novo prazo: ${newDate}`);
          announce(t('loan.renewSuccess'));
        }
        fetchUserData();
      } else {
        const errorData = await response.json();

        // Improve error message for pending renewal request
        if (errorData.error && errorData.error.includes('pedido de renovação pendente')) {
          toast.error(t('loan.renewalRequestPending') || 'Já existe um pedido de renovação pendente para este livro. Aguarde a aprovação do bibliotecário.');
          announce(t('loan.renewalRequestPending') || 'Pedido de renovação já pendente');
        } else {
          toast.error(errorData.error || t('loan.renewError'));
        }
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


  return (
    <div className="container mx-auto px-4 py-8">
      <AppBreadcrumb currentView="profile" />

      <div className="max-w-6xl mx-auto">
        {/* User Info Card */}
        <section aria-label="Informações do Perfil" className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-sm border border-gray-200 dark:border-dark-border p-5 md:p-6 mb-6">
          
          {/* Header do Perfil */}
          <header className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-isla-primary rounded-full flex items-center justify-center overflow-hidden shrink-0">
              {user.profile_img ? (
                <img
                  src={user.profile_img}
                  alt={`Avatar de ${user.name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={32} className="text-white" aria-hidden="true" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text truncate">
                {user.name}
              </h1>
              <p className="text-gray-600 dark:text-dark-text-secondary truncate">
                {user.type ? t(`userType.${user.type}`) : ''}
              </p>
              <p className="text-sm text-gray-500 dark:text-dark-text-muted mt-0.5">
                {t('userProfile.memberSince')} {stats.memberSince}
              </p>
            </div>
          </header>

          {/* Grelha de Estatísticas (2 colunas em mobile, 4 no desktop) */}
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            
            <div className="flex flex-col items-center text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl">
              <Book size={24} className="text-isla-primary mb-2 shrink-0" aria-hidden="true" />
              <dd className="text-2xl font-bold text-gray-900 dark:text-dark-text leading-tight">
                {stats.activeLoans}
              </dd>
              <dt className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary mt-1">
                {t('common.activeLoans') || 'Empréstimos Ativos'}
              </dt>
            </div>

            <div className="flex flex-col items-center text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl">
              <Clock size={24} className="text-isla-primary mb-2 shrink-0" aria-hidden="true" />
              <dd className="text-2xl font-bold text-gray-900 dark:text-dark-text leading-tight">
                {stats.pendingReservations}
              </dd>
              <dt className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary mt-1">
                {t('userProfile.pendingReservations') || 'Reservas Pendentes'}
              </dt>
            </div>

            <div className="flex flex-col items-center text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl">
              <Star size={24} className="text-isla-primary mb-2 shrink-0" aria-hidden="true" />
              <dd className="text-2xl font-bold text-gray-900 dark:text-dark-text leading-tight">
                {stats.favorites}
              </dd>
              <dt className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary mt-1">
                {t('userProfile.favorites') || 'Favoritos'}
              </dt>
            </div>

            <div className="flex flex-col items-center text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl">
              <Download size={24} className="text-isla-primary mb-2 shrink-0" aria-hidden="true" />
              <dd className="text-2xl font-bold text-gray-900 dark:text-dark-text leading-tight">
                {stats.downloads}
              </dd>
              <dt className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary mt-1">
                {t('userProfile.downloads') || 'Downloads'}
              </dt>
            </div>

          </dl>
        </section>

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

          {/* Personal Statistics */}
          <div className="space-y-6 mt-6">
            {isLoadingStats ? (
              <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                <p className="text-gray-600 dark:text-dark-text-secondary">{t('common.loading')}...</p>
              </div>
            ) : readingStats.totalBooksLoaned === 0 ? (
              // Empty State
              <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-8 text-center">
                <Book size={48} className="mx-auto text-gray-400 dark:text-dark-text-muted mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-2">
                  {t('userProfile.noLoanHistory') || 'Nenhum empréstimo registado'}
                </h3>
                <p className="text-gray-600 dark:text-dark-text-secondary mb-6">
                  {t('userProfile.startBorrowingBooks') || 'Começe a emprestar livros para ver suas estatísticas pessoais.'}
                </p>
                <button
                  onClick={() => navigate('/catalogo')}
                  className="px-6 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                >
                  {t('userProfile.browseCatalog') || 'Explorar Catálogo'}
                </button>
              </div>
            ) : (
              <>
                {/* Summary Card */}
                <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">
                    {t('userProfile.summary') || 'Resumo'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Total Books Loaned */}
                    <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-dark-text-secondary mb-2">
                        {t('userProfile.totalBooksLoaned') || 'Total de Empréstimos'}
                      </p>
                      <p className="text-3xl font-bold text-isla-primary">{readingStats.totalBooksLoaned}</p>
                    </div>

                    {/* Favorite Category */}
                    <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-dark-text-secondary mb-2">
                        {t('userProfile.favoriteCategory') || 'Categoria Favorita'}
                      </p>
                      <p className="text-xl font-bold text-isla-accent truncate">{readingStats.favoriteCategory}</p>
                    </div>

                    {/* Most Loaned Book */}
                    <div className="text-center p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-dark-text-secondary mb-2">
                        {t('userProfile.mostLoanedBook') || 'Livro Mais Emprestado'}
                      </p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-dark-text truncate">
                        {readingStats.mostLoanedBook.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-1">
                        {readingStats.mostLoanedBook.count}x
                      </p>
                    </div>
                  </div>
                </div>

                {/* Categories */}
                {readingStats.categories.length > 0 && (
                  <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center gap-2">
                      {t('userProfile.categoriesByLoans') || 'Categorias por Empréstimos'}
                    </h3>
                    <div className="space-y-4">
                      {readingStats.categories.map((cat, idx) => (
                        <div key={idx} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-gray-900 dark:text-dark-text">
                                {cat.name}
                              </span>
                              {idx === 0 && (
                                <span className="inline-flex items-center px-2 py-0.5 bg-isla-accent text-white text-xs font-semibold rounded-full">
                                  {t('userProfile.favorite') || 'Favorita'}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-semibold text-gray-600 dark:text-dark-text-secondary">
                              {cat.count} ({cat.percentage}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 dark:bg-dark-bg-tertiary rounded-full h-2">
                            <div
                              className="bg-isla-primary h-2 rounded-full transition-all duration-300"
                              style={{ width: `${cat.percentage}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Most Loaned Books */}
                {readingStats.mostLoanedBooks.length > 0 && (
                  <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4">
                      {t('userProfile.mostLoanedBooks') || 'Livros Mais Emprestados'}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {readingStats.mostLoanedBooks.map((book, idx) => (
                        <div
                          key={idx}
                          className="group cursor-pointer rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 bg-gray-50 dark:bg-dark-bg-tertiary border border-gray-200 dark:border-dark-border"
                          onClick={() => navigate(`/livro/${book.id}`)}
                        >
                          {/* Book Image */}
                          <div className="aspect-[2/3] overflow-hidden bg-gray-200 dark:bg-dark-bg-secondary">
                            {book.image ? (
                              <img
                                src={book.image}
                                alt={book.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Book size={32} className="text-gray-400" />
                              </div>
                            )}
                          </div>

                          {/* Book Info */}
                          <div className="p-3">
                            <p className="text-xs font-semibold text-gray-900 dark:text-dark-text truncate">
                              {book.title}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-dark-text-secondary truncate mt-1">
                              {book.autores || t('common.unknownAuthor')}
                            </p>
                            <div className="mt-2 pt-2 border-t border-gray-200 dark:border-dark-border">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20 dark:text-isla-accent">
                                {book.count}x
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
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
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text">{t('userProfile.recentFavorites')}</h2>
                {favoriteBooks.length > 0 && (
                  <button
                    onClick={() => setShowFavoritesExportModal(true)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent border border-gray-200 dark:border-dark-border rounded-lg hover:border-isla-primary transition-colors"
                  >
                    <FileDown size={13} />
                    {t('userProfile.exportCitations')}
                  </button>
                )}
              </div>

              {isLoadingFavorites ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">{t('common.loading')}...</p>
              ) : favoriteBooks.length === 0 ? (
                <p className="text-gray-600 dark:text-dark-text-secondary text-sm">{t('userProfile.noFavorites')}</p>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {favoriteBooks.map((favorite: any) => (
                    <div
                      key={favorite.book_id}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-100 dark:border-dark-border hover:border-gray-200 dark:hover:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                    >
                      <Star size={13} className="text-isla-accent flex-shrink-0" fill="currentColor" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text truncate leading-tight">
                          {favorite.titulo}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-dark-text-muted truncate mt-0.5">
                          {favorite.autores || 'Autor desconhecido'}
                          {favorite.ano ? ` · ${favorite.ano}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveFavorite(favorite.book_id.toString(), favorite.titulo)}
                        className="flex-shrink-0 p-1.5 text-gray-300 dark:text-dark-border hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        aria-label={`Remover ${favorite.titulo} dos favoritos`}
                        title={`Remover dos favoritos`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <FavoritesExportModal
              isOpen={showFavoritesExportModal}
              onClose={() => setShowFavoritesExportModal(false)}
              favoriteBooks={favoriteBooks}
              announce={announce}
            />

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
      />
      <ProfessorRequirementsModal
        isOpen={isProfessorRequirementsOpen}
        onClose={() => setIsProfessorRequirementsOpen(false)}
      />
    </div>
  );
};