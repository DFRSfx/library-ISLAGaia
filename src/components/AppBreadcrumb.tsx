import React from 'react';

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
                                className="text-gray-600 dark:text-dark-text-secondary"
                                aria-current="page"
                            >
                                {item.label}
                            </span>
                        ) : (
                            <a
                                href={item.href || '#'}
                                className="text-isla-primary hover:text-isla-accent transition-colors"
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
    const getBreadcrumbItems = (): BreadcrumbItem[] => {
        const items: BreadcrumbItem[] = [
            { label: 'Início', href: '#' }
        ];

        switch (currentView) {
            case 'catalog':
                items.push({ label: 'Catálogo Geral', current: true });
                break;
            case 'management':
                items.push({ label: 'Gestão e Economia', current: true });
                break;
            case 'technology':
                items.push({ label: 'Tecnologia e Multimédia', current: true });
                break;
            case 'tourism':
                items.push({ label: 'Turismo e Hotelaria', current: true });
                break;
            case 'communication':
                items.push({ label: 'Comunicação', current: true });
                break;
            case 'databases':
                items.push({ label: 'Bases de Dados', current: true });
                break;
            case 'profile':
                items.push({ label: 'Meus Empréstimos', current: true });
                break;
            case 'help':
                items.push({ label: 'Tutorial e Suporte', current: true });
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