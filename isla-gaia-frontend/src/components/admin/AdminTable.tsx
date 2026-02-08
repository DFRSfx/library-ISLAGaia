import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface Column<T> {
    /**
     * Column header label
     */
    header: string;
    /**
     * Accessor key for the data object
     */
    accessor: keyof T | string;
    /**
     * Custom render function for cell content
     */
    render?: (item: T, index: number) => React.ReactNode;
    /**
     * CSS classes for the header cell
     */
    headerClassName?: string;
    /**
     * CSS classes for data cells
     */
    cellClassName?: string;
    /**
     * Whether this column should be hidden on mobile
     */
    hideOnMobile?: boolean;
    /**
     * Whether this column should be hidden on tablet
     */
    hideOnTablet?: boolean;
}

interface AdminTableProps<T> {
    /**
     * Array of column definitions
     */
    columns: Column<T>[];
    /**
     * Array of data items to display
     */
    data: T[];
    /**
     * Optional title for the table
     */
    title?: string;
    /**
     * Optional subtitle/description
     */
    subtitle?: string;
    /**
     * Loading state
     */
    isLoading?: boolean;
    /**
     * Empty state message
     */
    emptyMessage?: string;
    /**
     * Enable pagination
     */
    pagination?: {
        currentPage: number;
        totalPages: number;
        onPageChange: (page: number) => void;
        pageLabel?: string;
        ofLabel?: string;
        previousLabel?: string;
        nextLabel?: string;
    };
    /**
     * Row click handler
     */
    onRowClick?: (item: T, index: number) => void;
    /**
     * Custom row className
     */
    rowClassName?: string | ((item: T, index: number) => string);
    /**
     * Additional CSS classes for the container
     */
    className?: string;
    /**
     * Unique key accessor for rows
     */
    keyAccessor?: keyof T | ((item: T) => string | number);
}

/**
 * AdminTable - Reusable table component for admin pages
 * 
 * Provides a consistent table design with built-in pagination, loading states,
 * and responsive behavior. Follows the Shopify-inspired admin design system.
 * 
 * @example
 * <AdminTable
 *   title="Users"
 *   columns={[
 *     { header: 'Name', accessor: 'name' },
 *     { header: 'Email', accessor: 'email', hideOnMobile: true },
 *     { header: 'Actions', accessor: 'id', render: (user) => <Button>Edit</Button> }
 *   ]}
 *   data={users}
 *   pagination={{
 *     currentPage: 1,
 *     totalPages: 10,
 *     onPageChange: setPage
 *   }}
 * />
 */
export function AdminTable<T>({
    columns,
    data,
    title,
    subtitle,
    isLoading = false,
    emptyMessage = 'No data found',
    pagination,
    onRowClick,
    rowClassName,
    className = '',
    keyAccessor
}: AdminTableProps<T>) {
    const getRowKey = (item: T, index: number): string | number => {
        if (keyAccessor) {
            if (typeof keyAccessor === 'function') {
                return keyAccessor(item);
            }
            return String(item[keyAccessor]);
        }
        return index;
    };

    const getRowClassName = (item: T, index: number): string => {
        const baseClass = 'hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors';
        const clickableClass = onRowClick ? 'cursor-pointer' : '';
        const customClass = typeof rowClassName === 'function'
            ? rowClassName(item, index)
            : rowClassName || '';
        return `${baseClass} ${clickableClass} ${customClass}`.trim();
    };

    const getCellValue = (item: T, accessor: keyof T | string): any => {
        if (typeof accessor === 'string' && accessor.includes('.')) {
            // Support nested accessors like 'user.name'
            return accessor.split('.').reduce((obj: any, key) => obj?.[key], item);
        }
        return item[accessor as keyof T];
    };

    return (
        <div className={`bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden ${className}`}>
            {/* Table Header */}
            {(title || subtitle) && (
                <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
                    {title && (
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                            {title}
                        </h3>
                    )}
                    {subtitle && (
                        <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
                            {subtitle}
                        </p>
                    )}
                </div>
            )}

            {/* Table Content */}
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-dark-border">
                    <thead className="bg-gray-50 dark:bg-dark-bg-tertiary">
                        <tr>
                            {columns.map((column, index) => {
                                const hideClasses = [
                                    column.hideOnMobile ? 'hidden sm:table-cell' : '',
                                    column.hideOnTablet ? 'hidden md:table-cell' : ''
                                ].filter(Boolean).join(' ');

                                return (
                                    <th
                                        key={index}
                                        className={`px-3 md:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-dark-text-muted uppercase tracking-wider ${hideClasses} ${column.headerClassName || ''}`}
                                    >
                                        {column.header}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-200 dark:divide-dark-border">
                        {isLoading ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
                                    className="px-6 py-12 text-center text-gray-500 dark:text-dark-text-muted"
                                >
                                    <div className="flex items-center justify-center gap-3">
                                        <div className="w-5 h-5 border-2 border-isla-primary border-t-transparent rounded-full animate-spin"></div>
                                        <span>Loading...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : data.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
                                    className="px-6 py-12 text-center text-gray-500 dark:text-dark-text-muted"
                                >
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            data.map((item, rowIndex) => (
                                <tr
                                    key={getRowKey(item, rowIndex)}
                                    className={getRowClassName(item, rowIndex)}
                                    onClick={onRowClick ? () => onRowClick(item, rowIndex) : undefined}
                                >
                                    {columns.map((column, colIndex) => {
                                        const hideClasses = [
                                            column.hideOnMobile ? 'hidden sm:table-cell' : '',
                                            column.hideOnTablet ? 'hidden md:table-cell' : ''
                                        ].filter(Boolean).join(' ');

                                        return (
                                            <td
                                                key={colIndex}
                                                className={`px-3 md:px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-dark-text ${hideClasses} ${column.cellClassName || ''}`}
                                            >
                                                {column.render
                                                    ? column.render(item, rowIndex)
                                                    : getCellValue(item, column.accessor)}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-border">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="text-sm text-gray-500 dark:text-dark-text-muted">
                            {pagination.pageLabel || 'Page'} {pagination.currentPage} {pagination.ofLabel || 'of'} {pagination.totalPages}
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                                disabled={pagination.currentPage === 1}
                                className="inline-flex items-center gap-1 px-3 py-2 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors text-sm"
                            >
                                <ChevronLeft size={16} />
                                <span className="hidden sm:inline">{pagination.previousLabel || 'Previous'}</span>
                            </button>
                            <button
                                onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                                disabled={pagination.currentPage === pagination.totalPages}
                                className="inline-flex items-center gap-1 px-3 py-2 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors text-sm"
                            >
                                <span className="hidden sm:inline">{pagination.nextLabel || 'Next'}</span>
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminTable;
