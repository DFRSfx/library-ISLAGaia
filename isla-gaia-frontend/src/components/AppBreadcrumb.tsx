import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface BreadcrumbItem {
    label: string;
    href?: string;
    onClick?: () => void;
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
                            item.onClick ? (
                                <button
                                    onClick={item.onClick}
                                    className="text-isla-primary dark:text-isla-primary hover:text-isla-accent transition-colors"
                                >
                                    {item.label}
                                </button>
                            ) : (
                                <a
                                    href={item.href || '#'}
                                    className="text-isla-primary dark:text-isla-primary hover:text-isla-accent transition-colors"
                                >
                                    {item.label}
                                </a>
                            )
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
export const AppBreadcrumb: React.FC<{
    currentView: string;
    area?: string;
    bookTitle?: string;
    onNavigate?: (view: string) => void;
}> = ({
    currentView,
    area,
    bookTitle,
    onNavigate
}) => {
    const { t } = useLanguage();

    const getBreadcrumbItems = (): BreadcrumbItem[] => {
        const items: BreadcrumbItem[] = [
            {
                label: t('common.home'),
                ...(onNavigate ? { onClick: () => onNavigate('catalog') } : { href: '#' })
            }
        ];

        switch (currentView) {
            case 'catalog':
                items.push({ label: t('results.generalCatalog'), current: true });
                break;
            case 'book-detail':
                items.push({
                    label: t('results.generalCatalog'),
                    ...(onNavigate ? { onClick: () => onNavigate('catalog') } : { href: '#' })
                });
                if (bookTitle) {
                    items.push({ label: bookTitle, current: true });
                }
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