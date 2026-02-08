import { useOutletContext } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { AdminRequirementsView } from '../../components/admin/AdminRequirementsView';
import { BookOpen } from 'lucide-react';

interface AdminOutletContext {
    user: any;
    announce: (message: string) => void;
}

/**
 * Admin page for managing course book requirements submitted by professors
 * 
 * Features:
 * - Review and approve/reject book requirements for courses
 * - Filter by status (pending, approved, rejected)
 * - View professor and course information
 * - Check stock availability for requested books
 * - Manage all academic book requirements in one place
 * 
 * @returns {JSX.Element} Requirements management page
 */
export default function RequirementsPage() {
    const { announce } = useOutletContext<AdminOutletContext>();
    const { t } = useLanguage();

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-isla-primary/10 rounded-lg">
                        <BookOpen className="w-6 h-6 text-isla-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.requirements') || 'Requisições de Livros'}
                    </h1>
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-dark-text-muted">
                    {t('adminPanel.requirementsDescription') || 'Gerir requisições de livros submetidas por professores'}
                </p>
            </div>

            {/* Requirements View Component */}
            <AdminRequirementsView />
        </div>
    );
}
