import React from 'react';
import { AlertCircle, AlertTriangle, Clock, CheckCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { calculateDaysRemaining, getDueDateColor, formatDaysRemaining } from '../utils/dateUtils';

interface DueDateBadgeProps {
    dueDate: string | Date;
    size?: 'sm' | 'md' | 'lg';
}

export const DueDateBadge: React.FC<DueDateBadgeProps> = ({ dueDate, size = 'md' }) => {
    const { t } = useLanguage();
    const daysRemaining = calculateDaysRemaining(dueDate);
    const colorClasses = getDueDateColor(daysRemaining);
    const text = formatDaysRemaining(daysRemaining, t);

    const Icon =
        daysRemaining < 0
            ? AlertCircle
            : daysRemaining <= 2
              ? AlertTriangle
              : daysRemaining <= 5
                ? Clock
                : CheckCircle;

    const sizeClasses = {
        sm: 'text-xs px-2 py-0.5',
        md: 'text-sm px-2.5 py-1',
        lg: 'text-base px-3 py-1.5'
    };

    const iconSizes = {
        sm: 12,
        md: 14,
        lg: 16
    };

    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${colorClasses} ${sizeClasses[size]}`}>
            <Icon size={iconSizes[size]} />
            <span>{text}</span>
        </span>
    );
};
