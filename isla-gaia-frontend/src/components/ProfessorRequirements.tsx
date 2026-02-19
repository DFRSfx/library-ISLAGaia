import React, { useState, useEffect } from 'react';
import { Book, Plus, Edit, Trash2, CheckCircle, Clock, XCircle, Search } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../hooks/useToast';

interface CourseRequirement {
    id: number;
    book_id: number;
    titulo: string;
    isbn?: string;
    authors?: string;
    course_name: string;
    course_code?: string;
    semester?: string;
    academic_year?: string;
    required_copies: number;
    is_mandatory: boolean;
    notes?: string;
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
    updated_at: string;
}

interface BookSearchResult {
    id: number;
    titulo: string;
    isbn?: string;
    autores?: string;
}

/**
 * Professor course requirements management component
 *
 * Allows professors to manage book requirements for their courses. Provides full CRUD
 * (Create, Read, Update, Delete) operations for course requirements with book search,
 * status filtering, and detailed requirement information display.
 *
 * @returns {JSX.Element} Complete requirements management interface with table and modals
 *
 * @remarks
 * Features:
 * - Book search with autocomplete for selecting required books
 * - Create new course requirements with detailed information
 * - Edit existing requirements
 * - Delete requirements with confirmation
 * - Filter by status (all, pending, approved, rejected)
 * - Displays book info, course details, required copies, and status badges
 * - Color-coded status indicators (yellow=pending, green=approved, red=rejected)
 * - Academic year auto-filled with current/next year
 * - Mandatory vs recommended designation
 * - Notes field for additional information
 *
 * API Endpoints:
 * - GET `/course-requirements/my-requirements` - Fetch professor's requirements
 * - GET `/books?search={query}` - Search books for selection
 * - POST `/course-requirements` - Create new requirement
 * - PUT `/course-requirements/{id}` - Update requirement
 * - DELETE `/course-requirements/{id}` - Delete requirement
 */
