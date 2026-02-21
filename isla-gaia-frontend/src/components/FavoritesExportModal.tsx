import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, FileDown, Check } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface FavoriteBook {
    book_id: number;
    titulo: string;
    autores: string;
    ano: number;
    tipo: string;
}

interface FavoritesExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    favoriteBooks: FavoriteBook[];
    announce: (msg: string) => void;
}

const CITATION_FORMATS = [
    { id: 'apa',     label: 'APA 7ª',   ext: '.txt' },
    { id: 'abnt',    label: 'ABNT',     ext: '.txt' },
    { id: 'mla',     label: 'MLA 9ª',   ext: '.txt' },
    { id: 'chicago', label: 'Chicago',  ext: '.txt' },
];

const MANAGER_FORMATS = [
    { id: 'ris',    label: 'RIS',    ext: '.ris', hint: 'Zotero, Mendeley' },
    { id: 'bibtex', label: 'BibTeX', ext: '.bib', hint: 'LaTeX / Overleaf' },
    { id: 'csv',    label: 'CSV',    ext: '.csv', hint: 'Excel' },
];

const ALL_FORMATS = [...CITATION_FORMATS, ...MANAGER_FORMATS];

export const FavoritesExportModal: React.FC<FavoritesExportModalProps> = ({
    isOpen,
    onClose,
    favoriteBooks,
    announce,
}) => {
    const { t } = useLanguage();
    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const [selectedIds, setSelectedIds] = useState<Set<number>>(
        () => new Set(favoriteBooks.map(f => f.book_id))
    );
    const [selectedFormat, setSelectedFormat] = useState('apa');
    const [isExporting, setIsExporting] = useState(false);

    if (!isOpen) return null;

    const allSelected = selectedIds.size === favoriteBooks.length;

    const toggleAll = () =>
        setSelectedIds(allSelected ? new Set() : new Set(favoriteBooks.map(f => f.book_id)));

    const toggleBook = (id: number) => {
        const next = new Set(selectedIds);
        next.has(id) ? next.delete(id) : next.add(id);
        setSelectedIds(next);
    };

    const handleExport = async () => {
        if (selectedIds.size === 0) return;
        setIsExporting(true);
        try {
            const res = await fetch(`${API_BASE_URL}/favorites/export`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ book_ids: [...selectedIds], format: selectedFormat }),
            });
            if (!res.ok) throw new Error('export failed');
            const blob = await res.blob();
            const ext = ALL_FORMATS.find(f => f.id === selectedFormat)?.ext || '.txt';
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `referencias_${new Date().toISOString().split('T')[0]}${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            announce(t('userProfile.exportSuccess'));
            onClose();
        } catch {
            announce(t('userProfile.exportError'));
        } finally {
            setIsExporting(false);
        }
    };

    const FormatButton = ({ id, label, ext, hint }: { id: string; label: string; ext: string; hint?: string }) => (
        <button
            onClick={() => setSelectedFormat(id)}
            className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors text-left ${
                selectedFormat === id
                    ? 'bg-isla-primary text-white border-isla-primary'
                    : 'border-gray-200 dark:border-dark-border text-gray-600 dark:text-dark-text-secondary hover:border-isla-primary hover:text-isla-primary dark:hover:text-isla-accent'
            }`}
        >
            <span>{label}</span>
            <span className={`ml-1 text-xs ${selectedFormat === id ? 'opacity-70' : 'opacity-50'}`}>{ext}</span>
            {hint && (
                <span className={`block text-xs mt-0.5 ${selectedFormat === id ? 'opacity-70' : 'text-gray-400 dark:text-dark-text-muted'}`}>
                    {hint}
                </span>
            )}
        </button>
    );

    const CheckBox = ({ checked, onClick }: { checked: boolean; onClick: () => void }) => (
        <div
            onClick={onClick}
            className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                checked ? 'bg-isla-primary border-isla-primary' : 'border-gray-300 dark:border-dark-border'
            }`}
        >
            {checked && <Check size={10} className="text-white" strokeWidth={3} />}
        </div>
    );

    return createPortal(
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-6 py-5 border-b border-gray-100 dark:border-dark-border flex items-center justify-between flex-shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-dark-text">
                            {t('userProfile.exportCitations')}
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-dark-text-muted mt-0.5">
                            {selectedIds.size} {t('userProfile.selected')}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-dark-text rounded-xl transition-colors"
                        aria-label={t('common.close')}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Format selection */}
                    <div>
                        <p className="text-sm font-semibold text-gray-700 dark:text-dark-text mb-3">
                            {t('citation.format')}
                        </p>
                        <div className="space-y-3">
                            <div>
                                <p className="text-xs font-medium text-gray-400 dark:text-dark-text-muted uppercase tracking-wide mb-2">
                                    {t('userProfile.citationStyles')}
                                </p>
                                <div className="grid grid-cols-4 gap-2">
                                    {CITATION_FORMATS.map(f => (
                                        <FormatButton key={f.id} {...f} />
                                    ))}
                                </div>
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-400 dark:text-dark-text-muted uppercase tracking-wide mb-2">
                                    {t('userProfile.referenceManagers')}
                                </p>
                                <div className="grid grid-cols-3 gap-2">
                                    {MANAGER_FORMATS.map(f => (
                                        <FormatButton key={f.id} {...f} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Book list */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-sm font-semibold text-gray-700 dark:text-dark-text">
                                {t('userProfile.recentFavorites')}
                            </p>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <CheckBox checked={allSelected} onClick={toggleAll} />
                                <span className="text-xs text-gray-500 dark:text-dark-text-muted">
                                    {t('userProfile.selectAll')}
                                </span>
                            </label>
                        </div>
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                            {favoriteBooks.map(book => {
                                const checked = selectedIds.has(book.book_id);
                                return (
                                    <label
                                        key={book.book_id}
                                        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border transition-colors ${
                                            checked
                                                ? 'bg-isla-primary/5 border-isla-primary/20 dark:bg-isla-primary/10 dark:border-isla-primary/30'
                                                : 'border-gray-100 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary'
                                        }`}
                                    >
                                        <CheckBox checked={checked} onClick={() => toggleBook(book.book_id)} />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text truncate">
                                                {book.titulo}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-dark-text-muted truncate">
                                                {book.autores || 'Autor desconhecido'}
                                                {book.ano ? ` · ${book.ano}` : ''}
                                            </p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 dark:border-dark-border flex items-center justify-between flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-dark-text-muted hover:text-gray-900 dark:hover:text-dark-text transition-colors"
                    >
                        {t('common.cancel') || 'Cancelar'}
                    </button>
                    <button
                        onClick={handleExport}
                        disabled={selectedIds.size === 0 || isExporting}
                        className="flex items-center gap-2 px-5 py-2 bg-isla-primary text-white rounded-xl text-sm font-semibold hover:bg-isla-primary-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        <FileDown size={16} />
                        {isExporting
                            ? '...'
                            : `${t('userProfile.exportCitations')} (${selectedIds.size})`}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};
