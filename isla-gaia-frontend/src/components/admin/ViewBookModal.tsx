import React, { useState, useEffect } from 'react';
import {
    X, Book, ChevronLeft, ChevronRight, BookOpen, FileText,
    GraduationCap, Monitor, Calendar, Globe, FileEdit,
    User, Tag, Info, AlertCircle, Layers, Hash,
    ClipboardList, MapPin, Copy, Check, Printer,
    Edit3, Trash2, ArrowLeftRight, History, Clock, Package
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { ConfirmationModal } from '../ConfirmationModal';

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
    onOpenEditBookModal?: (book: BookItem) => void;
    onOpenCreateLoanModal?: (book: BookItem) => void;
    onRemoveBook?: (bookId: number) => Promise<void>;
}

export const ViewBookModal: React.FC<ViewBookModalProps> = ({
    isOpen,
    onClose,
    book,
    onOpenEditBookModal,
    onOpenCreateLoanModal,
    onRemoveBook
}) => {
    const { t } = useLanguage();
    useLockBodyScroll(isOpen);
    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [activeTab, setActiveTab] = useState<'details' | 'history'>('details');
    const [isCopied, setIsCopied] = useState(false);
    const [circulationHistory, setCirculationHistory] = useState<any[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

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

    const getConditionInfo = (condicao: string | undefined) => {
        if (!condicao) return null;
        const conditionKey = condicao.toLowerCase();
        const conditions: { [key: string]: { label: string; icon: any; style: string; border: string } } = {
            'novo': { label: t('bookCondition.new') || 'Novo', icon: '✨', style: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' },
            'bom': { label: t('bookCondition.good') || 'Bom', icon: '✓', style: 'text-red-700 bg-red-50 dark:bg-red-900/20 dark:text-red-300', border: 'border-red-200 dark:border-red-800' },
            'aceitavel': { label: t('bookCondition.acceptable') || 'Aceitável', icon: '≈', style: 'text-amber-700 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' },
            'danificado': { label: t('bookCondition.damaged') || 'Danificado', icon: '⚠', style: 'text-red-700 bg-red-50 dark:bg-red-900/20 dark:text-red-300', border: 'border-red-200 dark:border-red-800' }
        };
        return conditions[conditionKey] || { label: condicao, icon: '?', style: 'text-gray-700 bg-gray-50 dark:bg-gray-800 dark:text-gray-300', border: 'border-gray-200 dark:border-gray-700' };
    };

    const getTypeInfo = (type: string) => {
        switch (type?.toLowerCase()) {
            case 'book': return { icon: <Book size={16} />, label: t('type.book') || 'Livro' };
            case 'article': return { icon: <FileText size={16} />, label: t('type.article') || 'Artigo' };
            case 'thesis': return { icon: <GraduationCap size={16} />, label: t('type.thesis') || 'Tese' };
            case 'ebook': return { icon: <Monitor size={16} />, label: t('type.ebook') || 'E-book' };
            default: return { icon: <BookOpen size={16} />, label: type || t('type.resource') || 'Recurso' };
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    /**
     * Converts image URLs from thumbnail format to detail format.
     * Replaces -thumb.webp with -detail.webp for high-quality detail viewing.
     * @param {string} url - The image URL to convert
     * @returns {string} The converted detail URL
     */
    const convertToDetailUrl = (url: string): string => {
        if (typeof url === 'string') {
            // Replace -thumb.webp with -detail.webp
            return url.replace(/-thumb\.webp$/, '-detail.webp');
        }
        return url;
    };

    useEffect(() => {
        setCurrentImageIndex(0);
        setActiveTab('details');

        // Fetch circulation history when book changes
        if (book?.id && isOpen) {
            fetchCirculationHistory(book.id);
        }
    }, [book?.id, isOpen]);

    const fetchCirculationHistory = async (bookId: number) => {
        try {
            setLoadingHistory(true);
            const response = await fetch(`${API_BASE_URL}/loans/book/${bookId}?limit=10`, {
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setCirculationHistory(data);
            } else if (response.status === 401) {
                console.error('Unauthorized: Please log in again');
                setCirculationHistory([]);
            } else {
                console.error(`Failed to fetch circulation history: ${response.status} ${response.statusText}`);
                setCirculationHistory([]);
            }
        } catch (error) {
            console.error('Error fetching circulation history:', error);
            setCirculationHistory([]);
        } finally {
            setLoadingHistory(false);
        }
    };

    const handleEditBook = () => {
        if (book && onOpenEditBookModal) {
            onOpenEditBookModal(book);
        }
    };

    const handleCreateLoan = () => {
        if (book && onOpenCreateLoanModal) {
            onOpenCreateLoanModal(book);
        }
    };

    const handleDeleteBook = async () => {
        if (!book || !onRemoveBook) return;

        setIsDeleting(true);
        try {
            await onRemoveBook(book.id);
            setShowDeleteConfirmation(false);
            onClose();
        } catch (error) {
            console.error('Erro ao abater recurso:', error);
        } finally {
            setIsDeleting(false);
        }
    };

    if (!isOpen || !book) return null;

    // Parse images from the imagens field
    const images: string[] = [];
    if (book.imagens) {
        try {
            // If imagens is a JSON string or already an array
            const parsed = typeof book.imagens === 'string' ? JSON.parse(book.imagens) : book.imagens;

            if (Array.isArray(parsed)) {
                const validImages = (parsed as unknown[])
                    .filter((img): img is string => typeof img === 'string' && img.trim() !== '')
                    .map(img => convertToDetailUrl(img));
                images.push(...validImages);
            }
        } catch (e) {
            // If it's a non-JSON string (comma-separated)
            if (typeof book.imagens === 'string') {
                const splitImages = book.imagens
                    .split(',')
                    .map((img) => img.trim())
                    .filter((img) => img)
                    .map(img => convertToDetailUrl(img));
                images.push(...splitImages);
            } else if (Array.isArray(book.imagens)) {
                // Handles case where imagens is already an array
                const validImages = (book.imagens as unknown[])
                    .filter((img): img is string => typeof img === 'string' && img.trim() !== '')
                    .map(img => convertToDetailUrl(img));
                images.push(...validImages);
            }
        }
    }

    const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % images.length);
    const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    const typeInfo = getTypeInfo(book.tipo);
    const conditionInfo = getConditionInfo(book.condicao);

    return (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4 font-sans text-slate-800 dark:text-slate-200">
            <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-6xl max-h-[95vh] flex flex-col overflow-hidden border border-gray-200 dark:border-zinc-800">

                {/* HEADER */}
                <div className="flex justify-between items-start px-8 py-5 border-b border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shrink-0 rounded-t-xl">
                    <div className="flex-1 pr-8">
                        <div className="flex items-center gap-3 mb-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 uppercase tracking-wide">
                                {typeInfo.icon}
                                {typeInfo.label}
                            </span>
                            {Boolean(book.is_novidade) && (
                                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                    ✨ {t('viewBook.featured') || 'Novidade'}
                                </span>
                            )}
                        </div>
                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                            {book.titulo}
                        </h1>

                        {/* Authors */}
                        <div className="mt-3 flex flex-wrap gap-2">
                            {book.autores ? book.autores.split(',').map((author, index) => (
                                <span
                                    key={index}
                                    className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white hover:opacity-90 border transition-all cursor-pointer"
                                    style={{ backgroundColor: '#c7072c', borderColor: '#c7072c' }}
                                    title={t('viewBook.seeAuthor') || 'Ver mais obras deste autor'}
                                >
                                    <User size={14} className="mr-1.5 opacity-70" />
                                    {author.trim()}
                                </span>
                            )) : <span className="text-slate-400">{t('viewBook.unknownAuthor') || 'Autor desconhecido'}</span>}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-200 bg-transparent hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
                        aria-label={t('common.close') || 'Close'}
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* BODY */}
                <div className="flex-1 overflow-y-auto bg-white dark:bg-zinc-900">
                    <div className="flex flex-col lg:flex-row min-h-full">

                        {/* LEFT COLUMN */}
                        <div className="w-full lg:w-[340px] bg-slate-50 dark:bg-zinc-950/30 p-6 flex flex-col border-r border-gray-100 dark:border-zinc-800 flex-shrink-0">

                            {/* Image */}
                            <div className="relative w-full aspect-[2/3] shadow-md rounded-lg overflow-hidden bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 self-center">
                                {images.length > 0 ? (
                                    <>
                                        <img src={images[currentImageIndex]} alt={book.titulo} className="w-full h-full object-cover" />
                                        {images.length > 1 && (
                                            <div className="absolute inset-0 flex items-center justify-between px-2 opacity-0 hover:opacity-100 transition-opacity">
                                                <button onClick={prevImage} className="bg-white/80 p-1.5 rounded-full shadow hover:bg-white" aria-label={t('common.previous') || 'Previous'}>
                                                    <ChevronLeft size={16} className="text-slate-700 dark:text-slate-800" />
                                                </button>
                                                <button onClick={nextImage} className="bg-white/80 p-1.5 rounded-full shadow hover:bg-white" aria-label={t('common.next') || 'Next'}>
                                                    <ChevronRight size={16} className="text-slate-700 dark:text-slate-800" />
                                                </button>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-slate-300">
                                        <Book size={48} strokeWidth={1} />
                                    </div>
                                )}
                            </div>

                            {/* Location & Stock */}
                            <div className="mt-6 space-y-3">
                                <div className="bg-white dark:bg-zinc-800 p-4 rounded-xl border border-gray-200 dark:border-zinc-700 shadow-sm">
                                    <div className="flex items-center gap-2 mb-1">
                                        <MapPin size={16} className="text-slate-400" />
                                        <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Código do Recurso</span>
                                    </div>
                                    <div className="text-xl font-mono font-bold text-slate-800 dark:text-slate-200 tracking-tight">
                                        {book.codigo || t('viewBook.noCode') || "S/ Cota"}
                                    </div>
                                </div>

                                <div className={`p-4 rounded-xl border flex justify-between items-center ${book.stock && book.stock > 0 ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800 text-red-800 dark:text-red-300'}`}>
                                    <div className="flex items-center gap-2">
                                        <Package size={16} />
                                        <span className="text-xs font-bold uppercase tracking-wider">{t('adminPanel.stock') || 'Stock Físico'}</span>
                                    </div>
                                    <span className="text-lg font-bold">{book.stock || 0}</span>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN */}
                        <div className="flex-1 flex flex-col">

                            {/* TABS */}
                            <div className="flex items-center px-8 border-b border-gray-100 dark:border-zinc-800 sticky top-0 bg-white dark:bg-zinc-900 z-10 pt-4">
                                <button
                                    onClick={() => setActiveTab('details')}
                                    className={`pb-3 px-1 mr-6 text-sm font-bold uppercase tracking-wide border-b-2 transition-colors ${activeTab === 'details' ? 'border-isla-primary text-isla-primary' : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400'}`}
                                >
                                    {t('viewBook.detailsTab') || 'Detalhes & Estado'}
                                </button>
                                <button
                                    onClick={() => setActiveTab('history')}
                                    className={`pb-3 px-1 text-sm font-bold uppercase tracking-wide border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'history' ? 'border-isla-primary text-isla-primary' : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400'}`}
                                >
                                    <History size={16} />
                                    {t('viewBook.historyTab') || 'Histórico de Circulação'}
                                </button>
                            </div>

                            {/* TAB CONTENT */}
                            <div className="p-8">
                                {activeTab === 'details' ? (
                                    <div className="space-y-8">
                                        {/* Technical Data Grid */}
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                            <div>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-1">ISBN</p>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono text-base font-medium text-slate-800 dark:text-slate-200">
                                                        {book.isbn || "N/A"}
                                                    </span>
                                                    {book.isbn && (
                                                        <button
                                                            onClick={() => copyToClipboard(book.isbn!)}
                                                            className="text-slate-400 hover:text-isla-primary dark:text-slate-500 dark:hover:text-isla-primary transition-colors"
                                                            title={t('common.copy') || 'Copiar ISBN'}
                                                        >
                                                            {isCopied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <div>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-1">{t('viewBook.publisher') || 'Editora'}</p>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{book.editora || "-"}</p>
                                            </div>
                                             <div>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-1">{t('viewBook.edition') || 'Edição'}</p>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{book.edicao || "-"}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-1">{t('viewBook.year') || 'Ano'}</p>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{book.ano || "-"}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-1">{t('viewBook.language') || 'Idioma'}</p>
                                                <p className="font-medium text-slate-800 capitalize dark:text-slate-200">
                                                    {book.idioma === 'portuguese' ? t('language.portuguese') :
                                                    book.idioma === 'english' ? t('language.english') :
                                                    book.idioma === 'spanish' ? t('language.spanish') :
                                                    book.idioma === 'french' ? t('language.french') : book.idioma || "-"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-1">{t('viewBook.pages') || 'Páginas'}</p>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{book.paginas || "-"}</p>
                                            </div>
                                        </div>

                                        <hr className="border-gray-100 dark:border-zinc-800" />

                                        {/* Condition & Notes */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <div>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-2">{t('viewBook.condition') || 'Condição Física'}</p>
                                                {conditionInfo && (
                                                    <div className={`inline-flex items-center px-3 py-2 rounded-lg border w-full justify-center ${conditionInfo.style} ${conditionInfo.border}`}>
                                                        <span className="mr-2">{conditionInfo.icon}</span>
                                                        <span className="font-bold">{conditionInfo.label}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="md:col-span-2">
                                                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase mb-2">{t('viewBook.notes') || 'Observações / Danos'}</p>
                                                <div className="bg-slate-50 dark:bg-zinc-800 rounded-lg p-3 border border-slate-100 dark:border-zinc-700 min-h-[50px] text-sm text-slate-600 dark:text-slate-300">
                                                    {book.notas_condicao || t('viewBook.noNotes') || "Sem observações registadas."}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Categories & Summary */}
                                        <div>
                                            <div className="flex flex-wrap gap-2 mb-4">
                                                {book.categorias?.split(',').map((cat, i) => (
                                                    <span key={i} className="px-2 py-1 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 text-xs rounded border border-gray-200 dark:border-zinc-700 uppercase">
                                                        {translateCategory(cat.trim())}
                                                    </span>
                                                ))}
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed text-justify">
                                                {book.resumo}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    /* History Tab */
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between mb-4">
                                            <h3 className="text-sm font-bold uppercase text-slate-500 dark:text-slate-400">{t('viewBook.last5Movements') || 'Últimos 5 Movimentos'}</h3>
                                        </div>

                                        {loadingHistory ? (
                                            <div className="flex justify-center py-8">
                                                <div className="animate-spin h-8 w-8 border-4 border-slate-300 border-t-[#c7072c] rounded-full"></div>
                                            </div>
                                        ) : circulationHistory.length > 0 ? (
                                            <div className="relative border-l-2 border-slate-100 dark:border-zinc-800 ml-3 space-y-8 py-2">
                                                {circulationHistory.map((item) => (
                                                    <div key={item.id} className="relative pl-6">
                                                        <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-white dark:border-zinc-900 ${item.status === 'loaned' ? 'bg-[#c7072c]' : 'bg-emerald-500'}`}></div>
                                                        <div className="flex justify-between items-start">
                                                            <div>
                                                                <p className="text-sm font-bold text-slate-800 dark:text-white">{item.action}</p>
                                                                <p className="text-sm text-slate-500 dark:text-slate-400">{item.user}</p>
                                                            </div>
                                                            <span className="text-xs font-mono text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-zinc-800 px-2 py-1 rounded">
                                                                {item.date}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8">
                                                <p className="text-slate-500 dark:text-slate-400">{t('viewBook.noHistory') || 'Sem histórico de circulação'}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* FOOTER ACTION BAR */}
                <div className="bg-slate-50 dark:bg-zinc-950 border-t border-slate-200 dark:border-zinc-800 p-4 px-8 flex justify-between items-center shrink-0">
                    <div className="flex gap-3">
                        <button
                            onClick={handleEditBook}
                            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-600 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-zinc-700 hover:text-[#c7072c] transition-colors shadow-sm"
                        >
                            <Edit3 size={16} />
                            {t('common.edit') || 'Editar Dados'}
                        </button>
                    </div>

                    <div className="flex gap-3">
                        {book.stock && book.stock > 0 ? (
                            <button
                                onClick={handleCreateLoan}
                                className="flex items-center gap-2 px-5 py-2 hover:opacity-90 text-white dark:text-white rounded-lg text-sm font-bold shadow-md transition-all"
                                style={{ backgroundColor: '#c7072c' }}
                            >
                                <ArrowLeftRight size={18} />
                                {t('adminPanel.createLoan') || 'Registar Empréstimo'}
                            </button>
                        ) : (
                            <button className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white rounded-lg text-sm font-bold shadow-md transition-colors">
                                <ArrowLeftRight size={18} />
                                {t('viewBook.return') || 'Registar Devolução'}
                            </button>
                        )}
                        <button
                            onClick={() => setShowDeleteConfirmation(true)}
                            className="p-2 text-slate-400 hover:text-red-600 dark:text-slate-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                            title={t('viewBook.removeResource') || 'Abater Recurso'}
                        >
                            <Trash2 size={20} />
                        </button>
                    </div>
                </div>
            </div>

            {/* CONFIRMATION MODAL */}
            <ConfirmationModal
                isOpen={showDeleteConfirmation}
                title={t('viewBook.removeResourceTitle') || 'Abater Recurso'}
                message={t('viewBook.removeResourceMessage') || `Tem a certeza que deseja abater o livro "${book.titulo}"? Esta ação não pode ser desfeita.`}
                confirmText={t('common.delete') || 'Abater'}
                cancelText={t('common.cancel') || 'Cancelar'}
                isDangerous={true}
                isLoading={isDeleting}
                onConfirm={handleDeleteBook}
                onCancel={() => setShowDeleteConfirmation(false)}
            />
        </div>
    );
};
