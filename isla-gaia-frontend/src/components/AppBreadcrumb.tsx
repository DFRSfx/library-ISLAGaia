import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

interface BreadcrumbItem {
    label: string;
    path?: string;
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
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;
                    const itemHref = item.path || item.href;
                    const shouldBeLink = !isLast && !item.current && itemHref;
                    
                    return (
                        <li key={index} className="breadcrumb-item">
                            {shouldBeLink ? (
                                <Link
                                    to={itemHref}
                                    className="text-isla-primary dark:text-isla-accent hover:underline transition-colors"
                                >
                                    {item.label}
                                </Link>
                            ) : (
                                <span
                                    aria-current={isLast || item.current ? "page" : undefined}
                                    className={isLast || item.current ? "" : "text-isla-primary dark:text-isla-accent hover:underline transition-colors"}
                                >
                                    {item.label}
                                </span>
                            )}
                            {index < items.length - 1 && (
                                <span className="breadcrumb-separator mx-2 text-gray-400" aria-hidden="true">/</span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

// Usage example component to replace inline breadcrumbs
export const AppBreadcrumb: React.FC<{
    items?: BreadcrumbItem[];
    currentView?: string;
    area?: string;
    bookTitle?: string;
    onNavigate?: (view: string) => void;
}> = ({
    items: customItems,
    currentView,
    area,
    bookTitle,
    onNavigate
}) => {
    const { t } = useLanguage();

    // If custom items are provided, use them directly
    if (customItems) {
        return <Breadcrumb items={customItems} className="mb-6" />;
    }

    const getBreadcrumbItems = (): BreadcrumbItem[] => {
        const items: BreadcrumbItem[] = [
            {
                label: t('common.home'),
                href: '/'
            }
        ];

        switch (currentView) {
            case 'catalog':
                items.push({ label: t('results.generalCatalog'), current: true });
                break;
            case 'book-detail':
                items.push({
                    label: t('results.generalCatalog'),
                    href: '/'
                });
                if (bookTitle) {
                    items.push({ label: bookTitle, current: true });
                }
                break;
            case 'area':
                if (area) {
                    items.push({ label: area, current: true });
                }
                break;
            case 'databases':
                items.push({ label: t('nav.databases'), current: true });
                break;
            case 'profile':
                items.push({ label: t('userProfile.title'), current: true });
                break;
            case 'admin':
                items.push({ label: t('adminPanel.title'), current: true });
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