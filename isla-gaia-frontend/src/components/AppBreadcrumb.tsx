import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface BreadcrumbItem {
    label: string;
    href?: string;
    current?: boolean;
}

interface BreadcrumbProps {
    items: BreadcrumbItem[];
    className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = '' }) => {
    return (
        <nav aria-label="Breadcrumb" className={`breadcrumb ${className}`}>
            <ol className="flex items-center text-sm">
                {items.map((item, index) => (
                    <li key={index} className="breadcrumb-item">
                        {item.current ? (
                            <span
                                className="text-white"
                                aria-current="page"
                            >
                                {item.label}
                            </span>
                        ) : (
                            <a
                                href={item.href || '#'}
                                className="text-isla-secondary dark:text-isla-primary hover:text-isla-accent transition-colors"
                            >
                                {item.label}
                            </a>
                        )}
                        {index < items.length - 1 && (
                            <span className="breadcrumb-separator text-gray-400 mx-2" aria-hidden="true">/</span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
};

// Usage example component to replace inline breadcrumbs
export const AppBreadcrumb: React.FC<{ currentView: string; area?: string }> = ({
    currentView,
    area
}) => {
    const { t } = useLanguage();

    const getBreadcrumbItems = (): BreadcrumbItem[] => {
        const items: BreadcrumbItem[] = [
            { label: t('common.home'), href: '#' }
        ];

        switch (currentView) {
            case 'catalog':
                items.push({ label: t('results.generalCatalog'), current: true });
                break;
            case 'management':
                items.push({ label: t('nav.management'), current: true });
                break;
            case 'technology':
                items.push({ label: t('nav.technology'), current: true });
                break;
            case 'tourism':
                items.push({ label: t('nav.tourism'), current: true });
                break;
            case 'communication':
                items.push({ label: t('nav.communication'), current: true });
                break;
            case 'databases':
                items.push({ label: t('nav.databases'), current: true });
                break;
            case 'profile':
                items.push({ label: t('userProfile.title'), current: true });
                break;
            case 'help':
                items.push({ label: t('help.title'), current: true });
                break;
            default:
                if (area) {
                    items.push({ label: area, current: true });
                }
                break;
        }

        return items;
    };

    return <Breadcrumb items={getBreadcrumbItems()} className="mb-6" />;
};