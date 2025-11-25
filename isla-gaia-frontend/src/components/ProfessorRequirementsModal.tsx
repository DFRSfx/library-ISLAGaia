import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { ProfessorRequirements } from './ProfessorRequirements';

interface ProfessorRequirementsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

/**
 * Modal wrapper for professor course requirements management
 *
 * Displays a full-screen modal containing the ProfessorRequirements component,
 * allowing professors to manage their course book requirements.
 *
 * @param {boolean} isOpen - Controls modal visibility
 * @param {Function} onClose - Callback function to close the modal
 *
 * @returns {JSX.Element|null} Full-screen modal with professor requirements or null if closed
 *
 * @remarks
 * - Renders ProfessorRequirements component inside modal
 * - Prevents click propagation to avoid accidental closes
 * - Backdrop click closes the modal
 * - Accessible with ARIA attributes
 * - Scroll able content area for long lists
 */
export const ProfessorRequirementsModal: React.FC<ProfessorRequirementsModalProps> = ({ isOpen, onClose }) => {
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
                        {t('professor.courseRequirements') || 'Livros Necessários para Disciplinas'}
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
                    <ProfessorRequirements />
                </div>
            </div>
        </div>
    );
};
