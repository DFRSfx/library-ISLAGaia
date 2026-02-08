import React from 'react';
import { LucideIcon } from 'lucide-react';

interface AdminPageHeaderProps {
    /**
     * Icon to display next to the title
     */
    icon?: LucideIcon;
    /**
     * Main page title
     */
    title: string;
    /**
     * Optional subtitle/description
     */
    subtitle?: string;
    /**
     * Optional action buttons to display on the right
     */
    actions?: React.ReactNode;
    /**
     * Optional breadcrumb or back navigation
     */
    breadcrumb?: React.ReactNode;
    /**
     * Additional CSS classes
     */
    className?: string;
}

/**
 * AdminPageHeader - Consistent page header for admin pages
 *
 * Provides a standardized header with icon, title, subtitle, and action buttons.
 * Designed to be used at the top of each admin page for visual consistency.
 *
 * @example
 * <AdminPageHeader
 *   icon={Users}
 *   title="Utilizadores"
 *   subtitle="Gestão de contas de utilizadores"
 *   actions={<Button onClick={handleAdd}>+ Criar Utilizador</Button>}
 * />
 */
export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
    icon: Icon,
    title,
    subtitle,
    actions,
    breadcrumb,
    className = ''
}) => {
    return (
        <div className={`border-b border-gray-200 dark:border-dark-border pb-6 ${className}`}>
            {breadcrumb && (
                <div className="mb-3">
                    {breadcrumb}
                </div>
            )}
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                    {Icon && (
                        <div className="p-2 bg-isla-primary/10 rounded-lg flex-shrink-0">
                            <Icon className="w-6 h-6 text-isla-primary" />
                        </div>
                    )}
                    <div className="flex-1 min-w-0">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text truncate">
                            {title}
                        </h1>
                        {subtitle && (
                            <p className="text-gray-600 dark:text-dark-text-secondary mt-1">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>
                {actions && (
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminPageHeader;
