import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Book,
  User,
  Calendar,
  Globe,
  FileText,
  Tag,
  Heart,
  Share2,
  Quote,
  Download,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { CitationModal } from '../components/CitationModal';
import { useLanguage } from '../contexts/LanguageContext';
import api from '../services/api';
import { useFavorites } from '../contexts/FavoritesContext';
import { ResourceItem } from '../types/library';
import { useToast } from '../hooks/useToast';

interface LivroContext {
  user: any;
  announce: (message: string) => void;
}

interface BookDetails extends ResourceItem {
  isbn?: string;
  editora?: string;
  edicao?: string;
  paginas?: number;
  subtitulo?: string;
}

export const LivroPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, announce } = useOutletContext<LivroContext>();

  if (!id) {
    navigate('/');
    return null;
  }

  const handleBack = () => {
    navigate('/');
  };

  const bookId = id;
  const onBack = handleBack;
  const { t, language } = useLanguage();
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const toast = useToast();
  const [book, setBook] = useState<BookDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [citationModalOpen, setCitationModalOpen] = useState(false);
  const [hasReservation, setHasReservation] = useState(false);
  const [isCreatingReservation, setIsCreatingReservation] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [relatedBooks, setRelatedBooks] = useState<BookDetails[]>([]);
  const [, setIsLoadingRelated] = useState(false);
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  useEffect(() => {
    fetchBookDetails();
    checkUserReservation();
  }, [bookId, language]); // Re-fetch when language changes

  // Build a map of original PT category name → translated name
  useEffect(() => {
    api.get<any[]>(`/categories?lang=${language}`)
      .then(data => {
        const map: Record<string, string> = {};
        for (const cat of data) {
          const original = (cat.nome_original || cat.nome || '').toLowerCase();
          if (original) map[original] = cat.nome;
        }
        setCategoryMap(map);
      })
      .catch(() => {});
  }, [language]);

  const fetchRelatedBooks = async (category: string) => {
    setIsLoadingRelated(true);
    try {
      const response = await fetch(`${API_BASE_URL}/books`, {
        headers: {
          'Accept-Language': language,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();

        // Filter books by the same category, excluding the current book
        let filteredBooks = data.data ? data.data : data;

        // Ensure it's an array
        if (!Array.isArray(filteredBooks)) {
          filteredBooks = [];
        }

        filteredBooks = filteredBooks.filter((b: any) =>
          b.id.toString() !== bookId &&
          (b.categorias === category || b.area === category)
        );

        // Transform books to BookDetails format
        const transformedBooks = filteredBooks.slice(0, 4).map((item: any) => {
          let imagens: string[] = [];
          if (item.imagens) {
            if (typeof item.imagens === 'string') {
              try {
                imagens = JSON.parse(item.imagens);
              } catch {
                imagens = [];
              }
            } else if (Array.isArray(item.imagens)) {
              imagens = item.imagens;
            }
          }
          imagens = imagens.map(img => img.replace(/-thumb\.webp$/, '-detail.webp'));

          const dispMap: { [key: string]: string } = {
            'disponivel': 'disponivel',
            'available': 'disponivel',
            'emprestado': 'emprestado',
            'borrowed': 'emprestado',
            'reservado': 'reservado',
            'reserved': 'reservado',
            'digital_only': 'digital'
          };

          const disponibilidadeKey = item.disponibilidade_status ?
            (dispMap[item.disponibilidade_status.toLowerCase()] || item.disponibilidade_status) :
            'disponivel';

          return {
            id: item.id.toString(),
            tipo: item.tipo || 'Livro',
            titulo: item.titulo,
            subtitulo: item.subtitulo,
            autores: item.autores ? (typeof item.autores === 'string' ? item.autores.split(',').map((a: string) => a.trim()) : item.autores) : [],
            ano: item.ano,
            area: item.categorias || 'Geral',
            idioma: item.idioma || 'Português',
            disponibilidade: disponibilidadeKey,
            resumo: item.resumo || '',
            isbn: item.isbn,
            editora: item.editora,
            edicao: item.edicao,
            paginas: item.paginas,
            stock: item.stock || 0,
            palavrasChave: [],
            formatosDisponiveis: item.ficheiro_url ? ['Físico', 'PDF'] : ['Físico'],
            avaliacaoAcessibilidade: 'N/A',
            imagens: imagens,
            codigo: item.codigo
          } as any;
        });

        setRelatedBooks(transformedBooks);
      }
    } catch (error) {
      console.error('Failed to fetch related books:', error);
      setRelatedBooks([]);
    } finally {
      setIsLoadingRelated(false);
    }
  };

  const fetchBookDetails = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/books/${bookId}`, {
        headers: {
          'Accept-Language': language,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();

        // Parse imagens if it's a JSON string
        let imagens: string[] = [];
        if (data.imagens) {
          if (typeof data.imagens === 'string') {
            try {
              imagens = JSON.parse(data.imagens);
            } catch {
              imagens = [];
            }
          } else if (Array.isArray(data.imagens)) {
            imagens = data.imagens;
          }
        }

        // Map disponibilidade_status to readable format
        const dispMap: { [key: string]: string } = {
          'disponivel': 'disponivel',
          'available': 'disponivel',
          'emprestado': 'emprestado',
          'borrowed': 'emprestado',
          'reservado': 'reservado',
          'reserved': 'reservado',
          'digital_only': 'digital'
        };

        const disponibilidadeKey = data.disponibilidade_status ?
          (dispMap[data.disponibilidade_status.toLowerCase()] || data.disponibilidade_status) :
          'disponivel';

        // Transform backend data to frontend format
        const transformedBook: BookDetails = {
          id: data.id.toString(),
          tipo: data.tipo || 'Livro',
          titulo: data.titulo,
          subtitulo: data.subtitulo,
          autores: data.autores ? (typeof data.autores === 'string' ? data.autores.split(',').map((a: string) => a.trim()) : data.autores) : [],
          ano: data.ano,
          area: data.categorias || 'Geral',
          idioma: data.idioma || 'Português',
          disponibilidade: disponibilidadeKey,
          resumo: data.resumo || '',
          isbn: data.isbn,
          editora: data.editora,
          edicao: data.edicao,
          paginas: data.paginas,
          stock: data.stock || 0,
          palavrasChave: [],
          formatosDisponiveis: data.ficheiro_url ? ['Físico', 'PDF'] : ['Físico'],
          avaliacaoAcessibilidade: 'N/A',
          imagens: imagens,
          codigo: data.codigo
        } as any;

        setBook(transformedBook);
        announce(t('bookDetail.loaded'));
        // Fetch related books by category
        if (data.categorias) {
          fetchRelatedBooks(data.categorias);
        }
      } else {
        setError(t('bookDetail.notFound'));
        announce(t('bookDetail.error'));
      }
    } catch (error) {
      console.error('Failed to fetch book details:', error);
      setError(t('bookDetail.error'));
      announce(t('bookDetail.error'));
    } finally {
      setIsLoading(false);
    }
  };

  const checkUserReservation = async () => {
    // Only check if user is logged in
    if (!user) {
      setHasReservation(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/reservations/my-reservations`, {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const reservationsData = await response.json();
        const reservations = reservationsData.data || reservationsData; // Support both formats
        // Check if user has a reservation for this book
        const hasCurrentReservation = reservations.some((r: any) => r.book_id.toString() === bookId);
        setHasReservation(hasCurrentReservation);
      } else if (response.status === 401) {
        // User is not authenticated, just set to false
        setHasReservation(false);
      }
    } catch (error) {
      console.error('Failed to check user reservations:', error);
    }
  };

  const handleCreateReservation = async () => {
    if (!book) return;

    setIsCreatingReservation(true);
    try {
      const response = await fetch(`${API_BASE_URL}/reservations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          book_id: parseInt(bookId)
        })
      });

      if (response.ok) {
        toast.success(t('message.reservationCreated') || 'Reserva criada com sucesso! Será notificado quando o livro estiver disponível.');
        setHasReservation(true);
        announce(t('message.reservationCreated') || 'Reserva criada com sucesso');
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || t('message.reservationError') || 'Erro ao criar reserva');
      }
    } catch (error) {
      console.error('Failed to create reservation:', error);
      toast.error(t('message.reservationError') || 'Erro ao criar reserva');
    } finally {
      setIsCreatingReservation(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!book) return;

    try {
      if (isFavorite(book.id)) {
        await removeFavorite(book.id, book.titulo);
      } else {
        await addFavorite(book.id, book.titulo);
      }
    } catch (error) {
      // Errors are already handled by the FavoritesContext with toast notifications
      console.error('Error toggling favorite:', error);
    }
  };

  const handlePreviousImage = () => {
    if (!book?.imagens || !Array.isArray(book.imagens)) return;
    setCurrentImageIndex((prev) => (prev === 0 ? book.imagens!.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (!book?.imagens || !Array.isArray(book.imagens)) return;
    setCurrentImageIndex((prev) => (prev === book.imagens!.length - 1 ? 0 : prev + 1));
  };

  const canGoToNext = book?.imagens && currentImageIndex < book.imagens.length - 1;
  const canGoToPrevious = currentImageIndex > 0;

  /**
   * Handles touch start event for Instagram-style image swipe on mobile.
   * Records initial touch position to calculate swipe distance.
   * @param e - React touch event
   */
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
    setIsDragging(true);
  };

  /**
   * Handles touch move event for real-time swipe feedback.
   * Translates images horizontally as user swipes.
   * Applies resistance (20%) at first/last image boundaries.
   * @param e - React touch event
   */
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !touchStart) return;

    const currentTouch = e.targetTouches[0].clientX;
    const diff = currentTouch - touchStart;

    // Prevent dragging beyond limits
    if ((currentImageIndex === 0 && diff > 0) ||
        (book && book.imagens && currentImageIndex === book.imagens.length - 1 && diff < 0)) {
      // Add resistance at boundaries
      setDragOffset(diff * 0.2);
    } else {
      setDragOffset(diff);
    }

    setTouchEnd(currentTouch);
  };

  /**
   * Handles touch end event to complete swipe gesture.
   * Changes image if swipe distance exceeds 50px threshold.
   * Swipe left: next image | Swipe right: previous image
   * Resets all drag-related state after processing.
   */
  const handleTouchEnd = () => {
    setIsDragging(false);

    if (!touchStart || touchEnd === 0) {
      setDragOffset(0);
      return;
    }

    const distance = touchStart - touchEnd;
    const threshold = 50; // Minimum swipe distance

    // Swipe left (next image)
    if (distance > threshold && canGoToNext) {
      handleNextImage();
    }
    // Swipe right (previous image)
    else if (distance < -threshold && canGoToPrevious) {
      handlePreviousImage();
    }

    // Reset
    setDragOffset(0);
    setTouchStart(0);
    setTouchEnd(0);
  };

  /**
   * Enables keyboard navigation for image gallery.
   * Left arrow: previous image | Right arrow: next image
   * Re-registers event listener when image index or book changes.
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        handlePreviousImage();
      } else if (e.key === 'ArrowRight') {
        handleNextImage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentImageIndex, book]);

  const handleCopyLink = async () => {
    if (!book) return;

    const bookUrl = `${window.location.origin}/livro/${book.id}`;

    try {
      // Tenta usar a API moderna de clipboard
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(bookUrl);
        toast.success(`${t('action.linkCopied') || 'Link copiado com sucesso'}!`);
        announce(`${t('action.linkCopied') || 'Link copiado'}: ${book.titulo}`);
      } else {
        // Fallback para navegadores mais antigos
        const textArea = document.createElement('textarea');
        textArea.value = bookUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
          const successful = document.execCommand('copy');
          document.body.removeChild(textArea);

          if (successful) {
            toast.success(`${t('action.linkCopied') || 'Link copiado com sucesso'}!`);
            announce(`${t('action.linkCopied') || 'Link copiado'}: ${book.titulo}`);
          } else {
            throw new Error('execCommand failed');
          }
        } catch (execErr) {
          document.body.removeChild(textArea);
          throw execErr;
        }
      }
    } catch (err) {
      console.error('Failed to copy link:', err);
      toast.error(t('action.linkCopyFailed') || 'Erro ao copiar link. Por favor, copie manualmente.');
      announce(t('action.linkCopyFailed') || 'Erro ao copiar link');
    }
  };

  const getAvailabilityIcon = (status: string) => {
    const normalize = (str: string) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const normalized = normalize(status);

    if (normalized.includes('disponivel') || normalized.includes('available')) {
      return <CheckCircle className="text-green-600" size={20} />;
    }
    if (normalized.includes('emprestado') || normalized.includes('borrowed')) {
      return <XCircle className="text-red-600" size={20} />;
    }
    if (normalized.includes('reservado') || normalized.includes('reserved')) {
      return <Clock className="text-yellow-600" size={20} />;
    }
    return <AlertCircle className="text-gray-600" size={20} />;
  };

  const translateAvailability = (status: string): string => {
    const statusKey = status.toLowerCase();

    const translations: { [key: string]: string } = {
      'disponivel': t('common.available'),
      'available': t('common.available'),
      'emprestado': t('common.borrowed'),
      'borrowed': t('common.borrowed'),
      'reservado': t('common.reserved'),
      'reserved': t('common.reserved'),
      'digital': t('common.digitalOnly'),
      'digital_only': t('common.digitalOnly')
    };

    return translations[statusKey] || status;
  };

  const translateLanguage = (language: string): string => {
    const languageKey = language.toLowerCase();

    const translations: { [key: string]: string } = {
      'portuguese': t('language.portuguese'),
      'português': t('language.portuguese'),
      'english': t('language.english'),
      'inglês': t('language.english'),
      'spanish': t('language.spanish'),
      'espanhol': t('language.spanish'),
      'french': t('language.french'),
      'francês': t('language.french')
    };

    return translations[languageKey] || language;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-3 md:px-4 py-4 md:py-8">
        <div className="flex items-center justify-center min-h-[300px] md:min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 md:h-12 md:w-12 border-b-2 border-isla-primary mx-auto mb-3 md:mb-4"></div>
            <p className="text-sm md:text-base text-gray-600 dark:text-dark-text-secondary">{t('common.loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="container mx-auto px-3 md:px-4 py-4 md:py-8">
        <AppBreadcrumb currentView="catalog" />
        <div className="flex items-center justify-center min-h-[300px] md:min-h-[400px]">
          <div className="text-center px-4">
            <AlertCircle size={40} className="md:size-48 mx-auto text-red-500 mb-3 md:mb-4" />
            <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-dark-text mb-2">
              {t('bookDetail.notFound')}
            </h2>
            <p className="text-sm md:text-base text-gray-600 dark:text-dark-text-secondary mb-4 md:mb-6">{error}</p>
            <button
              onClick={onBack}
              className="px-4 py-2 md:px-6 md:py-3 text-sm md:text-base bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors"
            >
              {t('bookDetail.backToCatalog')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasImages = book.imagens && Array.isArray(book.imagens) && book.imagens.length > 0;

  return (
    <div className="container mx-auto px-3 md:px-4 py-4 md:py-8">
      <AppBreadcrumb
        currentView="book-detail"
        bookTitle={book.titulo}
      />

      {/* Back Button */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-dark-bg-secondary border-2 border-gray-200 dark:border-dark-border text-gray-700 dark:text-dark-text hover:border-isla-primary dark:hover:border-isla-accent hover:text-isla-primary dark:hover:text-isla-accent rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-6 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-2"
      >
        <ChevronLeft size={18} />
        <span>{t('bookDetail.backToCatalog')}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
        {/* Left Column - Image Gallery */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden lg:sticky lg:top-4">
            {hasImages ? (
              <div className="relative group">
                {/* Main Image */}
                <div
                  className="aspect-[4/3] md:aspect-[3/4] bg-gray-100 dark:bg-dark-bg-tertiary overflow-hidden select-none"
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  {/* Image Container with Transform - All images side by side */}
                  <div
                    className="w-full h-full flex"
                    style={{
                      transform: `translateX(calc(${-currentImageIndex * 100}% + ${dragOffset}px))`,
                      transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                  >
                    {book.imagens!.map((image, index) => (
                      <img
                        key={index}
                        src={image}
                        alt={`${book.titulo} - Imagem ${index + 1}`}
                        className="w-full h-full object-contain flex-shrink-0"
                        draggable={false}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="300"%3E%3Crect fill="%23ddd" width="200" height="300"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ESem Imagem%3C/text%3E%3C/svg%3E';
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Navigation Arrows - Desktop only */}
                {book.imagens!.length > 1 && (
                  <>
                    <button
                      onClick={handlePreviousImage}
                      className="hidden md:flex absolute left-2 top-1/2 -translate-y-[10%] p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors items-center justify-center"
                      aria-label={t('bookDetail.previousImage')}
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="hidden md:flex absolute right-2 top-1/2 -translate-y-[10%] p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors items-center justify-center"
                      aria-label={t('bookDetail.nextImage')}
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}


                {/* Image Counter */}
                {book.imagens!.length > 1 && (
                  <div className="absolute bottom-2 right-2 px-3 py-1 bg-black/70 text-white text-sm rounded-full">
                    {currentImageIndex + 1} / {book.imagens!.length}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-[4/3] md:aspect-[3/4] bg-gray-100 dark:bg-dark-bg-tertiary flex items-center justify-center">
                <div className="text-center text-gray-400 dark:text-dark-text-muted">
                  <Book size={48} className="mx-auto mb-2" />
                  <p className="text-sm">{t('bookDetail.noImages')}</p>
                </div>
              </div>
            )}

            {/* Thumbnail Gallery */}
            {hasImages && book.imagens!.length > 1 && (
              <div className="p-2 md:p-4 grid grid-cols-4 gap-1 md:gap-2">
                {book.imagens!.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`aspect-square rounded border-2 overflow-hidden transition-all ${
                      currentImageIndex === idx
                        ? 'border-isla-primary ring-2 ring-isla-primary/20'
                        : 'border-gray-200 dark:border-dark-border hover:border-isla-primary/50'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Book Details */}
        <div className="lg:col-span-2 space-y-4 lg:space-y-6">
          {/* Title and Actions */}
          <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-dark-text mb-2">
              {book.titulo}
            </h1>
            {book.subtitulo && (
              <h2 className="text-lg md:text-xl text-gray-600 dark:text-dark-text-secondary mb-3">
                {book.subtitulo}
              </h2>
            )}

            {/* Authors */}
            <div className="flex items-center text-gray-700 dark:text-dark-text-secondary mb-3">
              <User size={16} className="mr-2 flex-shrink-0" />
              <span className="font-medium text-sm md:text-base">{book.autores.join(', ') || t('bookDetail.unknownAuthor')}</span>
            </div>

            {/* Availability Status */}
            <div className="flex items-center mb-4">
              {getAvailabilityIcon(book.stock && book.stock > 0 ? 'disponivel' : 'emprestado')}
              <span className="ml-2 font-semibold text-gray-900 dark:text-dark-text text-sm md:text-base">
                {book.stock && book.stock > 0
                  ? `${translateAvailability('disponivel')} - ${book.stock} ${book.stock === 1 ? (t('bookDetail.copy') || 'exemplar') : (t('bookDetail.copies') || 'exemplares')}`
                  : translateAvailability('emprestado')}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              {/* Reserve Button - Show when book is not available */}
              {book.stock !== undefined && book.stock === 0 && !hasReservation && (
                <button
                  onClick={handleCreateReservation}
                  disabled={isCreatingReservation}
                  className="flex items-center px-3 py-2 text-sm md:text-base bg-isla-primary text-white hover:bg-isla-primary-dark rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Clock size={16} className="mr-1.5" />
                  {isCreatingReservation ? (t('bookDetail.reserving') || 'A reservar...') : (t('bookDetail.reserve') || 'Reservar')}
                </button>
              )}

              {/* Already Reserved - Show when user has reservation */}
              {hasReservation && (
                <div className="flex items-center px-3 py-2 text-sm md:text-base bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <Clock size={16} className="mr-1.5" />
                  {t('bookDetail.alreadyReserved') || 'Já reservado'}
                </div>
              )}

              <button
                onClick={handleToggleFavorite}
                className={`flex items-center px-3 py-2 text-sm md:text-base rounded-lg transition-colors ${
                  isFavorite(book.id)
                    ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-dark-bg-tertiary dark:text-dark-text dark:hover:bg-gray-700'
                }`}
              >
                <Heart size={16} className="mr-1.5" fill={isFavorite(book.id) ? 'currentColor' : 'none'} />
                <span className="hidden sm:inline">{isFavorite(book.id) ? t('bookDetail.removeFromFavorites') : t('bookDetail.addToFavorites')}</span>
                <span className="sm:hidden">{isFavorite(book.id) ? t('bookDetail.removeFromFavorites') || 'Remover' : t('bookDetail.addToFavorites') || 'Adicionar'}</span>
              </button>

              <button
                onClick={() => setCitationModalOpen(true)}
                className="flex items-center px-3 py-2 text-sm md:text-base bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-dark-bg-tertiary dark:text-dark-text dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Quote size={16} className="mr-1.5" />
                <span className="hidden sm:inline">{t('bookDetail.cite')}</span>
                <span className="sm:hidden">{t('bookDetail.cite') || 'Citar'}</span>
              </button>

              <button
                onClick={handleCopyLink}
                className="flex items-center px-3 py-2 text-sm md:text-base bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-dark-bg-tertiary dark:text-dark-text dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Share2 size={16} className="mr-1.5" />
                <span className="hidden sm:inline">{t('bookDetail.share')}</span>
                <span className="sm:hidden">{t('bookDetail.share') || 'Partilhar'}</span>
              </button>

              {book.formatosDisponiveis.includes('PDF') && (
                <button className="flex items-center px-3 py-2 text-sm md:text-base bg-isla-primary text-white hover:bg-isla-primary-dark rounded-lg transition-colors">
                  <Download size={16} className="mr-1.5" />
                  <span className="hidden sm:inline">{t('bookDetail.download')}</span>
                  <span className="sm:hidden">PDF</span>
                </button>
              )}
            </div>
          </div>

          {/* Book Information */}
          <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
            <h3 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-dark-text mb-3 md:mb-4">
              {t('bookDetail.information')}
            </h3>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:gap-x-6 md:gap-y-4">
              {/* Código */}
              {(book as any).codigo && (
                <div className="flex items-start">
                  <FileText size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">Código</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text">{(book as any).codigo}</p>
                  </div>
                </div>
              )}

              {/* Year */}
              {book.ano && (
                <div className="flex items-start">
                  <Calendar size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">{t('bookDetail.year')}</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text">{book.ano}</p>
                  </div>
                </div>
              )}

              {/* Language */}
              {book.idioma && (
                <div className="flex items-start">
                  <Globe size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">{t('bookDetail.language')}</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text truncate">{translateLanguage(book.idioma)}</p>
                  </div>
                </div>
              )}

              {/* Area */}
              {book.area && (
                <div className="flex items-start">
                  <Tag size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">{t('bookDetail.area')}</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text truncate">
                      {book.area.split(',').map(c => categoryMap[c.trim().toLowerCase()] ?? c.trim()).join(', ')}
                    </p>
                  </div>
                </div>
              )}


              {/* ISBN */}
              {book.isbn && (
                <div className="flex items-start">
                  <FileText size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">ISBN</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text truncate">{book.isbn}</p>
                  </div>
                </div>
              )}

              {/* Publisher */}
              {book.editora && (
                <div className="flex items-start">
                  <Book size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">{t('bookDetail.publisher')}</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text truncate">{book.editora}</p>
                  </div>
                </div>
              )}

              {/* Edition */}
              {book.edicao && (
                <div className="flex items-start">
                  <FileText size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">{t('bookDetail.edition')}</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text">{book.edicao}</p>
                  </div>
                </div>
              )}

              {/* Pages */}
              {book.paginas && (
                <div className="flex items-start">
                  <FileText size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">{t('bookDetail.pages')}</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text">{book.paginas}</p>
                  </div>
                </div>
              )}

              {/* Stock */}
              {book.stock !== undefined && (
                <div className="flex items-start">
                  <Book size={14} className="mr-1.5 md:mr-2 mt-0.5 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-dark-text-muted">{t('bookDetail.availableCopies') || 'Exemplares'}</p>
                    <p className="font-medium text-sm text-gray-900 dark:text-dark-text">{book.stock}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {book.resumo && (
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
              <h3 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-dark-text mb-3 md:mb-4">
                {t('bookDetail.description')}
              </h3>
              <p className="text-sm md:text-base text-gray-700 dark:text-dark-text-secondary leading-relaxed whitespace-pre-line">
                {book.resumo}
              </p>
            </div>
          )}

          {/* Keywords */}
          {book.palavrasChave && book.palavrasChave.length > 0 && (
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
              <h3 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-dark-text mb-3 md:mb-4">
                {t('bookDetail.keywords')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {book.palavrasChave.map((keyword, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 bg-isla-primary/10 text-isla-primary dark:bg-isla-accent/10 dark:text-isla-accent rounded-full text-xs md:text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Books Section */}
      {relatedBooks.length > 0 && (
        <div className="mt-8 md:mt-12">
          <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-dark-text mb-6">
              {t('bookDetail.relatedBooks') || 'Livros Relacionados'}
            </h2>

            <div className="flex gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4" style={{ scrollSnapType: 'x mandatory' }}>
              {relatedBooks.map((relatedBook) => {
                const firstImage = relatedBook.imagens && relatedBook.imagens.length > 0
                  ? relatedBook.imagens[0]
                  : 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="300"%3E%3Crect fill="%23ddd" width="200" height="300"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ESem Imagem%3C/text%3E%3C/svg%3E';

                return (
                  <div
                    key={relatedBook.id}
                    className="group cursor-pointer rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 bg-white dark:bg-dark-bg-tertiary border border-gray-200 dark:border-dark-border flex-none w-[45%] sm:w-auto"
                    style={{ scrollSnapAlign: 'start' }}
                    onClick={() => navigate(`/livro/${relatedBook.id}`)}
                    role="button"
                    tabIndex={0}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        navigate(`/livro/${relatedBook.id}`);
                      }
                    }}
                  >
                    {/* Book Image */}
                    <div className="aspect-[1/1.5] overflow-hidden bg-gray-100 dark:bg-dark-bg-secondary">
                      <img
                        src={firstImage}
                        alt={relatedBook.titulo}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="300"%3E%3Crect fill="%23ddd" width="200" height="300"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ESem Imagem%3C/text%3E%3C/svg%3E';
                        }}
                      />
                    </div>

                    {/* Book Info */}
                    <div className="p-2">
                      <h3 className="font-semibold text-sm text-gray-900 dark:text-dark-text line-clamp-2 mb-1">
                        {relatedBook.titulo}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-dark-text-secondary line-clamp-1 mb-2">
                        {relatedBook.autores.join(', ') || 'Autor desconhecido'}
                      </p>

                      {/* Availability Badge */}
                      <div className="flex items-center">
                        {relatedBook.stock && relatedBook.stock > 0 ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400">
                            {t('common.available') || 'Disponível'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400">
                            {t('common.borrowed') || 'Emprestado'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Citation Modal */}
      <CitationModal
        isOpen={citationModalOpen}
        onClose={() => setCitationModalOpen(false)}
        book={book}
        announce={announce}
      />
    </div>
  );
};