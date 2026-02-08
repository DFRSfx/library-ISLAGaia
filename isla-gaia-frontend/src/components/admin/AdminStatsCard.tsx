import React from 'react';
import { LucideIcon } from 'lucide-react';

interface AdminStatsCardProps {
    /**
     * Icon component from lucide-react
     */
    icon: LucideIcon;
    /**
     * Label/title for the stat
     */
    label: string;
    /**
     * The main value to display
     */
    value: string | number;
    /**
     * Optional subtitle or additional info
     */
    subtitle?: string;
    /**
     * Optional trend indicator (e.g., "+12%")
     */
    trend?: string;
    /**
     * Trend direction for styling
     */
    trendDirection?: 'up' | 'down' | 'neutral';
    /**
     * Color variant for the icon
     */
    iconColor?: string;
    /**
     * Additional CSS classes
     */
    className?: string;
    /**
     * Optional click handler
     */
    onClick?: () => void;
}

/**
 * AdminStatsCard - Reusable statistics card for dashboard
 * 
 * Displays a metric with an icon, label, value, and optional trend indicator.
 * Follows the Shopify-inspired admin design system.
 * 
 * @example
 * <AdminStatsCard
 *   icon={Users}
 *   label="Total Users"
 *   value={1234}
 *   trend="+12%"
 *   trendDirection="up"
 * />
 */
export const AdminStatsCard: React.FC<AdminStatsCardProps> = ({
    icon: Icon,
    label,
    value,
    subtitle,
    trend,
    trendDirection = 'neutral',
    iconColor = 'text-isla-primary',
    className = '',
    onClick
}) => {
    const trendColors = {
        up: 'text-green-600 dark:text-green-400',
        down: 'text-red-600 dark:text-red-400',
        neutral: 'text-gray-600 dark:text-dark-text-secondary'
    };

    const baseClasses = `bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-4 md:p-6 ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''
        } ${className}`;

    return (
        <div className={baseClasses} onClick={onClick}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center">
                <Icon className={`h-6 w-6 md:h-8 md:w-8 ${iconColor} mb-2 sm:mb-0 flex-shrink-0`} />
                <div className="sm:ml-4 flex-1 min-w-0">
                    <p className="text-xs md:text-sm font-medium text-gray-600 dark:text-dark-text-secondary">
                        {label}
                    </p>
                    <div className="flex items-baseline gap-2 flex-wrap">
                        <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-dark-text">
                            {value}
                        </p>
                        {trend && (
                            <span className={`text-xs md:text-sm font-medium ${trendColors[trendDirection]}`}>
                                {trend}
                            </span>
                        )}
                    </div>
                    {subtitle && (
                        <p className="text-xs text-gray-500 dark:text-dark-text-muted mt-1">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminStatsCard;
