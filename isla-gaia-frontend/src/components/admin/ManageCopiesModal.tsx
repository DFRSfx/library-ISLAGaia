import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ConfirmationModal } from '../ConfirmationModal';

interface Copy {
    id: number;
    book_id: number;
    codigo_exemplar: string;
    estado: string;
    notas_condicao: string | null;
    ativo: boolean;
    has_active_loan: number;
}

interface ManageCopiesModalProps {
    bookId: number;
    bookCodigo: string;
    isOpen: boolean;
    onClose: () => void;
    announce: (message: string) => void;
}

const CONDITION_OPTIONS = ['novo', 'bom', 'aceitavel', 'danificado', 'perdido'];

export const ManageCopiesModal: React.FC<ManageCopiesModalProps> = ({
    bookId,
    bookCodigo,
    isOpen,
    onClose,
    announce
}) => {
    const { t } = useLanguage();
    const [copies, setCopies] = useState<Copy[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
    const [savingId, setSavingId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [editState, setEditState] = useState<Record<number, Partial<Copy>>>({});
    const [copyToDelete, setCopyToDelete] = useState<Copy | null>(null);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const fetchCopies = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/admin/books/${bookId}/copies`, {
                credentials: 'include'
            });
            if (!res.ok) throw new Error('Erro ao carregar exemplares');
            const data = await res.json();
            setCopies(data);
        } catch (error) {
            announce('Erro ao carregar exemplares');
        } finally {
            setIsLoading(false);
        }
    }, [bookId, API_BASE_URL]);

    useEffect(() => {
        if (isOpen) fetchCopies();
    }, [isOpen, fetchCopies]);

    const handleFieldChange = (copyId: number, field: keyof Copy, value: unknown) => {
        setEditState(prev => ({
            ...prev,
            [copyId]: { ...prev[copyId], [field]: value }
        }));
    };

    const getFieldValue = <K extends keyof Copy>(copy: Copy, field: K): Copy[K] => {
        const edits = editState[copy.id];
        if (edits && field in edits) return edits[field] as Copy[K];
        return copy[field];
    };

    const handleSave = async (copy: Copy) => {
        const edits = editState[copy.id];
        if (!edits || Object.keys(edits).length === 0) return;

        setSavingId(copy.id);
        try {
            const res = await fetch(`${API_BASE_URL}/admin/copies/${copy.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(edits)
            });
            if (!res.ok) throw new Error('Erro ao atualizar exemplar');
            setEditState(prev => {
                const next = { ...prev };
                delete next[copy.id];
                return next;
            });
            await fetchCopies();
            announce(t('copies.saved') || 'Exemplar guardado');
        } catch {
            announce('Erro ao guardar exemplar');
        } finally {
            setSavingId(null);
        }
    };

    const handleDelete = (copy: Copy) => {
        setCopyToDelete(copy);
    };

    const confirmDelete = async () => {
        if (!copyToDelete) return;
        setDeletingId(copyToDelete.id);
        try {
            const res = await fetch(`${API_BASE_URL}/admin/copies/${copyToDelete.id}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || 'Erro ao eliminar exemplar');
            }
            setCopyToDelete(null);
            await fetchCopies();
            announce(t('copies.deleted') || 'Exemplar eliminado');
        } catch (error: any) {
            announce(error.message || 'Erro ao eliminar exemplar');
        } finally {
            setDeletingId(null);
        }
    };

    const handleAddCopy = async () => {
        setIsAdding(true);
        try {
            const res = await fetch(`${API_BASE_URL}/admin/books/${bookId}/copies`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ estado: 'bom' })
            });
            if (!res.ok) throw new Error('Erro ao adicionar exemplar');
            await fetchCopies();
            announce(t('copies.added') || 'Exemplar adicionado');
        } catch {
            announce('Erro ao adicionar exemplar');
        } finally {
            setIsAdding(false);
        }
    };

    if (!isOpen) return null;

    return (
        <>
        {copyToDelete && createPortal(
            <ConfirmationModal
                isOpen={true}
                title={t('copies.deleteTitle') || 'Eliminar Exemplar'}
                message={`${t('copies.deleteConfirm') || 'Eliminar exemplar'} ${copyToDelete.codigo_exemplar}?`}
                confirmText={t('common.delete') || 'Eliminar'}
                isDangerous
                isLoading={deletingId !== null}
                onConfirm={confirmDelete}
                onCancel={() => setCopyToDelete(null)}
            />,
            document.body
        )}
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-6 py-5 border-b border-gray-100 dark:border-dark-border flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-dark-text">
                            {t('copies.manage') || 'Gerir Exemplares'}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-dark-text-muted mt-0.5">
                            {t('copies.bookCode') || 'Código'}: {bookCodigo}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl transition-colors"
                        aria-label="Fechar"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-12 text-gray-400">
                            <span className="text-sm">A carregar...</span>
                        </div>
                    ) : copies.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                            <p className="text-sm">Nenhum exemplar registado.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {copies.map(copy => {
                                const hasEdits = !!(editState[copy.id] && Object.keys(editState[copy.id]).length > 0);
                                const canDelete = copy.has_active_loan === 0;
                                return (
                                    <div
                                        key={copy.id}
                                        className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-4 border border-gray-200 dark:border-dark-border"
                                    >
                                        <div className="flex flex-wrap items-start gap-3">
                                            {/* Code (read-only) */}
                                            <div className="min-w-[100px]">
                                                <label className="block text-xs font-semibold text-gray-500 dark:text-dark-text-muted mb-1">
                                                    {t('copies.code') || 'Código'}
                                                </label>
                                                <span className="text-sm font-mono font-semibold text-gray-900 dark:text-dark-text">
                                                    {copy.codigo_exemplar}
                                                </span>
                                            </div>

                                            {/* Condition */}
                                            <div className="min-w-[120px]">
                                                <label className="block text-xs font-semibold text-gray-500 dark:text-dark-text-muted mb-1">
                                                    {t('copies.condition') || 'Condição'}
                                                </label>
                                                <select
                                                    value={getFieldValue(copy, 'estado')}
                                                    onChange={e => handleFieldChange(copy.id, 'estado', e.target.value)}
                                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                                >
                                                    {CONDITION_OPTIONS.map(opt => (
                                                        <option key={opt} value={opt}>
                                                            {t(`bookCondition.${opt}`) || opt}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {/* Active toggle */}
                                            <div className="flex flex-col items-center gap-1">
                                                <label className="text-xs font-semibold text-gray-500 dark:text-dark-text-muted">
                                                    {t('copies.active') || 'Ativo'}
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => handleFieldChange(copy.id, 'ativo', !getFieldValue(copy, 'ativo'))}
                                                    className={`relative w-10 h-6 rounded-full transition-colors ${getFieldValue(copy, 'ativo') ? 'bg-isla-primary' : 'bg-gray-300 dark:bg-dark-border'}`}
                                                >
                                                    <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${getFieldValue(copy, 'ativo') ? 'translate-x-4' : ''}`} />
                                                </button>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex items-end gap-2 ml-auto">
                                                {hasEdits && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSave(copy)}
                                                        disabled={savingId === copy.id}
                                                        className="px-3 py-1.5 bg-isla-primary text-white text-xs font-semibold rounded-lg hover:bg-isla-primary-dark disabled:opacity-50 transition-colors"
                                                    >
                                                        {savingId === copy.id ? '...' : 'Guardar'}
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(copy)}
                                                    disabled={!canDelete || deletingId === copy.id}
                                                    title={!canDelete ? 'Tem empréstimo ativo' : 'Eliminar'}
                                                    className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Notes */}
                                        <div className="mt-3">
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-dark-text-muted mb-1">
                                                {t('copies.notes') || 'Notas'}
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={getFieldValue(copy, 'notas_condicao') ?? ''}
                                                onChange={e => handleFieldChange(copy.id, 'notas_condicao', e.target.value || null)}
                                                className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary resize-none"
                                                placeholder="Observações opcionais..."
                                            />
                                        </div>

                                        {copy.has_active_loan > 0 && (
                                            <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 font-medium">
                                                Empréstimo ativo — não pode ser eliminado
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 dark:border-dark-border flex items-center justify-between">
                    <button
                        type="button"
                        onClick={handleAddCopy}
                        disabled={isAdding}
                        className="flex items-center gap-2 px-4 py-2 bg-isla-primary text-white rounded-xl text-sm font-semibold hover:bg-isla-primary-dark disabled:opacity-50 transition-colors"
                    >
                        <Plus size={16} />
                        {isAdding ? 'A adicionar...' : (t('copies.addCopy') || 'Adicionar Exemplar')}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-dark-text-muted hover:text-gray-900 dark:hover:text-dark-text transition-colors"
                    >
                        Fechar
                    </button>
                </div>
            </div>
        </div>
        </>
    );
};
