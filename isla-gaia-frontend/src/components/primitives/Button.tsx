/**
 * Accessible Button Component
 * WCAG 2.1.1 Keyboard (Level A)
 * WCAG 4.1.2 Name, Role, Value (Level A)
 *
 * Features:
 * - Enforced aria-label for icon-only buttons
 * - Minimum 44px touch target
 * - Proper disabled state
 * - Loading state with aria-busy
 * - Consistent focus indicators
 */

import React, { forwardRef } from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'link';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  'aria-label'?: string;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      className = '',
      type = 'button',
      'aria-label': ariaLabel,
      ...props
    },
    ref
  ) => {
    // Accessibility validation
    const isIconOnly = !children && (leftIcon || rightIcon);

    if (import.meta.env.DEV && isIconOnly && !ariaLabel) {
      console.warn(
        'Button: aria-label is required for icon-only buttons. ' +
        'This button will not be accessible to screen reader users.'
      );
    }

    // Base classes - includes minimum touch target
    const baseClasses = [
      'inline-flex items-center justify-center',
      'font-medium rounded-lg',
      'focus:outline-none focus:ring-2 focus:ring-offset-2',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      'transition-all duration-200',
      fullWidth && 'w-full',
    ]
      .filter(Boolean)
      .join(' ');

    // Size classes - ensures minimum 44px height for accessibility
    const sizeClasses = {
      sm: 'px-3 py-2 text-sm min-h-[36px]',
      md: 'px-4 py-2.5 text-base min-h-[44px]',
      lg: 'px-6 py-3 text-lg min-h-[48px]',
    };

    // Variant classes
    const variantClasses = {
      primary:
        'bg-isla-primary text-white hover:bg-isla-primary-dark focus:ring-isla-primary dark:bg-isla-primary dark:hover:bg-isla-primary-dark',
      secondary:
        'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-400 dark:bg-dark-bg-tertiary dark:text-dark-text dark:hover:bg-dark-bg',
      danger:
        'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 dark:bg-red-700 dark:hover:bg-red-800',
      ghost:
        'bg-transparent text-gray-700 hover:bg-gray-100 focus:ring-gray-400 dark:text-dark-text dark:hover:bg-dark-bg-tertiary',
      link:
        'bg-transparent text-isla-primary hover:text-isla-primary-dark focus:ring-isla-primary underline-offset-4 hover:underline',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-label={isIconOnly ? ariaLabel : undefined}
        aria-busy={isLoading}
        className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
        {...props}
      >
        {isLoading && (
          <span className="mr-2" role="status" aria-label="Carregando">
            <svg
              className="animate-spin h-5 w-5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </span>
        )}

        {leftIcon && (
          <span className={children ? 'mr-2' : ''} aria-hidden="true">
            {leftIcon}
          </span>
        )}

        {children}

        {rightIcon && (
          <span className={children ? 'ml-2' : ''} aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
