import React from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ConfirmationModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDangerous?: boolean;
    isLoading?: boolean;
    onConfirm: () => void | Promise<void>;
    onCancel: () => void;
}

/**
 * Generic confirmation modal component for delete and other destructive actions.
 *
 * @param {ConfirmationModalProps} props - Component props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {string} props.title - Modal title
 * @param {string} props.message - Confirmation message
 * @param {string} [props.confirmText] - Text for confirm button (default: "Confirmar")
 * @param {string} [props.cancelText] - Text for cancel button (default: "Cancelar")
 * @param {boolean} [props.isDangerous] - If true, button is red (default: false)
 * @param {boolean} [props.isLoading] - Shows loading state during async operation
 * @param {Function} props.onConfirm - Callback when user confirms
 * @param {Function} props.onCancel - Callback when user cancels
 */
export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    title,
    message,
    confirmText,
    cancelText,
    isDangerous = false,
    isLoading = false,
    onConfirm,
    onCancel
}) => {
    const { t } = useLanguage();

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-4">
            <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-sm border border-gray-200 dark:border-zinc-800 overflow-hidden">
                {/* Header */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 dark:border-zinc-800">
                    <div className="flex items-center gap-3">
                        {isDangerous && <AlertTriangle size={20} className="text-red-600" />}
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            {title}
                        </h2>
                    </div>
                    <button
                        onClick={onCancel}
                        disabled={isLoading}
                        className="p-1 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-200 disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="px-6 py-4">
                    <p className="text-slate-600 dark:text-slate-300">
                        {message}
                    </p>
                </div>

                {/* Footer */}
                <div className="flex gap-3 px-6 py-4 border-t border-gray-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950">
                    <button
                        onClick={onCancel}
                        disabled={isLoading}
                        className="flex-1 px-4 py-2 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-600 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-zinc-700 disabled:opacity-50 transition-colors"
                    >
                        {cancelText || t('common.cancel') || 'Cancelar'}
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 transition-colors ${
                            isDangerous
                                ? 'bg-red-600 hover:bg-red-700'
                                : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                    >
                        {isLoading ? t('common.loading') || 'Carregando...' : (confirmText || t('common.confirm') || 'Confirmar')}
                    </button>
                </div>
            </div>
        </div>
    );
};
