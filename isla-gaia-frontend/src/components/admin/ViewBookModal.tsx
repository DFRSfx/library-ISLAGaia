import React, { useState, useEffect, useMemo } from 'react';
import {
    X, Book, ChevronLeft, ChevronRight, BookOpen, FileText,
    GraduationCap, Monitor, MapPin, Copy, Check,
    Edit3, Trash2, ArrowLeftRight, History, Package,
    Info, Calendar, Globe, Layers
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { ConfirmationModal } from '../ConfirmationModal';
import { ISLA_PRIMARY_COLOR, CONDITION_STYLES } from '../../constants/bookConstants';

// --- INTERFACES ---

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

interface CirculationHistoryItem {
    id: number;
    action: string;
    user: string;
    date: string;
    status: string;
}

interface ViewBookModalProps {
    isOpen: boolean;
    onClose: () => void;
    book: BookItem | null;
    onOpenEditBookModal?: (book: BookItem) => void;
    onOpenCreateLoanModal?: (book: BookItem) => void;
    onOpenReturnModal?: (book: BookItem) => void;
    onRemoveBook?: (bookId: number) => Promise<void>;
}

// --- SUB-COMPONENTES ---

const DefinitionItem = ({ label, value, icon: Icon, fullWidth = false, copyValue = null, onCopy }: any) => (
    <div className={`flex flex-col ${fullWidth ? 'col-span-full' : ''} group`}>
        <dt className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            {Icon && <Icon size={12} className="opacity-70" />}
            {label}
        </dt>
        <dd className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed min-h-[24px]">
            <span className="break-words w-full">{value || "—"}</span>
            {copyValue && onCopy && (
                <button
                    onClick={() => onCopy(copyValue)}
                    className="p-1 text-slate-300 hover:text-isla-primary transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                    title="Copiar"
                    aria-label="Copiar valor"
                >
                    <Copy size={14} />
                </button>
            )}
        </dd>
    </div>
);

const StatusBadge = ({ icon: Icon, label, value, colorClass }: any) => (
    <div className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${colorClass}`}>
        <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-white/80 dark:bg-black/30">
                <Icon size={16} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider opacity-90">{label}</span>
        </div>
        <span className="text-lg font-bold tabular-nums">{value}</span>
    </div>
);

// --- COMPONENTE PRINCIPAL ---

export const ViewBookModal: React.FC<ViewBookModalProps> = ({
    isOpen,
    onClose,
    book,
    onOpenEditBookModal,
    onOpenCreateLoanModal,
    onOpenReturnModal,
    onRemoveBook
}) => {
    const { t } = useLanguage();
    useLockBodyScroll(isOpen);
    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    // State
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [activeTab, setActiveTab] = useState<'details' | 'history'>('details');
    const [isCopied, setIsCopied] = useState(false);
    const [circulationHistory, setCirculationHistory] = useState<CirculationHistoryItem[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [hasActiveLoans, setHasActiveLoans] = useState(false);
    const [imageError, setImageError] = useState(false);
    const [copies, setCopies] = useState<Array<{ id: number; codigo_exemplar: string; estado: string; notas_condicao: string | null; ativo: boolean }>>([]);

    // Memos
    const authors = useMemo(() => {
        if (!book?.autores) return [];
        return book.autores.split(',').map(a => a.trim()).filter(a => a.length > 0);
    }, [book?.autores]);

    const categories = useMemo(() => {
        if (!book?.categorias) return [];
        return book.categorias.split(',').map(c => c.trim()).filter(c => c.length > 0);
    }, [book?.categorias]);

    const toDetailUrl = (url: string): string =>
        url.includes('-thumb.webp') ? url.replace('-thumb.webp', '-detail.webp') : url;

    const images = useMemo(() => {
        if (!book?.imagens) return [];
        try {
            const parsed = typeof book.imagens === 'string' ? JSON.parse(book.imagens) : book.imagens;
            if (Array.isArray(parsed)) {
                return parsed
                    .filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
                    .map(toDetailUrl);
            }
        } catch {
            if (typeof book.imagens === 'string') {
                return book.imagens.split(',').map(img => img.trim()).filter(img => img.length > 0).map(toDetailUrl);
            }
        }
        return [];
    }, [book?.imagens]);

    // Helpers
    const getConditionStyle = (condicao: string | undefined) => {
        if (!condicao) return null;
        const key = condicao.toLowerCase();
        // Fallback genérico se a chave não existir
        return CONDITION_STYLES[key as keyof typeof CONDITION_STYLES] || {
            textColor: 'text-slate-700 dark:text-slate-300',
            bgColor: 'bg-slate-100 dark:bg-zinc-800',
            borderColor: 'border-slate-200 dark:border-zinc-700',
            icon: <Info size={16} />
        };
    };

    const getConditionLabel = (condicao: string | undefined) => {
        if (!condicao) return t('viewBook.condition');
        // Tenta traduzir, se falhar usa o texto original
        return t(`bookCondition.${condicao.toLowerCase()}`) || condicao;
    };

    const getTypeInfo = (type: string) => {
        const typeKey = type?.toLowerCase();
        switch (typeKey) {
            case 'book': return { icon: <Book size={14} />, label: t('type.book') };
            case 'article': return { icon: <FileText size={14} />, label: t('type.article') };
            case 'thesis': return { icon: <GraduationCap size={14} />, label: t('type.thesis') };
            case 'ebook': return { icon: <Monitor size={14} />, label: t('type.ebook') };
            default: return { icon: <BookOpen size={14} />, label: t('type.resource') };
        }
    };

    const getLanguageLabel = (idioma: string | undefined): string => {
        if (!idioma) return '-';
        const map: { [key: string]: string } = {
            'portuguese': t('language.portuguese'),
            'english': t('language.english'),
            'spanish': t('language.spanish'),
            'french': t('language.french'),
        };
        return map[idioma.toLowerCase()] || idioma;
    };

    const copyToClipboard = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch (error) {
            console.error('Failed to copy', error);
        }
    };

    // --- HANDLERS (CORRIGIDO: Reintroduzidos) ---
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

    const handleReturn = () => {
        if (book && onOpenReturnModal) {
            onOpenReturnModal(book);
        }
    };

    const handleDelete = async () => {
        if (!book || !onRemoveBook) return;
        setIsDeleting(true);
        try {
            await onRemoveBook(book.id);
            setShowDeleteConfirmation(false);
            onClose();
        } finally {
            setIsDeleting(false);
        }
    };

    // Effects
    useEffect(() => {
        setCurrentImageIndex(0);
        setImageError(false);
        setActiveTab('details');
        setCopies([]);
        if (book?.id && isOpen) {
            fetchCirculationHistory(book.id);
            fetchCopies(book.id);
        }
    }, [book?.id, isOpen]);

    const fetchCopies = async (bookId: number) => {
        try {
            const res = await fetch(`${API_BASE_URL}/admin/books/${bookId}/copies`, {
                credentials: 'include'
            });
            if (res.ok) {
                const data = await res.json();
                setCopies(data);
            }
        } catch {
            // Silently fail — copies display is non-critical
        }
    };

    const fetchCirculationHistory = async (bookId: number) => {
        try {
            setLoadingHistory(true);
            const response = await fetch(`${API_BASE_URL}/loans/book/${bookId}?limit=5`, {
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                const data = await response.json();
                setCirculationHistory(data);
                setHasActiveLoans(data.some((item: any) => ['loaned', 'active'].includes(item.status)));
            } else {
                setCirculationHistory([]);
                setHasActiveLoans(false);
            }
        } catch (error) {
            console.error('Error fetching history:', error);
            setCirculationHistory([]);
        } finally {
            setLoadingHistory(false);
        }
    };

    // Render Logic
    if (!isOpen || !book) return null;

    const hasStock = (book.stock ?? 0) > 0;
    const typeInfo = getTypeInfo(book.tipo);

    return (
        <div className="fixed inset-0 bg-stone-900/75 flex items-center justify-center z-50 p-4 sm:p-6 font-sans text-slate-800 dark:text-slate-200">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden ring-1 ring-white/10">

                {/* HEADER */}
                <div className="flex justify-between items-start px-8 py-6 bg-white dark:bg-zinc-900 border-b border-gray-100 dark:border-zinc-800 shrink-0">
                    <div className="flex-1 pr-8">
                        {/* Tags / Badges */}
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 uppercase tracking-wide">
                                {typeInfo.icon}
                                {typeInfo.label}
                            </span>
                            {Boolean(book.is_novidade) && (
                                <span className="text-xs font-bold text-amber-600 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 px-2.5 py-1 rounded-md uppercase tracking-wider flex items-center gap-1">
                                    ✨ {t('viewBook.featured')}
                                </span>
                            )}
                        </div>

                        {/* Título Principal */}
                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white leading-tight mb-2">
                            {book.titulo}
                        </h1>

                        {/* Autores */}
                        <div className="flex flex-wrap gap-2 items-center text-sm">
                            {authors.length > 0 ? (
                                <>
                                    <span className="text-xs uppercase font-bold text-slate-400">{t('common.by')}</span>
                                    {authors.map((author, i) => (
                                        <span key={i} className="font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-zinc-800 px-2 py-0.5 rounded border border-slate-100 dark:border-zinc-700">
                                            {author}
                                        </span>
                                    ))}
                                </>
                            ) : (
                                <span className="text-slate-400 italic text-sm">{t('viewBook.unknownAuthor')}</span>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-2.5 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-full transition-all"
                        aria-label={t('common.close')}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* CONTENT BODY */}
                <div className="flex-1 overflow-y-auto bg-white dark:bg-zinc-900">
                    <div className="flex flex-col md:flex-row min-h-full">

                        {/* ESQUERDA: Imagem e Status (30-35% largura) */}
                        <div className="w-full md:w-[320px] lg:w-[350px] p-6 md:p-8 flex flex-col gap-6 border-r border-gray-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50">
                            
                            {/* Card da Imagem */}
                            <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden shadow-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 group">
                                {images.length > 0 && !imageError ? (
                                    <>
                                        <img 
                                            src={images[currentImageIndex]} 
                                            alt={book.titulo} 
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            onError={() => setImageError(true)}
                                        />
                                        {images.length > 1 && (
                                            <>
                                                <button 
                                                    onClick={() => setCurrentImageIndex(p => (p - 1 + images.length) % images.length)}
                                                    className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                                                >
                                                    <ChevronLeft size={20} />
                                                </button>
                                                <button 
                                                    onClick={() => setCurrentImageIndex(p => (p + 1) % images.length)}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                                                >
                                                    <ChevronRight size={20} />
                                                </button>
                                                <div className="absolute bottom-3 right-3 bg-black/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                    {currentImageIndex + 1} / {images.length}
                                                </div>
                                            </>
                                        )}
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-2">
                                        <Book size={48} strokeWidth={1} />
                                        <span className="text-xs font-medium">{t('viewBook.noImage')}</span>
                                    </div>
                                )}
                            </div>

                            {/* Cards de Status */}
                            <div className="space-y-3">
                                <StatusBadge 
                                    icon={Package} 
                                    label={t('adminPanel.stock')} 
                                    value={book.stock || 0}
                                    colorClass={hasStock ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/30' : 'bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/30'}
                                />
                                <StatusBadge 
                                    icon={MapPin} 
                                    label={t('viewBook.resourceCode')} 
                                    value={book.codigo || "N/A"}
                                    colorClass="bg-white text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-slate-300 dark:border-zinc-700"
                                />
                            </div>
                        </div>

                        {/* DIREITA: Detalhes (Resto da largura) */}
                        <div className="flex-1 flex flex-col">
                            
                            {/* Tabs Sticky */}
                            <div className="flex px-8 border-b border-gray-100 dark:border-zinc-800 sticky top-0 bg-white dark:bg-zinc-900 z-10 pt-4 gap-8">
                                <button
                                    onClick={() => setActiveTab('details')}
                                    className={`pb-3 text-sm font-bold uppercase tracking-wide border-b-2 transition-all ${
                                        activeTab === 'details' ? 'border-isla-primary text-isla-primary' : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                                    }`}
                                >
                                    {t('viewBook.detailsTab')}
                                </button>
                                <button
                                    onClick={() => setActiveTab('history')}
                                    className={`pb-3 text-sm font-bold uppercase tracking-wide border-b-2 transition-all flex items-center gap-2 ${
                                        activeTab === 'history' ? 'border-isla-primary text-isla-primary' : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                                    }`}
                                >
                                    <History size={16} />
                                    {t('viewBook.historyTab')}
                                </button>
                            </div>

                            <div className="p-8">
                                {activeTab === 'details' ? (
                                    <div className="space-y-10">
                                        
                                        {/* 1. Sinopse */}
                                        {book.resumo && (
                                            <div>
                                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                                                    <FileText size={16} className="text-isla-primary"/>
                                                    {t('bookDetail.description')}
                                                </h3>
                                                <p className="text-slate-600 dark:text-slate-300 text-sm leading-7 text-justify whitespace-pre-line">
                                                    {book.resumo}
                                                </p>
                                            </div>
                                        )}

                                        {/* 2. Grid de Dados */}
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6 border-b border-slate-100 dark:border-zinc-800 pb-2">
                                                {t('bookDetail.information')}
                                            </h3>
                                            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-8 gap-x-6">
                                                <DefinitionItem label="ISBN" value={book.isbn} copyValue={book.isbn} onCopy={copyToClipboard} icon={Layers} />
                                                <DefinitionItem label={t('viewBook.publisher')} value={book.editora} icon={Book} fullWidth={true} />
                                                <DefinitionItem label={t('viewBook.edition')} value={book.edicao} icon={Layers} />
                                                <DefinitionItem label={t('viewBook.year')} value={book.ano} icon={Calendar} />
                                                <DefinitionItem label={t('viewBook.pages')} value={book.paginas} icon={FileText} />
                                                <DefinitionItem label={t('viewBook.language')} value={getLanguageLabel(book.idioma)} icon={Globe} />
                                            </dl>
                                        </div>

                                        {/* 3. Exemplares */}
                                        {copies.length > 0 && (
                                            <div className="bg-slate-50 dark:bg-zinc-800/50 rounded-xl p-5 border border-slate-100 dark:border-zinc-800">
                                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                                                    {t('copies.manage') || 'Exemplares'}
                                                </h4>
                                                <div className="space-y-2">
                                                    {copies.map(copy => {
                                                        const cs = getConditionStyle(copy.estado);
                                                        return (
                                                            <div key={copy.id} className="flex items-center gap-3 text-sm">
                                                                <span className="font-mono text-slate-700 dark:text-slate-300 min-w-[90px]">{copy.codigo_exemplar}</span>
                                                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${cs?.bgColor} ${cs?.textColor} ${cs?.borderColor}`}>
                                                                    {cs?.icon} {getConditionLabel(copy.estado)}
                                                                </span>
                                                                <span className={`text-xs font-medium ${copy.ativo ? 'text-emerald-600' : 'text-amber-500'}`}>
                                                                    {copy.ativo ? t('copies.active') || 'Ativo' : 'Emprestado'}
                                                                </span>
                                                                {copy.notas_condicao && (
                                                                    <span className="text-xs text-slate-400 truncate max-w-[180px]" title={copy.notas_condicao}>
                                                                        {copy.notas_condicao}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        {/* 4. Categorias */}
                                        {categories.length > 0 && (
                                            <div className="flex flex-wrap gap-2 pt-2">
                                                {categories.map((cat, i) => (
                                                    <span key={i} className="px-3 py-1 bg-white border border-slate-200 text-slate-600 text-xs font-medium rounded-full dark:bg-zinc-800 dark:border-zinc-700 dark:text-slate-400">
                                                        #{cat}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    /* HISTORY TAB */
                                    <div className="space-y-6">
                                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                                            {t('viewBook.last5Movements')}
                                        </h3>
                                        
                                        {loadingHistory ? (
                                            <div className="flex justify-center py-10">
                                                <div className="animate-spin h-6 w-6 border-2 border-slate-200 border-t-isla-primary rounded-full"></div>
                                            </div>
                                        ) : circulationHistory.length > 0 ? (
                                            <div className="relative border-l-2 border-slate-100 dark:border-zinc-800 ml-3 space-y-8 py-2">
                                                {circulationHistory.map((item) => (
                                                    <div key={item.id} className="relative pl-8">
                                                        <div className={`absolute -left-[7px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-zinc-900 ring-1 ring-slate-100 dark:ring-zinc-800 ${
                                                            ['loaned', 'active'].includes(item.status) ? 'bg-isla-primary' : 'bg-emerald-500'
                                                        }`}></div>
                                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1">
                                                            <div>
                                                                <p className="text-sm font-bold text-slate-800 dark:text-white">{item.action}</p>
                                                                <p className="text-sm text-slate-500 dark:text-slate-400">{item.user}</p>
                                                            </div>
                                                            <span className="text-xs font-mono text-slate-400 bg-slate-50 dark:bg-zinc-800 px-2 py-1 rounded self-start sm:self-auto">
                                                                {item.date}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-12 bg-slate-50 dark:bg-zinc-800/50 rounded-lg border border-dashed border-slate-200 dark:border-zinc-700">
                                                <p className="text-slate-500 dark:text-slate-400 text-sm">{t('viewBook.noHistory')}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* FOOTER ACTIONS */}
                <div className="bg-white dark:bg-zinc-900 border-t border-gray-100 dark:border-zinc-800 p-4 px-8 flex flex-col sm:flex-row justify-between items-center shrink-0 gap-4">
                    {/* Botão de Apagar (Esquerda) */}
                    <button
                        onClick={() => setShowDeleteConfirmation(true)}
                        className="flex items-center gap-2 text-slate-400 hover:text-red-600 px-3 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors text-sm font-medium w-full sm:w-auto justify-center"
                        disabled={!onRemoveBook}
                        title={t('viewBook.removeResource')}
                    >
                        <Trash2 size={18} />
                        <span className="sm:hidden md:inline">{t('adminPanel.deleteResource')}</span>
                    </button>

                    {/* Ações Principais (Direita) */}
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                        <button
                            onClick={handleEditBook}
                            className="px-4 py-2 text-slate-700 dark:text-slate-200 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-600 rounded-lg text-sm font-semibold hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors shadow-sm flex items-center justify-center gap-2"
                            disabled={!onOpenEditBookModal}
                        >
                            <Edit3 size={16} />
                            {t('common.edit')}
                        </button>
                        
                        {hasStock && (
                            <button
                                onClick={handleCreateLoan}
                                className="flex items-center justify-center gap-2 px-6 py-2 text-white rounded-lg text-sm font-bold shadow-md hover:brightness-110 transition-all active:scale-95"
                                style={{ backgroundColor: ISLA_PRIMARY_COLOR }}
                                disabled={!onOpenCreateLoanModal}
                            >
                                <ArrowLeftRight size={18} />
                                {t('adminPanel.createLoan')}
                            </button>
                        )}
                        
                        {hasActiveLoans && (
                             <button
                                onClick={handleReturn}
                                className="flex items-center justify-center gap-2 px-6 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold shadow-md hover:bg-emerald-700 transition-all active:scale-95"
                                disabled={!onOpenReturnModal}
                            >
                                <Check size={18} />
                                {t('viewBook.return')}
                            </button>
                        )}
                    </div>
                </div>

            </div>

            {/* CONFIRMATION MODAL */}
            <ConfirmationModal
                isOpen={showDeleteConfirmation}
                title={t('viewBook.removeResourceTitle')}
                message={`${t('viewBook.removeResourceMessage')} "${book.titulo}"?`}
                confirmText={t('common.delete')}
                cancelText={t('common.cancel')}
                isDangerous={true}
                isLoading={isDeleting}
                onConfirm={handleDelete}
                onCancel={() => setShowDeleteConfirmation(false)}
            />
        </div>
    );
};