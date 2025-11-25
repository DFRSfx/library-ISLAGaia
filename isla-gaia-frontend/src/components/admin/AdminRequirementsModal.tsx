import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { AdminRequirementsView } from './AdminRequirementsView';

interface AdminRequirementsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

/**
 * Modal wrapper component for managing course book requirements.
 * Provides a fullscreen modal that displays the AdminRequirementsView component.
 * Allows administrators to view and manage book requirements submitted by professors.
 * 
 * Features:
 * - Fullscreen modal with backdrop blur effect
 * - Click outside to close functionality
 * - Scrollable content area
 * - Responsive design with dark mode support
 * 
 * @param {AdminRequirementsModalProps} props - Component props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback to close the modal
 * 
 * @returns {JSX.Element | null} Modal component or null if not open
 */
export const AdminRequirementsModal: React.FC<AdminRequirementsModalProps> = ({ isOpen, onClose }) => {
    const { t } = useLanguage();

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md" onClick={onClose}>
            <div
                className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border bg-white dark:bg-dark-bg-secondary sticky top-0 z-10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                        {t('admin.manageRequirements') || 'Gerir Requisitos de Livros'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors"
                        aria-label={t('common.close') || 'Fechar'}
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    <AdminRequirementsView />
                </div>
            </div>
        </div>
    );
};
