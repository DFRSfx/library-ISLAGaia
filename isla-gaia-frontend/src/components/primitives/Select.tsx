/**
 * Accessible Select (Dropdown) Component
 * WCAG 1.3.1 Info and Relationships (Level A)
 * WCAG 3.3.2 Labels or Instructions (Level A)
 * WCAG 3.3.1 Error Identification (Level A)
 *
 * Features:
 * - Always has associated label (visible or sr-only)
 * - Error state with aria-invalid
 * - Hint text with aria-describedby
 * - Required field indication
 * - Option groups support
 * - Custom styling with native select (accessibility maintained)
 * - Keyboard navigation (native browser behavior)
 */

import React, { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectOptionGroup {
  label: string;
  options: SelectOption[];
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'className'> {
  label: string;
  options?: SelectOption[];
  optionGroups?: SelectOptionGroup[];
  error?: string;
  hint?: string;
  showLabel?: boolean;
  labelClassName?: string;
  selectClassName?: string;
  containerClassName?: string;
  leftIcon?: React.ReactNode;
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      id,
      label,
      options = [],
      optionGroups = [],
      error,
      hint,
      showLabel = true,
      labelClassName = '',
      selectClassName = '',
      containerClassName = '',
      leftIcon,
      placeholder,
      required,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = error ? `${selectId}-error` : undefined;
    const hintId = hint ? `${selectId}-hint` : undefined;

    // Combine describedby IDs
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

    // Determine if we're using options or optionGroups
    const hasGroups = optionGroups.length > 0;

    return (
      <div className={`w-full ${containerClassName}`}>
        {/* Label */}
        <label
          htmlFor={selectId}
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

        {/* Select Container */}
        <div className="relative">
          {/* Left Icon */}
          {leftIcon && (
            <div
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none z-10"
              aria-hidden="true"
            >
              {leftIcon}
            </div>
          )}

          {/* Select Element */}
          <select
            ref={ref}
            id={selectId}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            disabled={disabled}
            required={required}
            className={`
              w-full px-4 py-3 pr-10
              appearance-none
              border-2 rounded-xl
              bg-white dark:bg-dark-bg-secondary
              text-gray-900 dark:text-dark-text
              cursor-pointer
              focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent
              disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 dark:disabled:bg-gray-800
              transition-all duration-200
              ${error
                ? 'border-red-500 focus:ring-red-500 dark:border-red-600'
                : 'border-gray-300 dark:border-gray-700'
              }
              ${leftIcon ? 'pl-11' : ''}
              ${selectClassName}
            `}
            {...props}
          >
            {/* Placeholder Option */}
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}

            {/* Render Options or Option Groups */}
            {hasGroups ? (
              // Render with optgroups
              optionGroups.map((group, groupIndex) => (
                <optgroup key={groupIndex} label={group.label}>
                  {group.options.map((option, optionIndex) => (
                    <option
                      key={`${groupIndex}-${optionIndex}`}
                      value={option.value}
                      disabled={option.disabled}
                    >
                      {option.label}
                    </option>
                  ))}
                </optgroup>
              ))
            ) : (
              // Render flat options
              options.map((option, index) => (
                <option key={index} value={option.value} disabled={option.disabled}>
                  {option.label}
                </option>
              ))
            )}
          </select>

          {/* Chevron Icon */}
          <div
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            <ChevronDown
              size={20}
              className={`
                transition-colors
                ${error
                  ? 'text-red-500 dark:text-red-400'
                  : 'text-gray-400 dark:text-gray-500'
                }
              `}
            />
          </div>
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

Select.displayName = 'Select';

export default Select;
