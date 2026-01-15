import React, { useState, useEffect } from 'react';
import { X, Book, ChevronLeft, ChevronRight, BookOpen, FileText, GraduationCap, Monitor, Calendar, Globe, FileEdit, Package, User, Tag, Info, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';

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
    is_novidade?: boolean;
}

interface ViewBookModalProps {
    isOpen: boolean;
    onClose: () => void;
    book: BookItem | null;
}

export const ViewBookModal: React.FC<ViewBookModalProps> = ({ isOpen, onClose, book }) => {
    const { t } = useLanguage();
    useLockBodyScroll(isOpen);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    /**
     * Translates category names from database values to localized strings.
     * Supports both Portuguese and English category names.
     *
     * @param {string} category - The category name from the database
     * @returns {string} The translated category name in the current language, or original if no translation
     *
     * @remarks
     * Case-insensitive matching for flexible database value handling
     */
    const translateCategory = (category: string): string => {
        const categoryKey = category.toLowerCase();
        const translations: { [key: string]: string } = {
            'direito': t('category.direito'),
            'ficção': t('category.ficcao'),
            'literatura portuguesa': t('category.literatura portuguesa'),
            'poesia': t('category.poesia'),
            'programação': t('category.programacao'),
            'tecnologia': t('category.tecnologia'),
            'geral': t('category.geral'),
            'multidisciplinar': t('category.multidisciplinar'),
            'gestão e economia': t('nav.management'),
            'tecnologia e multimédia': t('nav.technology'),
            'turismo e hotelaria': t('nav.tourism'),
            'comunicação': t('nav.communication')
        };
        return translations[categoryKey] || category;
    };

    /**
     * Translates book condition from database values to localized strings with icons.
     * Returns an object with the translated label and corresponding color/style.
     *
     * @param {string} condicao - The condition value from the database
     * @returns {Object} Object with label and className for styling
     */
    const getConditionInfo = (condicao: string | undefined) => {
        if (!condicao) {
            return null;
        }

        const conditionKey = condicao.toLowerCase();

        const conditions: { [key: string]: { label: string; icon: string; style: string } } = {
            'novo': {
                label: '✨ Novo',
                icon: 'novo',
                style: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
            },
            'bom': {
                label: '✓ Bom',
                icon: 'bom',
                style: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
            },
            'aceitavel': {
                label: '~ Aceitável',
                icon: 'aceitavel',
                style: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
            },
            'danificado': {
                label: '⚠ Danificado',
                icon: 'danificado',
                style: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
            }
        };

        return conditions[conditionKey] || null;
    };

    // Reset image index when book changes or modal opens
    useEffect(() => {
        setCurrentImageIndex(0);
    }, [book?.id, isOpen]);

    if (!isOpen || !book) return null;

    // Parse images from the imagens field
    const images: string[] = [];
    if (book.imagens) {
        try {
            // If imagens is a JSON string or already an array
            const parsed =
            typeof book.imagens === 'string'
                ? JSON.parse(book.imagens)
                : book.imagens;

            if (Array.isArray(parsed)) {
            const validImages = (parsed as unknown[])
                .filter((img): img is string => typeof img === 'string' && img.trim() !== '');
            images.push(...validImages);
            }
        } catch (e) {
            // If it's a non-JSON string (comma-separated)
            if (typeof book.imagens === 'string') {
            const splitImages = book.imagens
                .split(',')
                .map((img) => img.trim())
                .filter((img) => img);
            images.push(...splitImages);
            } else if (Array.isArray(book.imagens)) {
            // Handles case where imagens is already an array
            const validImages = (book.imagens as unknown[])
                .filter((img): img is string => typeof img === 'string' && img.trim() !== '');
            images.push(...validImages);
            }
        }
    }


    /**
     * Navigates to the next image in the carousel.
     * Wraps around to the first image when reaching the end.
     *
     * @sideEffects
     * - Updates currentImageIndex state with modulo arithmetic for circular navigation
     */
    const nextImage = () => {
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
    };

    /**
     * Navigates to the previous image in the carousel.
     * Wraps around to the last image when at the beginning.
     *
     * @sideEffects
     * - Updates currentImageIndex state with modulo arithmetic for circular navigation
     */
    const prevImage = () => {
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    /**
     * Returns the appropriate icon component based on the book's resource type.
     * Icons provide visual indication of resource type (book, article, thesis, etc.).
     *
     * @returns {JSX.Element} A Lucide icon component matching the resource type
     *
     * @remarks
     * Icon mapping:
     * - book → Book icon
     * - article → FileText icon
     * - thesis → GraduationCap icon
     * - ebook → Monitor icon
     * - default → BookOpen icon
     */
    const getTypeIcon = () => {
        switch (book.tipo) {
            case 'book':
                return <Book size={24} className="text-white" />;
            case 'article':
                return <FileText size={24} className="text-white" />;
            case 'thesis':
                return <GraduationCap size={24} className="text-white" />;
            case 'ebook':
                return <Monitor size={24} className="text-white" />;
            default:
                return <BookOpen size={24} className="text-white" />;
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 transition-colors"
                        aria-label="Fechar"
                    >
                        <X size={20} />
                    </button>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                            {getTypeIcon()}
                        </div>
                        <div className="flex-1 pt-1">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                {t('viewBook.title')}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                {t('viewBook.subtitle')}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                        {/* Images Section */}
                        <div className="lg:col-span-2">
                            <div className="sticky top-0">
                                {images.length > 0 ? (
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-2xl p-4 border border-gray-200 dark:border-dark-border">
                                        <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-white dark:bg-dark-bg">
                                            <img
                                                src={images[currentImageIndex]}
                                                alt={`${book.titulo} - Image ${currentImageIndex + 1}`}
                                                className="w-full h-full object-contain"
                                            />
                                            {images.length > 1 && (
                                                <>
                                                    <button
                                                        onClick={prevImage}
                                                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-isla-primary hover:bg-isla-primary-dark text-white rounded-full p-2 shadow-lg transition-all hover:scale-110"
                                                    >
                                                        <ChevronLeft size={20} />
                                                    </button>
                                                    <button
                                                        onClick={nextImage}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-isla-primary hover:bg-isla-primary-dark text-white rounded-full p-2 shadow-lg transition-all hover:scale-110"
                                                    >
                                                        <ChevronRight size={20} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                        {images.length > 1 && (
                                            <div className="flex justify-center items-center mt-4 space-x-2">
                                                {images.map((_, index) => (
                                                    <button
                                                        key={index}
                                                        onClick={() => setCurrentImageIndex(index)}
                                                        className={`h-2 rounded-full transition-all ${
                                                            index === currentImageIndex
                                                                ? 'w-8 bg-isla-primary'
                                                                : 'w-2 bg-gray-300 dark:bg-dark-border hover:bg-gray-400'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="aspect-[3/4] bg-gray-100 dark:bg-dark-bg-tertiary rounded-2xl flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-dark-border">
                                        <Book size={64} className="text-gray-400 mb-4" />
                                        <p className="text-sm text-gray-500 dark:text-dark-text-muted">{t('viewBook.noImage')}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Details Section */}
                        <div className="lg:col-span-3 space-y-6">
                            {/* Title Card */}
                            <div className="bg-gradient-to-br from-isla-primary/5 to-isla-primary-dark/5 dark:from-isla-primary/10 dark:to-isla-primary-dark/10 rounded-2xl p-6 border border-isla-primary/20 dark:border-isla-primary/30">
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-2">
                                    {book.titulo}
                                </h3>
                                {book.subtitulo && (
                                    <p className="text-lg text-gray-600 dark:text-dark-text-secondary">
                                        {book.subtitulo}
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-2 mt-4">
                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                        book.stock && book.stock > 0
                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                    }`}>
                                        <Package size={14} className="mr-1" />
                                        {book.stock && book.stock > 0
                                            ? `${t('viewBook.available')} (${book.stock})`
                                            : t('viewBook.unavailable')}
                                    </span>
                                    {book.codigo && (
                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-dark-bg-tertiary dark:text-dark-text">
                                            #{book.codigo}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Info Cards */}
                            <div className="grid grid-cols-2 gap-4">
                                {book.isbn && (
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-4 border border-gray-200 dark:border-dark-border">
                                        <div className="flex items-center mb-2">
                                            <Book size={16} className="text-isla-primary mr-2" />
                                            <span className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted uppercase">ISBN</span>
                                        </div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text">{book.isbn}</p>
                                    </div>
                                )}
                                {book.ano && (
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-4 border border-gray-200 dark:border-dark-border">
                                        <div className="flex items-center mb-2">
                                            <Calendar size={16} className="text-isla-primary mr-2" />
                                            <span className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted uppercase">{t('viewBook.year')}</span>
                                        </div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text">{book.ano}</p>
                                    </div>
                                )}
                                {book.edicao && (
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-4 border border-gray-200 dark:border-dark-border">
                                        <div className="flex items-center mb-2">
                                            <FileEdit size={16} className="text-isla-primary mr-2" />
                                            <span className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted uppercase">{t('viewBook.edition')}</span>
                                        </div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text">{book.edicao}</p>
                                    </div>
                                )}
                                {book.idioma && (
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-4 border border-gray-200 dark:border-dark-border">
                                        <div className="flex items-center mb-2">
                                            <Globe size={16} className="text-isla-primary mr-2" />
                                            <span className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted uppercase">{t('viewBook.language')}</span>
                                        </div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                            {book.idioma === 'portuguese' ? t('language.portuguese') :
                                            book.idioma === 'english' ? t('language.english') :
                                            book.idioma === 'spanish' ? t('language.spanish') :
                                            book.idioma === 'french' ? t('language.french') : book.idioma}
                                        </p>
                                    </div>
                                )}
                                {book.paginas && (
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-4 border border-gray-200 dark:border-dark-border">
                                        <div className="flex items-center mb-2">
                                            <FileText size={16} className="text-isla-primary mr-2" />
                                            <span className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted uppercase">{t('viewBook.pages')}</span>
                                        </div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text">{book.paginas}</p>
                                    </div>
                                )}
                                {book.editora && (
                                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-4 border border-gray-200 dark:border-dark-border">
                                        <div className="flex items-center mb-2">
                                            <Info size={16} className="text-isla-primary mr-2" />
                                            <span className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted uppercase">{t('viewBook.publisher')}</span>
                                        </div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-dark-text">{book.editora}</p>
                                    </div>
                                )}
                            </div>

                            {/* Authors */}
                            {book.autores && (
                                <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-5 border border-gray-200 dark:border-dark-border">
                                    <div className="flex items-center mb-3">
                                        <User size={18} className="text-isla-primary mr-2" />
                                        <h4 className="text-sm font-bold text-gray-900 dark:text-dark-text uppercase tracking-wide">
                                            {t('viewBook.authors')}
                                        </h4>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {book.autores.split(',').map((author, index) => (
                                            <span
                                                key={index}
                                                className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20 dark:text-isla-primary-light border border-isla-primary/20"
                                            >
                                                {author.trim()}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Categories */}
                            {book.categorias && (
                                <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-5 border border-gray-200 dark:border-dark-border">
                                    <div className="flex items-center mb-3">
                                        <Tag size={18} className="text-isla-primary mr-2" />
                                        <h4 className="text-sm font-bold text-gray-900 dark:text-dark-text uppercase tracking-wide">
                                            {t('viewBook.categories')}
                                        </h4>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {book.categorias.split(',').map((category, index) => (
                                            <span
                                                key={index}
                                                className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                                            >
                                                {translateCategory(category.trim())}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Book Condition */}
                            {book.condicao && (
                                <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-5 border border-gray-200 dark:border-dark-border">
                                    <div className="flex items-center mb-3">
                                        <AlertCircle size={18} className="text-isla-primary mr-2" />
                                        <h4 className="text-sm font-bold text-gray-900 dark:text-dark-text uppercase tracking-wide">
                                            {t('viewBook.condition') || 'Condição Física'}
                                        </h4>
                                    </div>
                                    <div className="space-y-3">
                                        {(() => {
                                            const conditionInfo = getConditionInfo(book.condicao);
                                            return conditionInfo ? (
                                                <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium border ${conditionInfo.style}`}>
                                                    {conditionInfo.label}
                                                </span>
                                            ) : null;
                                        })()}
                                        {book.notas_condicao && (
                                            <div>
                                                <p className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted uppercase mb-2">
                                                    {t('viewBook.notes') || 'Observações'}
                                                </p>
                                                <p className="text-sm text-gray-700 dark:text-dark-text-secondary leading-relaxed whitespace-pre-wrap">
                                                    {book.notas_condicao}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Novidade Badge */}
                            {Boolean(book.is_novidade) && (
                                <div className="bg-gradient-to-r from-isla-primary/10 to-isla-secondary/10 dark:from-isla-primary/20 dark:to-isla-secondary/20 rounded-xl p-5 border border-isla-primary/30 dark:border-isla-primary/40">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">✨</span>
                                            <div>
                                                <p className="text-sm font-bold text-isla-primary dark:text-isla-accent uppercase tracking-wide">
                                                    Livro em Destaque
                                                </p>
                                                <p className="text-xs text-gray-600 dark:text-dark-text-secondary mt-1">
                                                    Este livro está destaque na página de Novidades
                                                </p>
                                            </div>
                                        </div>
                                        <span className="px-4 py-2 bg-isla-primary text-white text-xs font-bold rounded-lg">
                                            Novidade
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Summary */}
                            {book.resumo && (
                                <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-5 border border-gray-200 dark:border-dark-border">
                                    <h4 className="text-sm font-bold text-gray-900 dark:text-dark-text uppercase tracking-wide mb-3">
                                        {t('viewBook.summary')}
                                    </h4>
                                    <p className="text-sm text-gray-700 dark:text-dark-text-secondary leading-relaxed">
                                        {book.resumo}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
