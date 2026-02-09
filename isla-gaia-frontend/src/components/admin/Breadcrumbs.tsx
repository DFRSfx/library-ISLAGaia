import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
    label: string;
    path?: string;
}

interface BreadcrumbsProps {
    items: BreadcrumbItem[];
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
    return (
        <nav className="flex items-center text-sm text-gray-600 dark:text-dark-text-muted mb-4" aria-label="Breadcrumb">
            <Link
                to="/admin"
                className="flex items-center hover:text-isla-primary dark:hover:text-isla-accent transition-colors"
                aria-label="Voltar ao Dashboard"
            >
                <Home size={14} className="mr-1" />
                <span className="hidden sm:inline">Dashboard</span>
            </Link>

            {items.map((item, index) => {
                const isLast = index === items.length - 1;

                return (
                    <React.Fragment key={index}>
                        <ChevronRight size={14} className="mx-2 text-gray-400 dark:text-dark-text-muted flex-shrink-0" />

                        {isLast || !item.path ? (
                            <span className="font-medium text-isla-primary dark:text-isla-accent truncate">
                                {item.label}
                            </span>
                        ) : (
                            <Link
                                to={item.path}
                                className="hover:text-isla-primary dark:hover:text-isla-accent transition-colors truncate"
                            >
                                {item.label}
                            </Link>
                        )}
                    </React.Fragment>
                );
            })}
        </nav>
    );
};
