/**
 * Accessible Input Component
 * WCAG 1.3.1 Info and Relationships (Level A)
 * WCAG 3.3.2 Labels or Instructions (Level A)
 * WCAG 3.3.1 Error Identification (Level A)
 *
 * Features:
 * - Always has associated label (visible or sr-only)
 * - Error state with aria-invalid
 * - Hint text with aria-describedby
 * - Required field indication
 * - Left/right icon support
 */

import React, { forwardRef, useId } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  showLabel?: boolean;
  labelClassName?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  inputClassName?: string;
  variant?: 'gray' | 'white';
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      error,
      hint,
      showLabel = true,
      labelClassName = '',
      leftIcon,
      rightIcon,
      className = '',
      inputClassName = '',
      variant = 'gray',
      required,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const hintId = hint ? `${inputId}-hint` : undefined;

    // Combine describedby IDs
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`w-full ${className}`}>
        {/* Label */}
        <label
          htmlFor={inputId}
          className={`
            block text-sm font-medium mb-2
            ${showLabel
              ? 'text-gray-700 dark:text-gray-300'
              : 'sr-only'
            }
            ${labelClassName}
          `}
        >
          {label}
          {required && (
            <span className="text-red-500 ml-1" aria-label="obrigatório">
              *
            </span>
          )}
        </label>

        {/* Input Container */}
        <div className="relative">
          {/* Left Icon */}
          {leftIcon && (
            <div
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none"
              aria-hidden="true"
            >
              {leftIcon}
            </div>
          )}

          {/* Input Field */}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            disabled={disabled}
            required={required}
            className={`
              w-full px-4 py-3 min-h-[44px]
              border-2 rounded-lg
              ${variant === 'white'
                ? 'bg-white dark:bg-dark-bg-secondary'
                : 'bg-gray-50 dark:bg-dark-bg-tertiary'
              }
              text-gray-900 dark:text-dark-text
              placeholder:text-gray-400 dark:placeholder:text-gray-500
              focus:outline-none focus:ring-2 focus:ring-isla-primary/20 focus:border-isla-primary
              disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 dark:disabled:bg-gray-800
              shadow-sm
              transition-all duration-200
              ${error
                ? 'border-red-500 focus:ring-red-500/20 dark:border-red-600'
                : 'border-gray-200 dark:border-dark-border'
              }
              ${leftIcon ? 'pl-11' : ''}
              ${rightIcon ? 'pr-11' : ''}
              ${inputClassName}
            `}
            {...props}
          />

          {/* Right Icon */}
          {rightIcon && (
            <div
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none"
              aria-hidden="true"
            >
              {rightIcon}
            </div>
          )}
        </div>

        {/* Hint Text */}
        {hint && !error && (
          <p
            id={hintId}
            className="mt-2 text-sm text-gray-500 dark:text-gray-400"
          >
            {hint}
          </p>
        )}

        {/* Error Message */}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-start gap-1"
          >
            <svg
              className="w-4 h-4 mt-0.5 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
