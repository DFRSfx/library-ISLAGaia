import React, { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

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
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const [authors, setAuthors] = useState<Author[]>([]);
    const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
    const [showNewAuthorModal, setShowNewAuthorModal] = useState(false);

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
        images: [] as string[]
    });
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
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
                headers: getAuthHeaders()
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
                headers: getAuthHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setAuthors(data);
            }
        } catch (error) {
            console.error('Erro ao buscar autores:', error);
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file type
            if (!file.type.startsWith('image/')) {
                announce(t('adminPanel.invalidImageFile') || 'Por favor selecione um arquivo de imagem válido');
                return;
            }
            // Validate file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                announce(t('adminPanel.imageTooLarge') || 'A imagem deve ter no máximo 5MB');
                return;
            }

            // Create preview
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result as string;

                setImagePreviews(prev => {
                    const newPreviews = [...prev];
                    newPreviews[index] = base64String;
                    return newPreviews;
                });

                // Update the images array in formData
                setFormData(prev => {
                    const newImages = [...prev.images];
                    newImages[index] = base64String;
                    return { ...prev, images: newImages };
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveImage = (index: number) => {
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
        
        // Remove the image from formData.images array
        setFormData(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const bookData = {
                ...formData,
                ano: formData.ano ? parseInt(formData.ano) : undefined,
                paginas: formData.paginas ? parseInt(formData.paginas) : undefined,
                stock: formData.stock ? parseInt(formData.stock) : 0,
                imagens: JSON.stringify(formData.images) // Convert images array to JSON string
            };

            // Remove the images field as we're using imagens
            delete (bookData as any).images;

            const response = await fetch(`${API_BASE_URL}/books`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(bookData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erro ao criar livro');
            }

            announce(t('adminPanel.bookCreated') || 'Livro criado com sucesso!');
            onSuccess();
            handleClose();
        } catch (error: any) {
            console.error('Erro ao criar livro:', error);
            announce(error.message || 'Erro ao criar livro');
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
            images: []
        });
        setImagePreviews([]);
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

    const handleNewCategoryCreated = () => {
        fetchCategories();
        setShowNewCategoryModal(false);
    };

    const handleNewAuthorCreated = () => {
        fetchAuthors();
        setShowNewAuthorModal(false);
    };

    if (!isOpen) return null;

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                    <div className="sticky top-0 bg-white dark:bg-dark-bg-secondary border-b border-gray-200 dark:border-dark-border px-6 py-4 flex justify-between items-center">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.addBook') || 'Adicionar Livro'}
                        </h2>
                        <button
                            onClick={handleClose}
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-dark-text"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
                        {/* Tipo */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                {t('common.type') || 'Tipo'} *
                            </label>
                            <select
                                value={formData.tipo}
                                onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                required
                            >
                                <option value="book">{t('resourceType.book') || 'Livro'}</option>
                                <option value="article">{t('resourceType.article') || 'Artigo'}</option>
                                <option value="thesis">{t('resourceType.thesis') || 'Tese'}</option>
                                <option value="ebook">{t('resourceType.ebook') || 'E-book'}</option>
                            </select>
                        </div>

                        {/* Código */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                Código
                            </label>
                            <input
                                type="text"
                                value={formData.codigo}
                                onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                maxLength={10}
                                placeholder="Ex: 7004"
                            />
                        </div>

                        {/* Título */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                {t('common.title') || 'Título'} *
                            </label>
                            <input
                                type="text"
                                value={formData.titulo}
                                onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                required
                            />
                        </div>

                        {/* Subtítulo */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                {t('common.subtitle') || 'Subtítulo'}
                            </label>
                            <input
                                type="text"
                                value={formData.subtitulo}
                                onChange={(e) => setFormData({ ...formData, subtitulo: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            />
                        </div>

                        {/* Resumo */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                {t('adminPanel.summary') || 'Resumo'}
                            </label>
                            <textarea
                                value={formData.resumo}
                                onChange={(e) => setFormData({ ...formData, resumo: e.target.value })}
                                rows={4}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            />
                        </div>

                        {/* Imagens do Livro */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                {t('adminPanel.bookImages') || 'Imagens do Livro'}
                            </label>
                            <p className="text-xs text-gray-500 dark:text-dark-text-muted mb-3">
                                {t('adminPanel.imageRequirements') || 'PNG, JPG, JPEG até 5MB. Primeira imagem será a capa.'}
                            </p>

                            <div className="space-y-3">
                                {/* Imagem 1 (Capa) */}
                                <div className="flex items-start space-x-4">
                                    <div className="flex-1">
                                        <label className="block text-xs text-gray-600 dark:text-dark-text-muted mb-1">
                                            Imagem 1 (Capa)
                                        </label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => handleImageChange(e, 0)}
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-isla-primary file:text-white hover:file:bg-isla-primary-dark"
                                        />
                                    </div>
                                    {imagePreviews[0] && (
                                        <div className="flex-shrink-0 relative">
                                            <img
                                                src={imagePreviews[0]}
                                                alt="Preview imagem 1"
                                                className="w-20 h-28 object-cover rounded-lg border border-gray-300 dark:border-dark-border"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveImage(0)}
                                                className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Imagem 2 */}
                                <div className="flex items-start space-x-4">
                                    <div className="flex-1">
                                        <label className="block text-xs text-gray-600 dark:text-dark-text-muted mb-1">
                                            Imagem 2
                                        </label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => handleImageChange(e, 1)}
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-isla-primary file:text-white hover:file:bg-isla-primary-dark"
                                        />
                                    </div>
                                    {imagePreviews[1] && (
                                        <div className="flex-shrink-0 relative">
                                            <img
                                                src={imagePreviews[1]}
                                                alt="Preview imagem 2"
                                                className="w-20 h-28 object-cover rounded-lg border border-gray-300 dark:border-dark-border"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveImage(1)}
                                                className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Imagem 3 */}
                                <div className="flex items-start space-x-4">
                                    <div className="flex-1">
                                        <label className="block text-xs text-gray-600 dark:text-dark-text-muted mb-1">
                                            Imagem 3
                                        </label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => handleImageChange(e, 2)}
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-isla-primary file:text-white hover:file:bg-isla-primary-dark"
                                        />
                                    </div>
                                    {imagePreviews[2] && (
                                        <div className="flex-shrink-0 relative">
                                            <img
                                                src={imagePreviews[2]}
                                                alt="Preview imagem 3"
                                                className="w-20 h-28 object-cover rounded-lg border border-gray-300 dark:border-dark-border"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveImage(2)}
                                                className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Grid de campos */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* ISBN */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                    ISBN
                                </label>
                                <input
                                    type="text"
                                    value={formData.isbn}
                                    onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Ano */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                    {t('common.year') || 'Ano'}
                                </label>
                                <input
                                    type="number"
                                    value={formData.ano}
                                    onChange={(e) => setFormData({ ...formData, ano: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Edição */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                    {t('adminPanel.edition') || 'Edição'}
                                </label>
                                <input
                                    type="text"
                                    value={formData.edicao}
                                    onChange={(e) => setFormData({ ...formData, edicao: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Idioma */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                    {t('common.language') || 'Idioma'}
                                </label>
                                <select
                                    value={formData.idioma}
                                    onChange={(e) => setFormData({ ...formData, idioma: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                >
                                    <option value="portuguese">Português</option>
                                    <option value="english">English</option>
                                    <option value="spanish">Español</option>
                                    <option value="french">Français</option>
                                </select>
                            </div>

                            {/* Páginas */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                    {t('adminPanel.pages') || 'Páginas'}
                                </label>
                                <input
                                    type="number"
                                    value={formData.paginas}
                                    onChange={(e) => setFormData({ ...formData, paginas: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Editora */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                    {t('adminPanel.publisher') || 'Editora'}
                                </label>
                                <input
                                    type="text"
                                    value={formData.editora}
                                    onChange={(e) => setFormData({ ...formData, editora: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Stock */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                                    {t('adminPanel.stock') || 'Stock'} *
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.stock}
                                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    required
                                />
                            </div>
                        </div>

                        {/* Autores */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text">
                                    {t('common.authors') || 'Autores'}
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setShowNewAuthorModal(true)}
                                    className="text-sm text-isla-primary hover:text-isla-primary-dark flex items-center space-x-1"
                                >
                                    <Plus size={16} />
                                    <span>{t('adminPanel.newAuthor') || 'Novo Autor'}</span>
                                </button>
                            </div>
                            <div className="max-h-40 overflow-y-auto border border-gray-300 dark:border-dark-border rounded-lg p-2">
                                {authors.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-dark-text-muted p-2">
                                        {t('adminPanel.noAuthors') || 'Nenhum autor disponível'}
                                    </p>
                                ) : (
                                    authors.map(author => (
                                        <label key={author.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={formData.authors.includes(author.id)}
                                                onChange={() => handleAuthorToggle(author.id)}
                                                className="rounded border-gray-300 text-isla-primary focus:ring-isla-primary"
                                            />
                                            <span className="text-sm text-gray-900 dark:text-dark-text">{author.nome}</span>
                                        </label>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Categorias */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text">
                                    {t('adminPanel.categories') || 'Categorias'}
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setShowNewCategoryModal(true)}
                                    className="text-sm text-isla-primary hover:text-isla-primary-dark flex items-center space-x-1"
                                >
                                    <Plus size={16} />
                                    <span>{t('adminPanel.newCategory') || 'Nova Categoria'}</span>
                                </button>
                            </div>
                            <div className="max-h-40 overflow-y-auto border border-gray-300 dark:border-dark-border rounded-lg p-2">
                                {categories.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-dark-text-muted p-2">
                                        {t('adminPanel.noCategories') || 'Nenhuma categoria disponível'}
                                    </p>
                                ) : (
                                    categories.map(category => (
                                        <label key={category.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary rounded cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={formData.categories.includes(category.id)}
                                                onChange={() => handleCategoryToggle(category.id)}
                                                className="rounded border-gray-300 text-isla-primary focus:ring-isla-primary"
                                            />
                                            <span className="text-sm text-gray-900 dark:text-dark-text">{category.nome}</span>
                                        </label>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Botões */}
                        <div className="flex justify-end space-x-3 pt-4">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="px-6 py-2 bg-gray-200 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-lg hover:bg-gray-300 dark:hover:bg-dark-bg transition-colors"
                            >
                                {t('common.cancel') || 'Cancelar'}
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-6 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors"
                            >
                                {isSubmitting ? (t('adminPanel.creating') || 'Criando...') : (t('adminPanel.create') || 'Criar')}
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
    onSuccess: () => void;
    announce: (message: string) => void;
}

const NewCategoryModal: React.FC<NewCategoryModalProps> = ({ onClose, onSuccess, announce }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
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
        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_BASE_URL}/categories`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error('Erro ao criar categoria');
            }

            announce(t('adminPanel.categoryCreated') || 'Categoria criada com sucesso!');
            onSuccess();
        } catch (error) {
            console.error('Erro ao criar categoria:', error);
            announce('Erro ao criar categoria');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-md w-full mx-4">
                <div className="border-b border-gray-200 dark:border-dark-border px-6 py-4 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.newCategory') || 'Nova Categoria'}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                            {t('adminPanel.categoryName') || 'Nome'} *
                        </label>
                        <input
                            type="text"
                            value={formData.nome}
                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                            {t('adminPanel.categoryDescription') || 'Descrição'}
                        </label>
                        <textarea
                            value={formData.descricao}
                            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                        />
                    </div>

                    <div className="flex justify-end space-x-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-200 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-lg hover:bg-gray-300"
                        >
                            {t('common.cancel') || 'Cancelar'}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50"
                        >
                            {isSubmitting ? (t('adminPanel.creating') || 'Criando...') : (t('adminPanel.create') || 'Criar')}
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
    onSuccess: () => void;
    announce: (message: string) => void;
}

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
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error('Erro ao criar autor');
            }

            announce(t('adminPanel.authorCreated') || 'Autor criado com sucesso!');
            onSuccess();
        } catch (error) {
            console.error('Erro ao criar autor:', error);
            announce('Erro ao criar autor');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-md w-full mx-4">
                <div className="border-b border-gray-200 dark:border-dark-border px-6 py-4 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.newAuthor') || 'Novo Autor'}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                            {t('adminPanel.authorName') || 'Nome'} *
                        </label>
                        <input
                            type="text"
                            value={formData.nome}
                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-dark-text mb-2">
                            {t('adminPanel.authorBio') || 'Biografia'}
                        </label>
                        <textarea
                            value={formData.bio}
                            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                        />
                    </div>

                    <div className="flex justify-end space-x-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-200 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-lg hover:bg-gray-300"
                        >
                            {t('common.cancel') || 'Cancelar'}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark disabled:opacity-50"
                        >
                            {isSubmitting ? (t('adminPanel.creating') || 'Criando...') : (t('adminPanel.create') || 'Criar')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
