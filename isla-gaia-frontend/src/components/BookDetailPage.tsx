import React, { useState, useEffect } from 'react';
import {
  Book,
  User,
  Calendar,
  Globe,
  FileText,
  Tag,
  MapPin,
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
import { AppBreadcrumb } from './AppBreadcrumb';
import { CitationModal } from './CitationModal';
import { useLanguage } from '../contexts/LanguageContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { ResourceItem } from '../types/library';
import { useToast } from '../hooks/useToast';

interface BookDetailPageProps {
  bookId: string;
  onBack: () => void;
  announce: (message: string) => void;
}

interface BookDetails extends ResourceItem {
  isbn?: string;
  editora?: string;
  edicao?: string;
  paginas?: number;
  subtitulo?: string;
  palavrasChave?: string[];
  imagens?: string[];
  stock?: number;
}

export const BookDetailPage: React.FC<BookDetailPageProps> = ({ bookId, onBack, announce }) => {
  const { t } = useLanguage();
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const toast = useToast();
  const [book, setBook] = useState<BookDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [citationModalOpen, setCitationModalOpen] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  useEffect(() => {
    fetchBookDetails();
  }, [bookId]);

  const fetchBookDetails = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/books/${bookId}`);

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
          localizacao: 'Biblioteca',
          resumo: data.resumo || '',
          isbn: data.isbn,
          editora: data.editora,
          edicao: data.edicao,
          paginas: data.paginas,
          stock: data.stock || 0,
          palavrasChave: [],
          formatosDisponiveis: data.ficheiro_url ? ['Físico', 'PDF'] : ['Físico'],
          avaliacaoAcessibilidade: 'N/A',
          imagens: imagens
        };

        setBook(transformedBook);
        announce(t('bookDetail.loaded'));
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
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-isla-primary mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-dark-text-secondary">{t('common.loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="container mx-auto px-4 py-8">
        <AppBreadcrumb currentView="catalog" />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-2">
              {t('bookDetail.notFound')}
            </h2>
            <p className="text-gray-600 dark:text-dark-text-secondary mb-6">{error}</p>
            <button
              onClick={onBack}
              className="px-6 py-3 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors"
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
    <div className="container mx-auto px-4 py-8">
      <AppBreadcrumb
        currentView="book-detail"
        bookTitle={book.titulo}
        onNavigate={() => onBack()}
      />

      {/* Back Button */}
      <button
        onClick={onBack}
        className="flex items-center text-isla-primary hover:text-isla-primary-dark dark:text-isla-accent dark:hover:text-isla-accent/80 mb-6 transition-colors"
      >
        <ChevronLeft size={20} />
        <span className="ml-1">{t('bookDetail.backToCatalog')}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Image Gallery */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden sticky top-4">
            {hasImages ? (
              <div className="relative">
                {/* Main Image */}
                <div className="aspect-[3/4] bg-gray-100 dark:bg-dark-bg-tertiary">
                  <img
                    src={book.imagens![currentImageIndex]}
                    alt={`${book.titulo} - Imagem ${currentImageIndex + 1}`}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="300"%3E%3Crect fill="%23ddd" width="200" height="300"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ESem Imagem%3C/text%3E%3C/svg%3E';
                    }}
                  />
                </div>

                {/* Navigation Arrows */}
                {book.imagens!.length > 1 && (
                  <>
                    <button
                      onClick={handlePreviousImage}
                      className="absolute left-2 top-1/2 -translate-y-[10%] p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                      aria-label={t('bookDetail.previousImage')}
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-2 top-1/2 -translate-y-[10%] p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                      aria-label={t('bookDetail.nextImage')}
                    >
                      <ChevronRight size={20} />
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
              <div className="aspect-[3/4] bg-gray-100 dark:bg-dark-bg-tertiary flex items-center justify-center">
                <div className="text-center text-gray-400 dark:text-dark-text-muted">
                  <Book size={64} className="mx-auto mb-2" />
                  <p className="text-sm">{t('bookDetail.noImages')}</p>
                </div>
              </div>
            )}

            {/* Thumbnail Gallery */}
            {hasImages && book.imagens!.length > 1 && (
              <div className="p-4 grid grid-cols-4 gap-2">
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
        <div className="lg:col-span-2 space-y-6">
          {/* Title and Actions */}
          <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text mb-2">
              {book.titulo}
            </h1>
            {book.subtitulo && (
              <h2 className="text-xl text-gray-600 dark:text-dark-text-secondary mb-4">
                {book.subtitulo}
              </h2>
            )}

            {/* Authors */}
            <div className="flex items-center text-gray-700 dark:text-dark-text-secondary mb-4">
              <User size={18} className="mr-2" />
              <span className="font-medium">{book.autores.join(', ') || t('bookDetail.unknownAuthor')}</span>
            </div>

            {/* Availability Status */}
            <div className="flex items-center mb-6">
              {getAvailabilityIcon(book.stock && book.stock > 0 ? 'disponivel' : 'emprestado')}
              <span className="ml-2 font-semibold text-gray-900 dark:text-dark-text">
                {book.stock && book.stock > 0
                  ? `${translateAvailability('disponivel')} - ${book.stock} ${book.stock === 1 ? (t('bookDetail.copy') || 'exemplar') : (t('bookDetail.copies') || 'exemplares')}`
                  : translateAvailability('emprestado')}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleToggleFavorite}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  isFavorite(book.id)
                    ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-dark-bg-tertiary dark:text-dark-text dark:hover:bg-gray-700'
                }`}
              >
                <Heart size={18} className="mr-2" fill={isFavorite(book.id) ? 'currentColor' : 'none'} />
                {isFavorite(book.id) ? t('bookDetail.removeFromFavorites') : t('bookDetail.addToFavorites')}
              </button>

              <button
                onClick={() => setCitationModalOpen(true)}
                className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-dark-bg-tertiary dark:text-dark-text dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Quote size={18} className="mr-2" />
                {t('bookDetail.cite')}
              </button>

              <button
                onClick={handleCopyLink}
                className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-dark-bg-tertiary dark:text-dark-text dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Share2 size={18} className="mr-2" />
                {t('bookDetail.share')}
              </button>

              {book.formatosDisponiveis.includes('PDF') && (
                <button className="flex items-center px-4 py-2 bg-isla-primary text-white hover:bg-isla-primary-dark rounded-lg transition-colors">
                  <Download size={18} className="mr-2" />
                  {t('bookDetail.download')}
                </button>
              )}
            </div>
          </div>

          {/* Book Information */}
          <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">
              {t('bookDetail.information')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start">
                <Calendar size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.year')}</p>
                  <p className="font-medium text-gray-900 dark:text-dark-text">{book.ano || 'N/A'}</p>
                </div>
              </div>

              <div className="flex items-start">
                <Globe size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.language')}</p>
                  <p className="font-medium text-gray-900 dark:text-dark-text">{translateLanguage(book.idioma)}</p>
                </div>
              </div>

              <div className="flex items-start">
                <Tag size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.area')}</p>
                  <p className="font-medium text-gray-900 dark:text-dark-text">{book.area}</p>
                </div>
              </div>

              <div className="flex items-start">
                <MapPin size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.location')}</p>
                  <p className="font-medium text-gray-900 dark:text-dark-text">{book.localizacao}</p>
                </div>
              </div>

              {book.isbn && (
                <div className="flex items-start">
                  <FileText size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 dark:text-dark-text-muted">ISBN</p>
                    <p className="font-medium text-gray-900 dark:text-dark-text">{book.isbn}</p>
                  </div>
                </div>
              )}

              {book.editora && (
                <div className="flex items-start">
                  <Book size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.publisher')}</p>
                    <p className="font-medium text-gray-900 dark:text-dark-text">{book.editora}</p>
                  </div>
                </div>
              )}

              {book.edicao && (
                <div className="flex items-start">
                  <FileText size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.edition')}</p>
                    <p className="font-medium text-gray-900 dark:text-dark-text">{book.edicao}</p>
                  </div>
                </div>
              )}

              {book.paginas && (
                <div className="flex items-start">
                  <FileText size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.pages')}</p>
                    <p className="font-medium text-gray-900 dark:text-dark-text">{book.paginas}</p>
                  </div>
                </div>
              )}

              {book.stock !== undefined && (
                <div className="flex items-start">
                  <Book size={18} className="mr-3 mt-1 text-gray-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('bookDetail.availableCopies') || 'Exemplares Disponíveis'}</p>
                    <p className="font-medium text-gray-900 dark:text-dark-text">{book.stock}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {book.resumo && (
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">
                {t('bookDetail.description')}
              </h3>
              <p className="text-gray-700 dark:text-dark-text-secondary leading-relaxed whitespace-pre-line">
                {book.resumo}
              </p>
            </div>
          )}

          {/* Keywords */}
          {book.palavrasChave && book.palavrasChave.length > 0 && (
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-dark-text mb-4">
                {t('bookDetail.keywords')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {book.palavrasChave.map((keyword, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-isla-primary/10 text-isla-primary dark:bg-isla-accent/10 dark:text-isla-accent rounded-full text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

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
