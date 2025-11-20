import React, { useState, useEffect } from 'react';
import { X, Book, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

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
}

interface ViewBookModalProps {
    isOpen: boolean;
    onClose: () => void;
    book: BookItem | null;
}

export const ViewBookModal: React.FC<ViewBookModalProps> = ({ isOpen, onClose, book }) => {
    const { t } = useLanguage();
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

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


    const nextImage = () => {
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
    };

    const prevImage = () => {
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white dark:bg-dark-bg-secondary border-b border-gray-200 dark:border-dark-border px-6 py-4 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.view') || 'Ver'} {t('type.book') || 'Livro'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-dark-text"
                    >
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Images Section */}
                        <div>
                            {images.length > 0 ? (
                                <div>
                                    <div className="relative">
                                        <img
                                            src={images[currentImageIndex]}
                                            alt={`${book.titulo} - Image ${currentImageIndex + 1}`}
                                            className="w-full h-96 object-contain rounded-lg border border-gray-300 dark:border-dark-border"
                                        />
                                        {images.length > 1 && (
                                            <>
                                                <button
                                                    onClick={prevImage}
                                                    className="absolute left-2 top-1/2 -translate-y-[10%] bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded-full p-2"
                                                >
                                                    <ChevronLeft size={24} />
                                                </button>
                                                <button
                                                    onClick={nextImage}
                                                    className="absolute right-2 top-1/2 -translate-y-[10%] bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded-full p-2"
                                                >
                                                    <ChevronRight size={24} />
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
                                                    className={`w-3 h-3 rounded-full transition-colors ${
                                                        index === currentImageIndex
                                                            ? 'bg-isla-primary'
                                                            : 'bg-gray-300 dark:bg-dark-bg-tertiary'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="w-full h-96 bg-gray-200 dark:bg-dark-bg-tertiary rounded-lg flex items-center justify-center">
                                    <Book size={64} className="text-gray-400" />
                                </div>
                            )}
                        </div>

                        {/* Details Section */}
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                    {book.titulo}
                                </h3>
                                {book.subtitulo && (
                                    <p className="text-lg text-gray-600 dark:text-dark-text-secondary">
                                        {book.subtitulo}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {book.codigo && <InfoItem label="Código" value={book.codigo} />}
                                <InfoItem
                                    label={t('common.type') || 'Tipo'}
                                    value={
                                        book.tipo === 'book' ? t('resourceType.book') || 'Livro' :
                                        book.tipo === 'article' ? t('resourceType.article') || 'Artigo' :
                                        book.tipo === 'thesis' ? t('resourceType.thesis') || 'Tese' :
                                        book.tipo === 'ebook' ? t('resourceType.ebook') || 'E-book' : book.tipo
                                    }
                                />
                                <InfoItem
                                    label={t('common.status') || 'Estado'}
                                    value={
                                        book.stock && book.stock > 0
                                            ? `${t('common.available') || 'Disponível'} (${book.stock})`
                                            : (t('common.unavailable') || 'Indisponível')
                                    }
                                />
                                {book.stock !== undefined && (
                                    <InfoItem 
                                        label={t('adminPanel.stock') || 'Stock'} 
                                        value={book.stock.toString()} 
                                    />
                                )}
                                {book.isbn && <InfoItem label="ISBN" value={book.isbn} />}
                                {book.ano && <InfoItem label={t('common.year') || 'Ano'} value={book.ano.toString()} />}
                                {book.edicao && <InfoItem label={t('adminPanel.edition') || 'Edição'} value={book.edicao} />}
                                {book.idioma && <InfoItem
                                    label={t('common.language') || 'Idioma'}
                                    value={
                                        book.idioma === 'portuguese' ? 'Português' :
                                        book.idioma === 'english' ? 'English' :
                                        book.idioma === 'spanish' ? 'Español' :
                                        book.idioma === 'french' ? 'Français' :
                                        book.idioma
                                    }
                                />}
                                {book.paginas && <InfoItem label={t('adminPanel.pages') || 'Páginas'} value={book.paginas.toString()} />}
                                {book.editora && <InfoItem label={t('adminPanel.publisher') || 'Editora'} value={book.editora} />}
                            </div>

                            {book.autores && (
                                <div>
                                    <h4 className="text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider mb-1">
                                        {t('common.authors') || 'Autores'}
                                    </h4>
                                    <p className="text-sm text-gray-900 dark:text-dark-text">
                                        {book.autores}
                                    </p>
                                </div>
                            )}

                            {book.categorias && (
                                <div>
                                    <h4 className="text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider mb-1">
                                        {t('adminPanel.categories') || 'Categorias'}
                                    </h4>
                                    <p className="text-sm text-gray-900 dark:text-dark-text">
                                        {translateCategory(book.categorias)}
                                    </p>
                                </div>
                            )}

                            {book.resumo && (
                                <div>
                                    <h4 className="text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider mb-1">
                                        {t('adminPanel.summary') || 'Resumo'}
                                    </h4>
                                    <p className="text-sm text-gray-900 dark:text-dark-text">
                                        {book.resumo}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end mt-6">
                        <button
                            onClick={onClose}
                            className="px-6 py-2 bg-gray-200 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-lg hover:bg-gray-300 dark:hover:bg-dark-bg transition-colors"
                        >
                            {t('common.close') || 'Fechar'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

interface InfoItemProps {
    label: string;
    value: string;
}

const InfoItem: React.FC<InfoItemProps> = ({ label, value }) => (
    <div>
        <h4 className="text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider mb-1">
            {label}
        </h4>
        <p className="text-sm text-gray-900 dark:text-dark-text">
            {value}
        </p>
    </div>
);
