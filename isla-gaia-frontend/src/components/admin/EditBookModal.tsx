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

interface BookItem {
    id: number;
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
    categoria_ids?: string;
    disponibilidade_status: string;
    stock?: number;
}

interface EditBookModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
    book: BookItem | null;
}

export const EditBookModal: React.FC<EditBookModalProps> = ({ isOpen, onClose, onSuccess, announce, book }) => {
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
        stock: '1',
        categories: [] as number[],
        authors: [] as number[],
        images: [] as string[],
        condicao: 'bom',
        notas_condicao: '',
        is_novidade: false
    });
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Constructs headers for API requests.
     * NOTE: Authentication is handled via HTTP-only cookies.
     * No need to manually add Authorization header - use credentials: 'include' instead.
     *
     * @returns {Object} Headers object with Content-Type
     */
    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        if (isOpen && book) {
            fetchCategories();
            fetchAuthors();
            loadBookData();
        }
    }, [isOpen, book]);

    /**
     * Loads book data into the form when the modal opens or book changes.
     * Parses complex fields like images (JSON/comma-separated), category IDs, and author IDs.
     * Handles multiple image formats for backward compatibility.
     *
     * @sideEffects
     * - Updates formData state with all book properties
     * - Updates imagePreviews state with parsed image URLs
     * - Parses categoria_ids and autor_ids from comma-separated strings to arrays
     *
     * @remarks
     * Images can be stored as:
     * - JSON string array
     * - JavaScript array
     * - Comma-separated string
     */
    const loadBookData = () => {
        if (!book) return;

        // Parse images from the imagens field
        const images: string[] = [];
        if (book.imagens) {
            try {
                // Handle if imagens is a JSON string or array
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
                // Handle if it's a comma-separated string or array
                if (typeof book.imagens === 'string') {
                const splitImages = book.imagens
                    .split(',')
                    .map((img) => img.trim())
                    .filter((img) => img);
                images.push(...splitImages);
                } else if (Array.isArray(book.imagens)) {
                const validImages = (book.imagens as unknown[])
                    .filter((img): img is string => typeof img === 'string' && img.trim() !== '');
                images.push(...validImages);
                }
            }
        }


        // Parse category IDs
        const categoryIds = book.categoria_ids
            ? book.categoria_ids.split(',').map(id => parseInt(id.trim()))
            : [];

        // Parse author IDs
        const authorIds = (book as any).autor_ids
            ? (book as any).autor_ids.split(',').map((id: string) => parseInt(id.trim()))
            : [];

        setFormData({
            tipo: book.tipo || 'book',
            codigo: (book as any).codigo || '',
            titulo: book.titulo || '',
            subtitulo: book.subtitulo || '',
            resumo: book.resumo || '',
            isbn: book.isbn || '',
            ano: book.ano ? book.ano.toString() : '',
            edicao: book.edicao || '',
            idioma: book.idioma || 'portuguese',
            paginas: book.paginas ? book.paginas.toString() : '',
            editora: book.editora || '',
            stock: book.stock !== undefined ? book.stock.toString() : '0',
            categories: categoryIds,
            authors: authorIds,
            images: images,
            condicao: (book as any).condicao || 'bom',
            notas_condicao: (book as any).notas_condicao || '',
            is_novidade: Boolean((book as any).is_novidade)
        });

        setImagePreviews(images);
    };

    /**
     * Fetches all categories from the API.
     * Updates the categories state for use in the category selection interface.
     *
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Updates categories state with fetched data
     * - Logs errors to console on failure
     * - Makes authenticated GET request to /categories endpoint
     */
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

    /**
     * Fetches all authors from the API.
     * Updates the authors state for use in the author selection interface.
     *
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Updates authors state with fetched data
     * - Logs errors to console on failure
     * - Makes authenticated GET request to /authors endpoint
     */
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

    /**
     * Handles drag events for file upload area.
     * Sets visual feedback when files are dragged over the drop zone.
     * @param e - React drag event
     */
    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    /**
     * Handles file drop event for image upload.
     * Processes up to 3 image files when user drops them on the upload area.
     * Only accepts valid image file types.
     * @param e - React drag event containing dropped files
     */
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

    /**
     * Processes and validates an image file for upload.
     * Converts image to base64 string and updates form data.
     * Validates file type (must be image) and size (max 20MB).
     * @param file - Image file to process
     * @param index - Position in the images array (0-2)
     */
    const processImageFile = (file: File, index: number) => {
        // Validate file type
        if (!file.type.startsWith('image/')) {
            announce(t('adminPanel.invalidImageFile') || 'Por favor selecione um arquivo de imagem válido');
            return;
        }
        // Validate file size (max 20MB)
        if (file.size > 20 * 1024 * 1024) {
            announce(t('adminPanel.imageTooLarge') || 'A imagem deve ter no máximo 20MB');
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

    /**
     * Handles file input when user selects images via the file picker.
     * Processes up to 3 images total (including existing images).
     *
     * @param {React.ChangeEvent<HTMLInputElement>} e - File input change event
     *
     * @sideEffects
     * - Calls processImageFile for each selected file
     * - Limited to 3 total images
     */
    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        files.forEach((file, index) => {
            if (formData.images.length + index < 3) {
                processImageFile(file, formData.images.length + index);
            }
        });
    };

    /**
     * Removes an image from the book's image collection.
     * Updates both preview state and form data.
     * @param index - Index of image to remove (0-2)
     */
    const handleRemoveImage = (index: number) => {
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
        setFormData(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    /**
     * Initiates drag operation for reordering images.
     * Stores the index of the image being dragged.
     * @param index - Index of image being dragged
     */
    const handleImageDragStart = (index: number) => {
        setDraggedImageIndex(index);
        setIsDraggingActive(true);
    };

    /**
     * Handles drag-over event for image reordering.
     * Reorders images in real-time as user drags over other images.
     * The first image is always used as the book cover.
     * @param e - React drag event
     * @param index - Index of image being hovered over
     */
    const handleImageDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        e.stopPropagation();

        // Update drag position for visual feedback
        setDragPosition({ x: e.clientX, y: e.clientY });

        if (draggedImageIndex === null || draggedImageIndex === index) return;

        const newPreviews = [...imagePreviews];
        const newImages = [...formData.images];

        // Remove dragged item from original position
        const draggedPreview = newPreviews.splice(draggedImageIndex, 1)[0];
        const draggedImage = newImages.splice(draggedImageIndex, 1)[0];

        // Calculate new index based on current drag position
        const newIndex = index > draggedImageIndex ? index - 1 : index;

        // Insert at new position
        newPreviews.splice(newIndex, 0, draggedPreview);
        newImages.splice(newIndex, 0, draggedImage);

        setImagePreviews(newPreviews);
        setFormData(prev => ({
            ...prev,
            images: newImages
        }));
        // Keep track of the original dragged index
        setDraggedImageIndex(newIndex);
    };

    /**
     * Handles the end of an image drag operation.
     * Clears the dragged image index to reset drag state.
     *
     * @sideEffects
     * - Resets draggedImageIndex state to null
     */
    const handleImageDragEnd = () => {
        setDraggedImageIndex(null);
        setIsDraggingActive(false);
    };

    /**
     * Initiates touch operation for mobile image reordering.
     * Stores the index of the image being touched.
     * @param index - Index of image being touched
     */
    const handleImageTouchStart = (index: number) => {
        setTouchStartIndex(index);
        setIsDraggingActive(true);
    };

    /**
     * Handles touch move event for mobile image reordering.
     * Reorders images based on touch position by finding element at touch coordinates.
     * @param e - React touch event
     * @param hoverIndex - Index of image being hovered over
     */
    const handleImageTouchMove = (e: React.TouchEvent, hoverIndex: number) => {
        if (touchStartIndex === null) return;

        const touch = e.touches[0];
        if (!touch) return;

        // Update drag position for visual feedback
        setDragPosition({ x: touch.clientX, y: touch.clientY });

        // Find which image element the touch is currently over
        const elementAtTouch = document.elementFromPoint(touch.clientX, touch.clientY);
        if (!elementAtTouch) return;

        // Get the parent image container
        const imageContainer = elementAtTouch.closest('[data-image-index]') as HTMLElement | null;
        if (!imageContainer) return;

        const currentIndex = parseInt(imageContainer.getAttribute('data-image-index') || '-1');
        if (currentIndex === -1 || currentIndex === touchStartIndex) return;

        const newPreviews = [...imagePreviews];
        const newImages = [...formData.images];

        // Remove touched item from original position
        const touchedPreview = newPreviews.splice(touchStartIndex, 1)[0];
        const touchedImage = newImages.splice(touchStartIndex, 1)[0];

        // Calculate new index based on current position
        const newIndex = currentIndex > touchStartIndex ? currentIndex - 1 : currentIndex;

        // Insert at new position
        newPreviews.splice(newIndex, 0, touchedPreview);
        newImages.splice(newIndex, 0, touchedImage);

        setImagePreviews(newPreviews);
        setFormData(prev => ({
            ...prev,
            images: newImages
        }));
        setTouchStartIndex(newIndex);
    };

    /**
     * Handles the end of a touch operation.
     * Clears the touch start index to reset touch state.
     */
    const handleImageTouchEnd = () => {
        setTouchStartIndex(null);
        setIsDraggingActive(false);
    };

    /**
     * Filters authors based on the search query.
     * Case-insensitive partial matching on author names.
     *
     * @returns {Author[]} Filtered array of authors matching the search query
     */
    const filteredAuthors = authors.filter(author =>
        author.nome.toLowerCase().includes(authorSearch.toLowerCase())
    );

    /**
     * Filters categories based on the search query.
     * Case-insensitive partial matching on category names.
     *
     * @returns {Category[]} Filtered array of categories matching the search query
     */
    const filteredCategories = categories.filter(category =>
        category.nome.toLowerCase().includes(categorySearch.toLowerCase())
    );

    /**
     * Handles form submission to update the book.
     * Validates data, converts types, and sends a PUT request to update the book.
     * Announces success and closes the modal on successful update.
     *
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Prevents default form submission
     * - Sets isSubmitting state during request
     * - Makes authenticated PUT request to /books/{id}
     * - Announces success/error messages
     * - Calls onSuccess callback and closes modal on success
     * - Converts numeric fields (ano, paginas, stock) from strings to numbers
     * - Serializes images array to JSON string
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!book) return;

        setIsSubmitting(true);

        try {
            const bookData = {
                ...formData,
                ano: formData.ano ? parseInt(formData.ano) : undefined,
                paginas: formData.paginas ? parseInt(formData.paginas) : undefined,
                stock: formData.stock ? parseInt(formData.stock) : 0,
                imagens: JSON.stringify(formData.images), // Convert images array to JSON string
                condicao: formData.condicao,
                notas_condicao: formData.notas_condicao || null,
                is_novidade: formData.is_novidade === true
            };

            // Remove the images field as we're using imagens
            delete (bookData as any).images;

            const response = await fetch(`${API_BASE_URL}/books/${book.id}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify(bookData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erro ao atualizar livro');
            }

            announce(t('adminPanel.bookUpdated') || 'Livro atualizado com sucesso!');
            onSuccess();
            handleClose();
        } catch (error: any) {
            console.error('Erro ao atualizar livro:', error);
            announce(error.message || 'Erro ao atualizar livro');
        } finally {
            setIsSubmitting(false);
        }
    };

    /**
     * Handles modal close action.
     * Clears search fields and calls the onClose callback.
     *
     * @sideEffects
     * - Clears authorSearch and categorySearch states
     * - Calls onClose callback
     */
    const handleClose = () => {
        setAuthorSearch('');
        setCategorySearch('');
        onClose();
    };

    /**
     * Toggles a category selection on or off.
     * If category is already selected, removes it; otherwise adds it.
     *
     * @param {number} categoryId - The ID of the category to toggle
     *
     * @sideEffects
     * - Updates formData.categories array by adding or removing the category ID
     */
    const handleCategoryToggle = (categoryId: number) => {
        setFormData(prev => ({
            ...prev,
            categories: prev.categories.includes(categoryId)
                ? prev.categories.filter(id => id !== categoryId)
                : [...prev.categories, categoryId]
        }));
    };

    /**
     * Toggles an author selection on or off.
     * If author is already selected, removes it; otherwise adds it.
     *
     * @param {number} authorId - The ID of the author to toggle
     *
     * @sideEffects
     * - Updates formData.authors array by adding or removing the author ID
     */
    const handleAuthorToggle = (authorId: number) => {
        setFormData(prev => ({
            ...prev,
            authors: prev.authors.includes(authorId)
                ? prev.authors.filter(id => id !== authorId)
                : [...prev.authors, authorId]
        }));
    };

    /**
     * Handles successful creation of a new category.
     * Refreshes the categories list and auto-selects the newly created category.
     *
     * @param {number} [newCategoryId] - The ID of the newly created category
     *
     * @sideEffects
     * - Calls fetchCategories to refresh the category list
     * - Closes the new category modal
     * - Adds the new category ID to formData.categories if provided and not already selected
     */
    const handleNewCategoryCreated = (newCategoryId?: number) => {
        fetchCategories();
        setShowNewCategoryModal(false);
        if (newCategoryId && !formData.categories.includes(newCategoryId)) {
            setFormData(prev => ({
                ...prev,
                categories: [...prev.categories, newCategoryId]
            }));
        }
    };

    /**
     * Handles successful creation of a new author.
     * Refreshes the authors list and auto-selects the newly created author.
     *
     * @param {number} [newAuthorId] - The ID of the newly created author
     *
     * @sideEffects
     * - Calls fetchAuthors to refresh the author list
     * - Closes the new author modal
     * - Adds the new author ID to formData.authors if provided and not already selected
     */
    const handleNewAuthorCreated = (newAuthorId?: number) => {
        fetchAuthors();
        setShowNewAuthorModal(false);
        if (newAuthorId && !formData.authors.includes(newAuthorId)) {
            setFormData(prev => ({
                ...prev,
                authors: [...prev.authors, newAuthorId]
            }));
        }
    };

    if (!isOpen || !book) return null;

    return (
        <>
            {/* Dragging Ghost Element */}
            {isDraggingActive && draggedImageIndex !== null && (
                <div
                    className="fixed pointer-events-none z-[60] w-24 h-32 rounded-lg shadow-2xl overflow-hidden"
                    style={{
                        left: `${dragPosition.x - 48}px`,
                        top: `${dragPosition.y - 64}px`,
                        opacity: 0.8,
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

            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                        <button
                            onClick={handleClose}
                            className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 transition-colors"
                            aria-label="Fechar"
                        >
                            <X size={20} />
                        </button>

                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                <BookOpen size={24} className="text-white" />
                            </div>
                            <div className="flex-1 pt-1">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                    {t('common.edit') || 'Editar'} Recurso
                                </h2>
                                <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                    Atualize os detalhes do recurso bibliográfico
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
                                    Informações Básicas
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Tipo de Recurso *
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={formData.tipo}
                                                onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                                                onFocus={() => setIsTypeSelectOpen(true)}
                                                onBlur={() => setIsTypeSelectOpen(false)}
                                                className="w-full pl-11 pr-10 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all appearance-none cursor-pointer"
                                                required
                                            >
                                                <option value="book">Livro</option>
                                                <option value="article">Artigo</option>
                                                <option value="thesis">Tese</option>
                                                <option value="ebook">E-book</option>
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
                                            Código do Recurso
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.codigo}
                                            onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="Ex: LIV-2024-001"
                                            maxLength={20}
                                        />
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        Título *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.titulo}
                                        onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        placeholder="Digite o título do recurso"
                                        required
                                    />
                                </div>

                                <div className="mt-6">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        Subtítulo
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.subtitulo}
                                        onChange={(e) => setFormData({ ...formData, subtitulo: e.target.value })}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        placeholder="Subtítulo (opcional)"
                                    />
                                </div>

                                <div className="mt-6">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        Resumo / Descrição
                                    </label>
                                    <textarea
                                        value={formData.resumo}
                                        onChange={(e) => setFormData({ ...formData, resumo: e.target.value })}
                                        rows={4}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                                        placeholder="Descreva brevemente o conteúdo do recurso..."
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            ISBN
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.isbn}
                                            onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="978-X-XXX-XXXXX-X"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Ano
                                        </label>
                                        <input
                                            type="number"
                                            value={formData.ano}
                                            onChange={(e) => setFormData({ ...formData, ano: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="2024"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Edição
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.edicao}
                                            onChange={(e) => setFormData({ ...formData, edicao: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="1ª"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Páginas
                                        </label>
                                        <input
                                            type="number"
                                            value={formData.paginas}
                                            onChange={(e) => setFormData({ ...formData, paginas: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Idioma
                                        </label>
                                        <select
                                            value={formData.idioma}
                                            onChange={(e) => setFormData({ ...formData, idioma: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        >
                                            <option value="portuguese">🇵🇹 Português</option>
                                            <option value="english">🇬🇧 English</option>
                                            <option value="spanish">🇪🇸 Español</option>
                                            <option value="french">🇫🇷 Français</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Editora
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.editora}
                                            onChange={(e) => setFormData({ ...formData, editora: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="Nome da editora"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Stock Disponível *
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.stock}
                                            onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="0"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Book Condition Section */}
                                <div className="mt-6 pt-6 border-t border-gray-300 dark:border-dark-border">
                                    <h4 className="text-base font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                        <span className="text-isla-primary mr-2">●</span>
                                        Estado do Livro (Condição Física)
                                    </h4>
                                    <p className="text-xs text-gray-500 dark:text-dark-text-muted mb-4">
                                        Nota: Este campo registra o estado físico do livro (novo, danificado, etc), diferente do estado de disponibilidade (disponível, emprestado).
                                    </p>

                                    <div className="mb-6">
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Condição do Livro *
                                        </label>
                                        <select
                                            value={formData.condicao}
                                            onChange={(e) => setFormData({ ...formData, condicao: e.target.value })}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            required
                                        >
                                            <option value="novo">Novo</option>
                                            <option value="bom">Bom</option>
                                            <option value="aceitavel">Aceitável</option>
                                            <option value="danificado">Danificado</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            Observações Detalhadas (opcional)
                                        </label>
                                        <textarea
                                            value={formData.notas_condicao}
                                            onChange={(e) => setFormData({ ...formData, notas_condicao: e.target.value })}
                                            rows={3}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                                            placeholder="Descreva o estado do livro em detalhes. Ex: 'Três páginas no meio do livro com marcas de humidade. Encadernação em bom estado. Capa com pequenos riscos.'"
                                        />
                                    </div>

                                    {/* Novidade Toggle */}
                                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-dark-border">
                                        <label className="flex items-center gap-4 cursor-pointer">
                                            <div className="flex-1">
                                                <p className="text-sm font-semibold text-gray-700 dark:text-dark-text">
                                                    Marcar como Novidade
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-1">
                                                    Exibir este livro na página de Novidades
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
                                    Imagens do Recurso
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-dark-text-muted mb-6">
                                    Adicione até 3 imagens. A primeira será utilizada como capa principal.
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
                                        {dragActive ? 'Solte as imagens aqui!' : 'Arraste imagens ou clique para selecionar'}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-dark-text-muted">
                                        PNG, JPG, JPEG até 20MB cada • Máximo 3 imagens
                                    </p>
                                </div>

                                {/* Image Previews */}
                                {imagePreviews.length > 0 && (
                                    <div className="mt-6">
                                        <p className="text-sm text-gray-600 dark:text-dark-text-muted mb-3 flex items-center">
                                            <GripVertical size={16} className="mr-1" />
                                            Arraste para reorganizar a ordem das imagens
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
                                                    onTouchMove={(e) => handleImageTouchMove(e, index)}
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

                                                    {/* Drag Handle */}
                                                    <div className="absolute top-2 right-2 bg-gray-900/70 text-white rounded-lg p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <GripVertical size={18} />
                                                    </div>

                                                    {/* Remove Button */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveImage(index)}
                                                        className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
                                                    >
                                                        <X size={16} />
                                                    </button>

                                                    {/* Cover Badge */}
                                                    {index === 0 && (
                                                        <div className="absolute top-2 left-2 bg-isla-primary text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                                                            CAPA
                                                        </div>
                                                    )}

                                                    {/* Image Number */}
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
                                    Autores e Categorias
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Authors */}
                                    <div>
                                        <div className="flex justify-between items-center mb-3">
                                            <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text flex items-center">
                                                <User size={16} className="mr-2 text-isla-primary" />
                                                Autores
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setShowNewAuthorModal(true)}
                                                className="text-sm text-isla-primary hover:text-isla-primary-dark flex items-center space-x-1 font-medium"
                                            >
                                                <Plus size={16} />
                                                <span>Novo Autor</span>
                                            </button>
                                        </div>

                                        {/* Search */}
                                        <div className="relative mb-3">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                placeholder="Pesquisar autores..."
                                                value={authorSearch}
                                                onChange={(e) => setAuthorSearch(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            />
                                        </div>

                                        {/* Selected Authors Tags */}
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

                                        {/* Authors List */}
                                        <div className="max-h-64 overflow-y-auto border-2 border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-secondary">
                                            {filteredAuthors.length === 0 ? (
                                                <p className="text-sm text-gray-500 dark:text-dark-text-muted p-4 text-center">
                                                    {authorSearch ? 'Nenhum autor encontrado' : 'Nenhum autor disponível'}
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
                                                Categorias
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setShowNewCategoryModal(true)}
                                                className="text-sm text-isla-primary hover:text-isla-primary-dark flex items-center space-x-1 font-medium"
                                            >
                                                <Plus size={16} />
                                                <span>Nova Categoria</span>
                                            </button>
                                        </div>

                                        {/* Search */}
                                        <div className="relative mb-3">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                placeholder="Pesquisar categorias..."
                                                value={categorySearch}
                                                onChange={(e) => setCategorySearch(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            />
                                        </div>

                                        {/* Selected Categories Tags */}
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

                                        {/* Categories List */}
                                        <div className="max-h-64 overflow-y-auto border-2 border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-secondary">
                                            {filteredCategories.length === 0 ? (
                                                <p className="text-sm text-gray-500 dark:text-dark-text-muted p-4 text-center">
                                                    {categorySearch ? 'Nenhuma categoria encontrada' : 'Nenhuma categoria disponível'}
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
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-8 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all flex items-center space-x-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>A Atualizar...</span>
                                    </>
                                ) : (
                                    <>
                                        <Check size={20} />
                                        <span>Atualizar Recurso</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Modal para criar nova categoria */}
            {showNewCategoryModal && (
                <NewCategoryModal
                    onClose={() => setShowNewCategoryModal(false)}
                    onSuccess={handleNewCategoryCreated}
                    announce={announce}
                />
            )}

            {/* Modal para criar novo autor */}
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
}

/**
 * Modal component for creating new categories.
 * Allows users to add categories to the system with name and optional description.
 *
 * @param {Object} props - Component props
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSuccess - Callback called with new category ID on successful creation
 * @param {Function} props.announce - Function to announce messages to screen readers
 * @returns {JSX.Element} New category creation modal
 */
const NewCategoryModal: React.FC<NewCategoryModalProps> = ({ onClose, onSuccess, announce }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        nome: '',
        descricao: ''
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Constructs authentication headers for API requests.
     *
     * @returns {Object} Headers object with Authorization and Content-Type
     */
    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    /**
     * Handles submission of the new category form.
     * Creates a new category via POST request and notifies parent component.
     *
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Makes authenticated POST request to /categories
     * - Announces success/error messages
     * - Calls onSuccess with new category ID
     * - Sets isSubmitting state during request
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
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
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[60]">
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
                                Nova Categoria
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                Adicione uma nova categoria ao sistema
                            </p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            Nome da Categoria *
                        </label>
                        <input
                            type="text"
                            value={formData.nome}
                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                            placeholder="Ex: Ficção Científica"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            Descrição
                        </label>
                        <textarea
                            value={formData.descricao}
                            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                            placeholder="Breve descrição da categoria (opcional)"
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-6 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 font-semibold transition-all"
                        >
                            {isSubmitting ? 'A Criar...' : 'Criar Categoria'}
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
 * Modal component for creating new authors.
 * Allows users to add authors to the system with name and optional biography.
 *
 * @param {Object} props - Component props
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSuccess - Callback called with new author ID on successful creation
 * @param {Function} props.announce - Function to announce messages to screen readers
 * @returns {JSX.Element} New author creation modal
 */
const NewAuthorModal: React.FC<NewAuthorModalProps> = ({ onClose, onSuccess, announce }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        nome: '',
        bio: ''
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Constructs authentication headers for API requests.
     *
     * @returns {Object} Headers object with Authorization and Content-Type
     */
    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    /**
     * Handles submission of the new author form.
     * Creates a new author via POST request and notifies parent component.
     *
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Makes authenticated POST request to /authors
     * - Announces success/error messages
     * - Calls onSuccess with new author ID
     * - Sets isSubmitting state during request
     */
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
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[60]">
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
                                Novo Autor
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                Adicione um novo autor ao sistema
                            </p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            Nome do Autor *
                        </label>
                        <input
                            type="text"
                            value={formData.nome}
                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                            placeholder="Ex: Isaac Asimov"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                            Biografia
                        </label>
                        <textarea
                            value={formData.bio}
                            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all resize-none"
                            placeholder="Breve biografia do autor (opcional)"
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-6 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 font-semibold transition-all"
                        >
                            {isSubmitting ? 'A Criar...' : 'Criar Autor'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
// test
