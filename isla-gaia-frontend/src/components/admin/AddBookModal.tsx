import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Upload, Search, Check, Tag, User, BookOpen, Book, FileText, GraduationCap, Monitor, ChevronDown, GripVertical } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';

interface Category {
    id: number;
    nome: string;
    descricao?: string;
    parent_id?: number;
}

interface Author {
    id: number;
    nome: string;
    bio?: string;
}

interface AddBookModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
}

export const AddBookModal: React.FC<AddBookModalProps> = ({ isOpen, onClose, onSuccess, announce }) => {
    const { t } = useLanguage();
    useLockBodyScroll(isOpen);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const [authors, setAuthors] = useState<Author[]>([]);
    const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
    const [showNewAuthorModal, setShowNewAuthorModal] = useState(false);
    const [authorSearch, setAuthorSearch] = useState('');
    const [categorySearch, setCategorySearch] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const [isTypeSelectOpen, setIsTypeSelectOpen] = useState(false);
    const [draggedImageIndex, setDraggedImageIndex] = useState<number | null>(null);
    const [touchStartIndex, setTouchStartIndex] = useState<number | null>(null);
    const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
    const [isDraggingActive, setIsDraggingActive] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [formData, setFormData] = useState({
        tipo: 'book',
        codigo: '',
        titulo: '',
        subtitulo: '',
        resumo: '',
        isbn: '',
        ano: '',
        edicao: '',
        idioma: 'portuguese',
        paginas: '',
        editora: '',
        stock: '0',
        categories: [] as number[],
        authors: [] as number[],
        images: [] as string[],
        condicao: 'bom',
        notas_condicao: '',
        is_novidade: false
    });
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        if (isOpen) {
            fetchCategories();
            fetchAuthors();
        }
    }, [isOpen]);

    const fetchCategories = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/categories`, {
                headers: getAuthHeaders(),
                credentials: 'include'
            });
            if (response.ok) {
                const data = await response.json();
                setCategories(data);
            }
        } catch (error) {
            console.error('Erro ao buscar categorias:', error);
        }
    };

    const fetchAuthors = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/authors`, {
                headers: getAuthHeaders(),
                credentials: 'include'
            });
            if (response.ok) {
                const data = await response.json();
                setAuthors(data);
            }
        } catch (error) {
            console.error('Erro ao buscar autores:', error);
        }
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const files = Array.from(e.dataTransfer.files);
        files.forEach((file, index) => {
            if (formData.images.length + index < 3 && file.type.startsWith('image/')) {
                processImageFile(file, formData.images.length + index);
            }
        });
    };

    const processImageFile = (file: File, index: number) => {
        if (!file.type.startsWith('image/')) {
            announce(t('addBook.invalidImageFile'));
            return;
        }
        if (file.size > 20 * 1024 * 1024) {
            announce(t('addBook.imageTooLarge'));
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = reader.result as string;
            setImagePreviews(prev => {
                const newPreviews = [...prev];
                newPreviews[index] = base64String;
                return newPreviews;
            });
            setFormData(prev => {
                const newImages = [...prev.images];
                newImages[index] = base64String;
                return { ...prev, images: newImages };
            });
        };
        reader.readAsDataURL(file);
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        files.forEach((file, index) => {
            if (formData.images.length + index < 3) {
                processImageFile(file, formData.images.length + index);
            }
        });
    };

    const handleRemoveImage = (index: number) => {
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
        setFormData(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    const handleImageDragStart = (index: number) => {
        setDraggedImageIndex(index);
        setIsDraggingActive(true);
    };

    const handleImageDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        e.stopPropagation();

        // OTIMIZAÇÃO: Comentado para evitar re-renders excessivos. 
        // O HTML5 Drag and Drop nativo já gere o visual do elemento arrastado.
        // setDragPosition({ x: e.clientX, y: e.clientY });

        if (draggedImageIndex === null || draggedImageIndex === index) return;

        const newPreviews = [...imagePreviews];
        const newImages = [...formData.images];

        const draggedPreview = newPreviews.splice(draggedImageIndex, 1)[0];
        const draggedImage = newImages.splice(draggedImageIndex, 1)[0];

        const newIndex = index > draggedImageIndex ? index - 1 : index;

        newPreviews.splice(newIndex, 0, draggedPreview);
        newImages.splice(newIndex, 0, draggedImage);

        setImagePreviews(newPreviews);
        setFormData(prev => ({
            ...prev,
            images: newImages
        }));
        setDraggedImageIndex(newIndex);
    };

    const handleImageDragEnd = () => {
        setDraggedImageIndex(null);
        setIsDraggingActive(false);
    };

    const handleImageTouchStart = (index: number) => {
        setTouchStartIndex(index);
        setIsDraggingActive(true);
    };

    const handleImageTouchMove = (e: React.TouchEvent) => {
        if (touchStartIndex === null) return;
        const touch = e.touches[0];
        if (!touch) return;

        setDragPosition({ x: touch.clientX, y: touch.clientY });

        const elementAtTouch = document.elementFromPoint(touch.clientX, touch.clientY);
        if (!elementAtTouch) return;

        const imageContainer = elementAtTouch.closest('[data-image-index]') as HTMLElement | null;
        if (!imageContainer) return;

        const currentIndex = parseInt(imageContainer.getAttribute('data-image-index') || '-1');
        if (currentIndex === -1 || currentIndex === touchStartIndex) return;

        const newPreviews = [...imagePreviews];
        const newImages = [...formData.images];

        const touchedPreview = newPreviews.splice(touchStartIndex, 1)[0];
        const touchedImage = newImages.splice(touchStartIndex, 1)[0];

        const newIndex = currentIndex > touchStartIndex ? currentIndex - 1 : currentIndex;

        newPreviews.splice(newIndex, 0, touchedPreview);
        newImages.splice(newIndex, 0, touchedImage);

        setImagePreviews(newPreviews);
        setFormData(prev => ({ ...prev, images: newImages }));
        setTouchStartIndex(newIndex);
    };

    const handleImageTouchEnd = () => {
        setTouchStartIndex(null);
        setIsDraggingActive(false);
    };

    const filteredAuthors = authors.filter(author =>
        author.nome.toLowerCase().includes(authorSearch.toLowerCase())
    );

    const filteredCategories = categories.filter(category =>
        category.nome.toLowerCase().includes(categorySearch.toLowerCase())
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const bookData = {
                ...formData,
                ano: formData.ano ? parseInt(formData.ano) : undefined,
                paginas: formData.paginas ? parseInt(formData.paginas) : undefined,
                stock: formData.stock ? parseInt(formData.stock) : 0,
                imagens: JSON.stringify(formData.images),
                condicao: formData.condicao,
                notas_condicao: formData.notas_condicao || null,
                is_novidade: formData.is_novidade === true
            };

            delete (bookData as any).images;

            const response = await fetch(`${API_BASE_URL}/books`, {
                method: 'POST',
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify(bookData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || t('addBook.errorCreating'));
            }

            announce(t('adminPanel.bookCreated'));
            onSuccess();
            handleClose();
        } catch (error: any) {
            console.error('Erro ao criar livro:', error);
            announce(error.message || t('addBook.errorCreating'));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setFormData({
            tipo: 'book',
            codigo: '',
            titulo: '',
            subtitulo: '',
            resumo: '',
            isbn: '',
            ano: '',
            edicao: '',
            idioma: 'portuguese',
            paginas: '',
            editora: '',
            stock: '0',
            categories: [],
            authors: [],
            images: [],
            condicao: 'bom',
            notas_condicao: '',
            is_novidade: false
        });
        setImagePreviews([]);
        setAuthorSearch('');
        setCategorySearch('');
        onClose();
    };

    const handleCategoryToggle = (categoryId: number) => {
        setFormData(prev => ({
            ...prev,
            categories: prev.categories.includes(categoryId)
                ? prev.categories.filter(id => id !== categoryId)
                : [...prev.categories, categoryId]
        }));
    };

    const handleAuthorToggle = (authorId: number) => {
        setFormData(prev => ({
            ...prev,
            authors: prev.authors.includes(authorId)
                ? prev.authors.filter(id => id !== authorId)
                : [...prev.authors, authorId]
        }));
    };

    const handleNewCategoryCreated = (newCategoryId?: number) => {
        fetchCategories();
        setShowNewCategoryModal(false);
        if (newCategoryId && !formData.categories.includes(newCategoryId)) {
            setFormData(prev => ({ ...prev, categories: [...prev.categories, newCategoryId] }));
        }
    };

    const handleNewAuthorCreated = (newAuthorId?: number) => {
        fetchAuthors();
        setShowNewAuthorModal(false);
        if (newAuthorId && !formData.authors.includes(newAuthorId)) {
            setFormData(prev => ({ ...prev, authors: [...prev.authors, newAuthorId] }));
        }
    };

    if (!isOpen) return null;

    return (
        <>
            {/* OTIMIZAÇÃO: Dragging Ghost Element apenas para touch, já que para mouse usámos drag-and-drop nativo */}
            {isDraggingActive && draggedImageIndex !== null && touchStartIndex !== null && (
                <div
                    className="fixed pointer-events-none z-[60] w-24 h-32 rounded-lg shadow-2xl overflow-hidden bg-white/90"
                    style={{
                        left: `${dragPosition.x - 48}px`,
                        top: `${dragPosition.y - 64}px`,
                        opacity: 0.9,
                        transform: 'scale(1.1)',
                        transition: 'none'
                    }}
                >
                    <img
                        src={imagePreviews[draggedImageIndex] || ''}
                        alt="Dragging"
                        className="w-full h-full object-cover"
                    />
                </div>
            )}

            {/* OTIMIZAÇÃO: Removido backdrop-blur-sm e aumentado opacity */}
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 transition-opacity">
                <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col transform transition-all">
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                        <button
                            onClick={handleClose}
                            className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 transition-colors"
                            aria-label={t('common.close')}
                        >
                            <X size={20} />
                        </button>

                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                <BookOpen size={24} className="text-white" />
                            </div>
                            <div className="flex-1 pt-1">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                    {t('addBook.title')}
                                </h2>
                                <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                    {t('addBook.subtitle')}
                                </p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                        <div className="p-8 space-y-8">
                            {/* Section 1: Basic Information */}
                            <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                    <div className="w-8 h-8 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-sm font-bold">1</div>
                                    {t('addBook.basicInfo')}
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.resourceType')} *
                                        </label>
                                        <div className="relative">
                                            <select
                                                id="book-tipo"
                                                name="tipo"
                                                value={formData.tipo}
                                                onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                                                onFocus={() => setIsTypeSelectOpen(true)}
                                                onBlur={() => setIsTypeSelectOpen(false)}
                                                className="w-full pl-11 pr-10 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all appearance-none cursor-pointer"
                                                required
                                            >
                                                <option value="book">{t('type.book')}</option>
                                                <option value="article">{t('type.article')}</option>
                                                <option value="thesis">{t('type.thesis')}</option>
                                                <option value="ebook">{t('type.ebook')}</option>
                                            </select>
                                            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                                {formData.tipo === 'book' && <Book size={20} className="text-isla-primary" />}
                                                {formData.tipo === 'article' && <FileText size={20} className="text-isla-primary" />}
                                                {formData.tipo === 'thesis' && <GraduationCap size={20} className="text-isla-primary" />}
                                                {formData.tipo === 'ebook' && <Monitor size={20} className="text-isla-primary" />}
                                            </div>
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                                <ChevronDown
                                                    size={20}
                                                    className={`text-gray-400 transition-transform duration-200 ${isTypeSelectOpen ? 'rotate-180' : ''}`}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.resourceCode')}
                                        </label>
                                        <input
                                            type="text"
                                            id="book-codigo"
                                            name="codigo"
                                            value={formData.codigo}
                                            onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder={t('addBook.resourceCodePlaceholder')}
                                            maxLength={20}
                                        />
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('addBook.bookTitle')} *
                                    </label>
                                    <input
                                        type="text"
                                        id="book-titulo"
                                        name="titulo"
                                        value={formData.titulo}
                                        onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        placeholder={t('addBook.bookTitlePlaceholder')}
                                        required
                                    />
                                </div>

                                <div className="mt-6">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('addBook.subtitle')}
                                    </label>
                                    <input
                                        type="text"
                                        id="book-subtitulo"
                                        name="subtitulo"
                                        value={formData.subtitulo}
                                        onChange={(e) => setFormData({ ...formData, subtitulo: e.target.value })}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        placeholder={t('addBook.subtitlePlaceholder')}
                                    />
                                </div>

                                <div className="mt-6">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('addBook.summary')}
                                    </label>
                                    <textarea
                                        id="book-resumo"
                                        name="resumo"
                                        value={formData.resumo}
                                        onChange={(e) => setFormData({ ...formData, resumo: e.target.value })}
                                        rows={4}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                                        placeholder={t('addBook.summaryPlaceholder')}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.isbn')}
                                        </label>
                                        <input
                                            type="text"
                                            id="book-isbn"
                                            name="isbn"
                                            value={formData.isbn}
                                            onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder={t('addBook.isbnPlaceholder')}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.year')}
                                        </label>
                                        <input
                                            type="number"
                                            id="book-ano"
                                            name="ano"
                                            value={formData.ano}
                                            onChange={(e) => setFormData({ ...formData, ano: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder={t('addBook.yearPlaceholder')}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.edition')}
                                        </label>
                                        <input
                                            type="text"
                                            id="book-edicao"
                                            name="edicao"
                                            value={formData.edicao}
                                            onChange={(e) => setFormData({ ...formData, edicao: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder={t('addBook.editionPlaceholder')}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.pages')}
                                        </label>
                                        <input
                                            type="number"
                                            id="book-paginas"
                                            name="paginas"
                                            value={formData.paginas}
                                            onChange={(e) => setFormData({ ...formData, paginas: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder={t('addBook.pagesPlaceholder')}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.language')}
                                        </label>
                                        <select
                                            id="book-idioma"
                                            name="idioma"
                                            value={formData.idioma}
                                            onChange={(e) => setFormData({ ...formData, idioma: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        >
                                            <option value="portuguese">🇵🇹 {t('language.portuguese')}</option>
                                            <option value="english">🇬🇧 {t('language.english')}</option>
                                            <option value="spanish">🇪🇸 {t('language.spanish')}</option>
                                            <option value="french">🇫🇷 {t('language.french')}</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.publisher')}
                                        </label>
                                        <input
                                            type="text"
                                            id="book-editora"
                                            name="editora"
                                            value={formData.editora}
                                            onChange={(e) => setFormData({ ...formData, editora: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder={t('addBook.publisherPlaceholder')}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.stock')} *
                                        </label>
                                        <input
                                            type="number"
                                            id="book-stock"
                                            name="stock"
                                            min="0"
                                            value={formData.stock}
                                            onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder={t('addBook.stockPlaceholder')}
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Book Condition Section */}
                                <div className="mt-6 pt-6 border-t border-gray-300 dark:border-dark-border">
                                    <h4 className="text-base font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                        <span className="text-isla-primary mr-2">●</span>
                                        {t('addBook.conditionSection')}
                                    </h4>
                                    <p className="text-xs text-gray-500 dark:text-dark-text-muted mb-4">
                                        {t('addBook.conditionNote')}
                                    </p>

                                    <div className="mb-6">
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.condition')} *
                                        </label>
                                        <select
                                            id="book-condicao"
                                            name="condicao"
                                            value={formData.condicao}
                                            onChange={(e) => setFormData({ ...formData, condicao: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            required
                                        >
                                            <option value="novo">{t('bookCondition.novo')}</option>
                                            <option value="bom">{t('bookCondition.bom')}</option>
                                            <option value="aceitavel">{t('bookCondition.aceitavel')}</option>
                                            <option value="danificado">{t('bookCondition.danificado')}</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('addBook.conditionNotes')}
                                        </label>
                                        <textarea
                                            id="book-notas-condicao"
                                            name="notas_condicao"
                                            value={formData.notas_condicao}
                                            onChange={(e) => setFormData({ ...formData, notas_condicao: e.target.value })}
                                            rows={3}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                                            placeholder={t('addBook.conditionNotesPlaceholder')}
                                        />
                                    </div>

                                    {/* Novidade Toggle */}
                                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-dark-border">
                                        <label className="flex items-center gap-4 cursor-pointer">
                                            <div className="flex-1">
                                                <p className="text-sm font-semibold text-gray-700 dark:text-dark-text">
                                                    {t('addBook.markAsFeatured')}
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-1">
                                                    {t('addBook.featuredDescription')}
                                                </p>
                                            </div>
                                            <div className={`relative w-14 h-8 rounded-full transition-colors ${formData.is_novidade ? 'bg-isla-primary' : 'bg-gray-300 dark:bg-dark-border'}`}>
                                                <input
                                                    type="checkbox"
                                                    checked={formData.is_novidade}
                                                    onChange={(e) => setFormData({ ...formData, is_novidade: e.target.checked })}
                                                    className="sr-only"
                                                />
                                                <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform ${formData.is_novidade ? 'translate-x-6' : ''}`}></div>
                                            </div>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Section 2: Images */}
                            <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                    <div className="w-8 h-8 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-sm font-bold">2</div>
                                    {t('addBook.imagesSection')}
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-dark-text-muted mb-6">
                                    {t('addBook.imagesDescription')}
                                </p>

                                {/* Drag and Drop Zone */}
                                <div
                                    onDragEnter={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDragOver={handleDrag}
                                    onDrop={handleDrop}
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`relative border-3 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 ${
                                        dragActive
                                            ? 'border-isla-primary bg-isla-primary/5 scale-[1.02]'
                                            : 'border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary hover:border-isla-primary hover:bg-isla-primary/5'
                                    }`}
                                >
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        onChange={handleFileInput}
                                        className="hidden"
                                    />
                                    <Upload className={`mx-auto mb-4 ${dragActive ? 'text-isla-primary' : 'text-gray-400'}`} size={48} />
                                    <p className="text-lg font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {dragActive ? t('addBook.dropImages') : t('addBook.dragImages')}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-dark-text-muted">
                                        {t('addBook.imageFormats')}
                                    </p>
                                </div>

                                {/* Image Previews */}
                                {imagePreviews.length > 0 && (
                                    <div className="mt-6">
                                        <p className="text-sm text-gray-600 dark:text-dark-text-muted mb-3 flex items-center">
                                            <GripVertical size={16} className="mr-1" />
                                            {t('addBook.reorderImages')}
                                        </p>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 gap-3 sm:gap-4">
                                            {imagePreviews.map((preview, index) => (
                                                <div
                                                    key={index}
                                                    data-image-index={index}
                                                    draggable
                                                    onDragStart={() => handleImageDragStart(index)}
                                                    onDragOver={(e) => handleImageDragOver(e, index)}
                                                    onDragEnd={handleImageDragEnd}
                                                    onTouchStart={() => handleImageTouchStart(index)}
                                                    onTouchMove={handleImageTouchMove}
                                                    onTouchEnd={handleImageTouchEnd}
                                                    className={`relative group cursor-move ${
                                                        draggedImageIndex === index || touchStartIndex === index ? 'opacity-50 scale-95' : ''
                                                    } transition-all duration-200`}
                                                    style={{ touchAction: 'none' }}
                                                >
                                                    <div className="aspect-video sm:aspect-[3/4] rounded-xl overflow-hidden border-2 border-gray-200 dark:border-dark-border bg-gray-100 dark:bg-dark-bg">
                                                        <img
                                                            src={preview}
                                                            alt={`Imagem ${index + 1}`}
                                                            className="w-full h-full object-cover pointer-events-none"
                                                        />
                                                    </div>

                                                    <div className="absolute top-2 right-2 bg-gray-900/70 text-white rounded-lg p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <GripVertical size={18} />
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveImage(index)}
                                                        className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
                                                    >
                                                        <X size={16} />
                                                    </button>

                                                    {index === 0 && (
                                                        <div className="absolute top-2 left-2 bg-isla-primary text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                                                            {t('addBook.coverLabel')}
                                                        </div>
                                                    )}

                                                    <div className="absolute bottom-2 left-2 bg-gray-900/70 text-white text-xs font-semibold px-2 py-1 rounded-full">
                                                        {index + 1}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Section 3: Authors & Categories */}
                            <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-6 flex items-center">
                                    <div className="w-8 h-8 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-sm font-bold">3</div>
                                    {t('addBook.authorsCategories')}
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Authors */}
                                    <div>
                                        <div className="flex justify-between items-center mb-3">
                                            <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text flex items-center">
                                                <User size={16} className="mr-2 text-isla-primary" />
                                                {t('addBook.authors')}
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setShowNewAuthorModal(true)}
                                                className="text-sm text-isla-primary hover:text-isla-primary-dark flex items-center space-x-1 font-medium"
                                            >
                                                <Plus size={16} />
                                                <span>{t('addBook.newAuthor')}</span>
                                            </button>
                                        </div>

                                        <div className="relative mb-3">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                placeholder={t('addBook.searchAuthors')}
                                                value={authorSearch}
                                                onChange={(e) => setAuthorSearch(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            />
                                        </div>

                                        {formData.authors.length > 0 && (
                                            <div className="flex flex-wrap gap-2 mb-3 p-3 bg-isla-primary/5 rounded-lg border border-isla-primary/20">
                                                {formData.authors.map(authorId => {
                                                    const author = authors.find(a => a.id === authorId);
                                                    return author ? (
                                                        <span
                                                            key={authorId}
                                                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-isla-primary text-white"
                                                        >
                                                            {author.nome}
                                                            <X
                                                                size={14}
                                                                className="ml-2 cursor-pointer hover:bg-white/20 rounded-full"
                                                                onClick={() => handleAuthorToggle(authorId)}
                                                            />
                                                        </span>
                                                    ) : null;
                                                })}
                                            </div>
                                        )}

                                        <div className="max-h-64 overflow-y-auto border-2 border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-secondary">
                                            {filteredAuthors.length === 0 ? (
                                                <p className="text-sm text-gray-500 dark:text-dark-text-muted p-4 text-center">
                                                    {authorSearch ? t('addBook.noAuthorsFound') : t('addBook.noAuthorsAvailable')}
                                                </p>
                                            ) : (
                                                filteredAuthors.map(author => (
                                                    <label
                                                        key={author.id}
                                                        className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary cursor-pointer border-b border-gray-100 dark:border-dark-border last:border-0 transition-colors"
                                                    >
                                                        <div className="relative flex items-center justify-center">
                                                            <input
                                                                type="checkbox"
                                                                checked={formData.authors.includes(author.id)}
                                                                onChange={() => handleAuthorToggle(author.id)}
                                                                className="w-5 h-5 rounded border-2 border-gray-300 text-isla-primary focus:ring-isla-primary focus:ring-2"
                                                            />
                                                        </div>
                                                        <div className="flex-1">
                                                            <span className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                                {author.nome}
                                                            </span>
                                                            {author.bio && (
                                                                <p className="text-xs text-gray-500 dark:text-dark-text-muted truncate">
                                                                    {author.bio}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </label>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* Categories */}
                                    <div>
                                        <div className="flex justify-between items-center mb-3">
                                            <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text flex items-center">
                                                <Tag size={16} className="mr-2 text-isla-primary" />
                                                {t('addBook.categories')}
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setShowNewCategoryModal(true)}
                                                className="text-sm text-isla-primary hover:text-isla-primary-dark flex items-center space-x-1 font-medium"
                                            >
                                                <Plus size={16} />
                                                <span>{t('addBook.newCategory')}</span>
                                            </button>
                                        </div>

                                        <div className="relative mb-3">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                placeholder={t('addBook.searchCategories')}
                                                value={categorySearch}
                                                onChange={(e) => setCategorySearch(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            />
                                        </div>

                                        {formData.categories.length > 0 && (
                                            <div className="flex flex-wrap gap-2 mb-3 p-3 bg-isla-primary/5 rounded-lg border border-isla-primary/20">
                                                {formData.categories.map(categoryId => {
                                                    const category = categories.find(c => c.id === categoryId);
                                                    return category ? (
                                                        <span
                                                            key={categoryId}
                                                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-isla-primary text-white"
                                                        >
                                                            {category.nome}
                                                            <X
                                                                size={14}
                                                                className="ml-2 cursor-pointer hover:bg-white/20 rounded-full"
                                                                onClick={() => handleCategoryToggle(categoryId)}
                                                            />
                                                        </span>
                                                    ) : null;
                                                })}
                                            </div>
                                        )}

                                        <div className="max-h-64 overflow-y-auto border-2 border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-secondary">
                                            {filteredCategories.length === 0 ? (
                                                <p className="text-sm text-gray-500 dark:text-dark-text-muted p-4 text-center">
                                                    {categorySearch ? t('addBook.noCategoriesFound') : t('addBook.noCategoriesAvailable')}
                                                </p>
                                            ) : (
                                                filteredCategories.map(category => (
                                                    <label
                                                        key={category.id}
                                                        className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary cursor-pointer border-b border-gray-100 dark:border-dark-border last:border-0 transition-colors"
                                                    >
                                                        <div className="relative flex items-center justify-center">
                                                            <input
                                                                type="checkbox"
                                                                checked={formData.categories.includes(category.id)}
                                                                onChange={() => handleCategoryToggle(category.id)}
                                                                className="w-5 h-5 rounded border-2 border-gray-300 text-isla-primary focus:ring-isla-primary focus:ring-2"
                                                            />
                                                        </div>
                                                        <div className="flex-1">
                                                            <span className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                                {category.nome}
                                                            </span>
                                                            {category.descricao && (
                                                                <p className="text-xs text-gray-500 dark:text-dark-text-muted truncate">
                                                                    {category.descricao}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </label>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="sticky bottom-0 bg-white dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-dark-border px-8 py-6 flex justify-end space-x-4">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors"
                            >
                                {t('addBook.cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-8 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all flex items-center space-x-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>{t('addBook.creating')}</span>
                                    </>
                                ) : (
                                    <>
                                        <Check size={20} />
                                        <span>{t('addBook.create')}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Modal para criar nova categoria - OTIMIZADO (SEM BLUR) */}
            {showNewCategoryModal && (
                <NewCategoryModal
                    onClose={() => setShowNewCategoryModal(false)}
                    onSuccess={handleNewCategoryCreated}
                    announce={announce}
                    categories={categories}
                />
            )}

            {/* Modal para criar novo autor - OTIMIZADO (SEM BLUR) */}
            {showNewAuthorModal && (
                <NewAuthorModal
                    onClose={() => setShowNewAuthorModal(false)}
                    onSuccess={handleNewAuthorCreated}
                    announce={announce}
                />
            )}
        </>
    );
};

// Modal para criar nova categoria
interface NewCategoryModalProps {
    onClose: () => void;
    onSuccess: (newCategoryId?: number) => void;
    announce: (message: string) => void;
    categories: Category[];
}

/**
 * Modal component for creating a new category.
 */
const NewCategoryModal: React.FC<NewCategoryModalProps> = ({ onClose, onSuccess, announce, categories }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        nome: '',
        descricao: ''
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const categoryNameExists = categories.some(
            (cat) => cat.nome.toLowerCase() === formData.nome.toLowerCase()
        );

        if (categoryNameExists) {
            const errorMsg = t('addBook.categoryExists', { name: formData.nome }) || `Categoria "${formData.nome}" já existe no sistema`;
            setError(errorMsg);
            announce(errorMsg);
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_BASE_URL}/categories`, {
                method: 'POST',
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error('Erro ao criar categoria');
            }

            const result = await response.json();
            announce(t('adminPanel.categoryCreated') || 'Categoria criada com sucesso!');
            onSuccess(result.categoryId || result.id);
        } catch (error) {
            console.error('Erro ao criar categoria:', error);
            announce('Erro ao criar categoria');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-md w-full mx-4">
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
                            <Tag size={24} className="text-white" />
                        </div>
                        <div className="flex-1 pt-1">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                {t('addBook.newCategoryTitle')}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                {t('addBook.newCategorySubtitle')}
                            </p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg text-sm text-red-800 dark:text-red-300">
                            {error}
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            {t('addBook.categoryName')} *
                        </label>
                        <input
                            type="text"
                            value={formData.nome}
                            onChange={(e) => {
                                setFormData({ ...formData, nome: e.target.value });
                                setError('');
                            }}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                            placeholder={t('addBook.categoryNamePlaceholder')}
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            {t('addBook.categoryDescription')}
                        </label>
                        <textarea
                            value={formData.descricao}
                            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                            placeholder={t('addBook.categoryDescriptionPlaceholder')}
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors"
                        >
                            {t('addBook.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-6 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 font-semibold transition-all"
                        >
                            {isSubmitting ? t('addBook.creatingCategory') : t('addBook.createCategory')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Modal para criar novo autor
interface NewAuthorModalProps {
    onClose: () => void;
    onSuccess: (newAuthorId?: number) => void;
    announce: (message: string) => void;
}

/**
 * Modal component for creating a new author.
 */
const NewAuthorModal: React.FC<NewAuthorModalProps> = ({ onClose, onSuccess, announce }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        nome: '',
        bio: ''
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_BASE_URL}/authors`, {
                method: 'POST',
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error('Erro ao criar autor');
            }

            const result = await response.json();
            announce(t('adminPanel.authorCreated') || 'Autor criado com sucesso!');
            onSuccess(result.authorId || result.id);
        } catch (error) {
            console.error('Erro ao criar autor:', error);
            announce('Erro ao criar autor');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-md w-full mx-4">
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
                            <User size={24} className="text-white" />
                        </div>
                        <div className="flex-1 pt-1">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                {t('addBook.newAuthorTitle')}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                {t('addBook.newAuthorSubtitle')}
                            </p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            {t('addBook.authorName')} *
                        </label>
                        <input
                            type="text"
                            value={formData.nome}
                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                            placeholder={t('addBook.authorNamePlaceholder')}
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            {t('addBook.authorBio')}
                        </label>
                        <textarea
                            value={formData.bio}
                            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                            placeholder={t('addBook.authorBioPlaceholder')}
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors"
                        >
                            {t('addBook.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-6 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 font-semibold transition-all"
                        >
                            {isSubmitting ? t('addBook.creatingAuthor') : t('addBook.createAuthor')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};