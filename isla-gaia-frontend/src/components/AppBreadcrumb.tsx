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
    variant?: 'default' | 'light'; // default = colored links, light = white text
}

/**
 * Breadcrumb component that displays a navigation trail showing the user's current location.
 * Renders clickable links for previous items and static text for the current page.
 * 
 * @param {BreadcrumbItem[]} items - Array of breadcrumb items to display
 * @param {string} [className=''] - Additional CSS classes to apply to the breadcrumb container
 * @returns {JSX.Element} A nav element containing the breadcrumb trail with proper ARIA attributes
 * 
 * @example
 * <Breadcrumb items={[
 *   { label: 'Home', path: '/' },
 *   { label: 'Books', current: true }
 * ]} />
 */
export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = '', variant = 'default' }) => {
    const linkClasses = variant === 'light'
        ? 'text-white/90 hover:text-white transition-colors'
        : 'text-isla-primary dark:text-isla-accent hover:underline transition-colors';

    const separatorClasses = variant === 'light'
        ? 'text-white/50'
        : 'text-gray-400';

    const currentClasses = variant === 'light'
        ? 'text-white font-medium'
        : '';

    const breadcrumbClassName = variant === 'light' ? 'breadcrumb breadcrumb-light' : 'breadcrumb';

    return (
        <nav aria-label="Breadcrumb" className={`${breadcrumbClassName} ${className}`}>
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
                                    className={linkClasses}
                                >
                                    {item.label}
                                </Link>
                            ) : (
                                <span
                                    aria-current={isLast || item.current ? "page" : undefined}
                                    className={isLast || item.current ? currentClasses : linkClasses}
                                >
                                    {item.label}
                                </span>
                            )}
                            {index < items.length - 1 && (
                                <span className={`breadcrumb-separator mx-2 ${separatorClasses}`} aria-hidden="true">/</span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

/**
 * Application-specific breadcrumb component that automatically generates breadcrumb items
 * based on the current view context. Supports both custom items and auto-generated items.
 * 
 * @param {BreadcrumbItem[]} [items] - Custom breadcrumb items to display (overrides auto-generation)
 * @param {string} [currentView] - Current view identifier (catalog, book-detail, area, databases, profile, admin, help)
 * @param {string} [area] - Area/category name for area views
 * @param {string} [bookTitle] - Book title for book detail views
 * @returns {JSX.Element} Rendered breadcrumb component with appropriate navigation trail
 * 
 * @remarks
 * - When custom items are provided, they are rendered directly
 * - Otherwise, generates breadcrumb items based on currentView
 * - Always includes home as the first item in auto-generated breadcrumbs
 * - Uses translation context for internationalized labels
 * 
 * @example
 * // Auto-generated breadcrumb
 * <AppBreadcrumb currentView="book-detail" bookTitle="React Guide" />
 * 
 * @example
 * // Custom breadcrumb
 * <AppBreadcrumb items={[{ label: 'Home', path: '/' }, { label: 'Custom', current: true }]} />
 */
export const AppBreadcrumb: React.FC<{
    items?: BreadcrumbItem[];
    currentView?: string;
    area?: string;
    bookTitle?: string;
    variant?: 'default' | 'light';
}> = ({
    items: customItems,
    currentView,
    area,
    bookTitle,
    variant = 'default'
}) => {
    const { t } = useLanguage();

    // If custom items are provided, use them directly
    if (customItems) {
        return <Breadcrumb items={customItems} className="mb-6" variant={variant} />;
    }

    /**
     * Generates breadcrumb items based on the current view context.
     * 
     * @returns {BreadcrumbItem[]} Array of breadcrumb items for the current view
     * 
     * @remarks
     * - Handles various view types: catalog, book-detail, area, databases, profile, admin, help
     * - Dynamically includes contextual information (area name, book title) when available
     */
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
            case 'novidades':
                items.push({ label: t('nav.novidades'), current: true });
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

    return <Breadcrumb items={getBreadcrumbItems()} className="mb-6" variant={variant} />;
};