export const ProfessorRequirements: React.FC = () => {
    const { t } = useLanguage();
    const toast = useToast();
    const [requirements, setRequirements] = useState<CourseRequirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingRequirement, setEditingRequirement] = useState<CourseRequirement | null>(null);
    const [statusFilter, setStatusFilter] = useState<string>('all');

    // Form state
    const [bookSearch, setBookSearch] = useState('');
    const [searchResults, setSearchResults] = useState<BookSearchResult[]>([]);
    const [selectedBook, setSelectedBook] = useState<BookSearchResult | null>(null);
    const [formData, setFormData] = useState({
        course_name: '',
        course_code: '',
        semester: '',
        academic_year: '',
        required_copies: 1,
        is_mandatory: true,
        notes: ''
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        fetchRequirements();
    }, [statusFilter]);

    const fetchRequirements = async () => {
        try {
            const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
            const response = await fetch(`${API_BASE_URL}/course-requirements/my-requirements${params}`, {
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                setRequirements(data.data || []);
            }
        } catch (error) {
            console.error('Error fetching requirements:', error);
            toast.error(t('professor.errorLoadingRequirements') || 'Erro ao carregar requisitos');
        } finally {
            setLoading(false);
        }
    };

    const searchBooks = async (query: string) => {
        if (query.length < 2) {
            setSearchResults([]);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/books?search=${encodeURIComponent(query)}&limit=10`, {
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (response.ok) {
                const result = await response.json();
                setSearchResults(result.data || []);
            }
        } catch (error) {
            console.error('Error searching books:', error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedBook) {
            toast.error(t('professor.selectBook') || 'Por favor selecione um livro');
            return;
        }

        const payload = {
            book_id: selectedBook.id,
            ...formData
        };

        try {
            const url = editingRequirement
                ? `${API_BASE_URL}/course-requirements/${editingRequirement.id}`
                : `${API_BASE_URL}/course-requirements`;

            const method = editingRequirement ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                toast.success(
                    editingRequirement
                        ? t('professor.requirementUpdated') || 'Requisito atualizado com sucesso'
                        : t('professor.requirementCreated') || 'Requisito criado com sucesso'
                );
                closeModal();
                fetchRequirements();
            } else {
                const error = await response.json();
                toast.error(error.error || t('professor.errorSavingRequirement') || 'Erro ao guardar requisito');
            }
        } catch (error) {
            console.error('Error saving requirement:', error);
            toast.error(t('professor.errorSavingRequirement') || 'Erro ao guardar requisito');
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm(t('professor.confirmDelete') || 'Tem certeza que deseja eliminar este requisito?')) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/course-requirements/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
                credentials: 'include'
            });

            if (response.ok) {
                toast.success(t('professor.requirementDeleted') || 'Requisito eliminado com sucesso');
                fetchRequirements();
            } else {
                toast.error(t('professor.errorDeletingRequirement') || 'Erro ao eliminar requisito');
            }
        } catch (error) {
            console.error('Error deleting requirement:', error);
            toast.error(t('professor.errorDeletingRequirement') || 'Erro ao eliminar requisito');
        }
    };

    const openAddModal = () => {
        setEditingRequirement(null);
        setSelectedBook(null);
        setBookSearch('');
        setSearchResults([]);
        setFormData({
            course_name: '',
            course_code: '',
            semester: '',
            academic_year: new Date().getFullYear() + '/' + (new Date().getFullYear() + 1),
            required_copies: 1,
            is_mandatory: true,
            notes: ''
        });
        setShowAddModal(true);
    };

    const openEditModal = (requirement: CourseRequirement) => {
        setEditingRequirement(requirement);
        setSelectedBook({
            id: requirement.book_id,
            titulo: requirement.titulo,
            isbn: requirement.isbn,
            autores: requirement.authors
        });
        setFormData({
            course_name: requirement.course_name,
            course_code: requirement.course_code || '',
            semester: requirement.semester || '',
            academic_year: requirement.academic_year || '',
            required_copies: requirement.required_copies,
            is_mandatory: requirement.is_mandatory,
            notes: requirement.notes || ''
        });
        setShowAddModal(true);
    };

    const closeModal = () => {
        setShowAddModal(false);
        setEditingRequirement(null);
        setSelectedBook(null);
        setBookSearch('');
        setSearchResults([]);
    };

    const getStatusBadge = (status: string) => {
        const badges = {
            pending: {
                icon: Clock,
                text: t('status.pending') || 'Pendente',
                className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
            },
            approved: {
                icon: CheckCircle,
                text: t('status.approved') || 'Aprovado',
                className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            },
            rejected: {
                icon: XCircle,
                text: t('status.rejected') || 'Rejeitado',
                className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
            }
        };

        const badge = badges[status as keyof typeof badges] || badges.pending;
        const Icon = badge.icon;

        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.className}`}>
                <Icon size={14} className="mr-1" />
                {badge.text}
            </span>
        );
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="w-8 h-8 border-4 border-isla-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <p className="text-gray-600 dark:text-dark-text-secondary">
                    {t('professor.courseRequirementsDescription') || 'Indique os livros necessários para as suas disciplinas'}
                </p>
                <button
                    onClick={openAddModal}
                    className="flex items-center px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors"
                >
                    <Plus size={20} className="mr-2" />
                    {t('professor.addRequirement') || 'Adicionar Requisito'}
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-2">
                {['all', 'pending', 'approved', 'rejected'].map(status => (
                    <button
                        key={status}
                        onClick={() => setStatusFilter(status)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            statusFilter === status
                                ? 'bg-isla-primary text-white'
                                : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text hover:bg-gray-200 dark:hover:bg-dark-bg'
                        }`}
                    >
                        {t(`professor.filter${status.charAt(0).toUpperCase() + status.slice(1)}`) || status}
                    </button>
                ))}
            </div>

            {/* Requirements List - Table Format */}
            {requirements.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg border border-gray-200 dark:border-dark-border">
                    <Book size={40} className="mx-auto text-gray-400 mb-3" />
                    <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                        {t('professor.noRequirements') || 'Ainda não adicionou requisitos de livros'}
                    </p>
                </div>
            ) : (
                <div className="border border-gray-200 dark:border-dark-border rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-dark-bg-tertiary border-b border-gray-200 dark:border-dark-border">
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('professor.book') || 'Livro'}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('professor.course') || 'Disciplina'}
                                    </th>
                                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('professor.copies') || 'Exemplares'}
                                    </th>
                                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('professor.status') || 'Estado'}
                                    </th>
                                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-dark-text-secondary uppercase tracking-wider">
                                        {t('professor.actions') || 'Ações'}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-dark-border bg-white dark:bg-dark-bg-secondary">
                                {requirements.map(requirement => (
                                    <tr
                                        key={requirement.id}
                                        className="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                                    >
                                        {/* Book Info */}
                                        <td className="px-3 py-3">
                                            <div className="flex items-start gap-2 min-w-[220px]">
                                                <Book size={16} className="text-isla-primary mt-0.5 flex-shrink-0" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-dark-text line-clamp-1">
                                                        {requirement.titulo}
                                                    </p>
                                                    {requirement.authors && (
                                                        <p className="text-xs text-gray-600 dark:text-dark-text-secondary line-clamp-1">
                                                            {requirement.authors}
                                                        </p>
                                                    )}
                                                    {requirement.isbn && (
                                                        <p className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                            ISBN: {requirement.isbn}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        {/* Course Info */}
                                        <td className="px-3 py-3">
                                            <div className="min-w-[200px]">
                                                <p className="text-sm font-medium text-gray-900 dark:text-dark-text line-clamp-1">
                                                    {requirement.course_name}
                                                    {requirement.course_code && (
                                                        <span className="text-gray-500 ml-1">({requirement.course_code})</span>
                                                    )}
                                                </p>
                                                <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                                                    {requirement.academic_year && (
                                                        <span className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                            {requirement.academic_year}
                                                        </span>
                                                    )}
                                                    {requirement.semester && (
                                                        <span className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                            • {requirement.semester}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="mt-1">
                                                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                                                        requirement.is_mandatory
                                                            ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                                                    }`}>
                                                        {requirement.is_mandatory
                                                            ? t('common.mandatory') || 'Obrigatório'
                                                            : t('common.recommended') || 'Recomendado'}
                                                    </span>
                                                </div>
                                                {requirement.notes && (
                                                    <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-1 line-clamp-2">
                                                        💬 {requirement.notes}
                                                    </p>
                                                )}
                                            </div>
                                        </td>

                                        {/* Copies */}
                                        <td className="px-3 py-3 text-center">
                                            <div className="text-sm font-semibold text-gray-900 dark:text-dark-text">
                                                {requirement.required_copies}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-dark-text-muted">
                                                {requirement.required_copies === 1 ? 'exemplar' : 'exemplares'}
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td className="px-3 py-3 text-center">
                                            <div className="flex flex-col items-center gap-1">
                                                {getStatusBadge(requirement.status)}
                                                <span className="text-xs text-gray-500 dark:text-dark-text-muted whitespace-nowrap">
                                                    {new Date(requirement.created_at).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Actions */}
                                        <td className="px-3 py-3">
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    onClick={() => openEditModal(requirement)}
                                                    className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                                                    title={t('common.edit') || 'Editar'}
                                                >
                                                    <Edit size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(requirement.id)}
                                                    className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                                    title={t('common.delete') || 'Eliminar'}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Add/Edit Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200 dark:border-dark-border">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-dark-text">
                                {editingRequirement
                                    ? t('professor.editRequirement') || 'Editar Requisito'
                                    : t('professor.addRequirement') || 'Adicionar Requisito'}
                            </h3>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {/* Book Search */}
                            {!editingRequirement && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('professor.searchBook') || 'Pesquisar Livro'} *
                                    </label>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                        <input
                                            type="text"
                                            value={bookSearch}
                                            onChange={(e) => {
                                                setBookSearch(e.target.value);
                                                searchBooks(e.target.value);
                                            }}
                                            placeholder={t('professor.searchBookPlaceholder') || 'Digite o título ou ISBN...'}
                                            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                        />
                                    </div>
                                    {searchResults.length > 0 && (
                                        <div className="mt-2 border border-gray-200 dark:border-dark-border rounded-lg max-h-48 overflow-y-auto">
                                            {searchResults.map(book => (
                                                <button
                                                    key={book.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedBook(book);
                                                        setBookSearch(book.titulo);
                                                        setSearchResults([]);
                                                    }}
                                                    className="w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                                                >
                                                    <div className="font-medium text-gray-900 dark:text-dark-text">{book.titulo}</div>
                                                    {book.autores && (
                                                        <div className="text-sm text-gray-600 dark:text-dark-text-secondary">{book.autores}</div>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {selectedBook && (
                                        <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                                            <div className="flex items-center text-green-800 dark:text-green-400">
                                                <CheckCircle size={18} className="mr-2" />
                                                <span className="font-medium">{t('professor.bookSelected') || 'Livro selecionado'}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {editingRequirement && selectedBook && (
                                <div className="p-3 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
                                    <div className="font-medium text-gray-900 dark:text-dark-text">{selectedBook.titulo}</div>
                                    {selectedBook.autores && (
                                        <div className="text-sm text-gray-600 dark:text-dark-text-secondary">{selectedBook.autores}</div>
                                    )}
                                </div>
                            )}

                            {/* Course Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                    {t('professor.courseName') || 'Nome da Disciplina'} *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.course_name}
                                    onChange={(e) => setFormData({ ...formData, course_name: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Course Code & Semester */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('professor.courseCode') || 'Código da Disciplina'}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.course_code}
                                        onChange={(e) => setFormData({ ...formData, course_code: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('professor.semester') || 'Semestre'}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.semester}
                                        onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                                        placeholder="1º Semestre"
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>
                            </div>

                            {/* Academic Year & Required Copies */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('professor.academicYear') || 'Ano Letivo'}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.academic_year}
                                        onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                                        placeholder="2024/2025"
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('professor.requiredCopies') || 'Exemplares Sugeridos'}
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.required_copies}
                                        onChange={(e) => setFormData({ ...formData, required_copies: parseInt(e.target.value) })}
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>
                            </div>

                            {/* Mandatory Checkbox */}
                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    id="is_mandatory"
                                    checked={formData.is_mandatory}
                                    onChange={(e) => setFormData({ ...formData, is_mandatory: e.target.checked })}
                                    className="w-4 h-4 text-isla-primary border-gray-300 rounded focus:ring-isla-primary"
                                />
                                <label htmlFor="is_mandatory" className="ml-2 text-sm text-gray-700 dark:text-dark-text">
                                    {t('professor.isMandatory') || 'Livro obrigatório (senão é recomendado)'}
                                </label>
                            </div>

                            {/* Notes */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                    {t('professor.notes') || 'Notas'}
                                </label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    rows={3}
                                    placeholder={t('professor.notesPlaceholder') || 'Informações adicionais...'}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-dark-border">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 text-gray-700 dark:text-dark-text bg-gray-100 dark:bg-dark-bg-tertiary rounded-lg hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                                >
                                    {t('common.cancel') || 'Cancelar'}
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors"
                                    disabled={!selectedBook}
                                >
                                    {editingRequirement
                                        ? t('adminPanel.update') || 'Atualizar'
                                        : t('adminPanel.create') || 'Criar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
