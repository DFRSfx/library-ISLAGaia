/**
 * Custom Select Component with Styled Options
 *
 * This component provides a fully styled dropdown with custom option styling,
 * matching the design of SearchableDropdown but simpler (no search functionality).
 *
 * Features:
 * - Beautiful styled options (like SearchableDropdown)
 * - Full keyboard navigation (Arrow keys, Enter, Escape, Home, End)
 * - Proper ARIA attributes
 * - Error states
 * - Required field support
 * - Click outside to close
 * - Icon support
 */

import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface CustomSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface CustomSelectProps {
  id?: string;
  label: string;
  options: CustomSelectOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  showLabel?: boolean;
  placeholder?: string;
  leftIcon?: React.ReactNode;
  containerClassName?: string;
  labelClassName?: string;
  dropdownDirection?: 'down' | 'up';
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  label,
  options,
  value,
  onChange,
  error,
  hint,
  required = false,
  disabled = false,
  showLabel = true,
  placeholder = 'Selecionar...',
  leftIcon,
  containerClassName = '',
  labelClassName = '',
  dropdownDirection = 'down',
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const errorId = error ? `${selectId}-error` : undefined;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  const selectedOption = options.find(opt => opt.value === value);
  const selectedLabel = selectedOption?.label || placeholder;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (highlightedIndex >= 0 && optionRefs.current[highlightedIndex]) {
      optionRefs.current[highlightedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth'
      });
    }
  }, [highlightedIndex]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
      e.preventDefault();
      setIsOpen(true);
      setHighlightedIndex(0);
      return;
    }

    if (!isOpen) return;

    const enabledOptions = options.filter(opt => !opt.disabled);
    const maxIndex = enabledOptions.length - 1;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => (prev < maxIndex ? prev + 1 : 0));
        break;

      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : maxIndex));
        break;

      case 'Home':
        e.preventDefault();
        setHighlightedIndex(0);
        break;

      case 'End':
        e.preventDefault();
        setHighlightedIndex(maxIndex);
        break;

      case 'Enter':
      case ' ':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < enabledOptions.length) {
          const selectedOption = enabledOptions[highlightedIndex];
          onChange(selectedOption.value);
          setIsOpen(false);
          setHighlightedIndex(-1);
        }
        break;

      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
    }
  };

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  return (
    <div ref={containerRef} className={`w-full ${containerClassName}`}>
      {/* Label */}
      <label
        htmlFor={selectId}
        className={`
          block text-sm font-medium mb-2
          ${showLabel ? 'text-gray-700 dark:text-gray-300' : 'sr-only'}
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

      {/* Select Trigger Button */}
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

        <button
          id={selectId}
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`
            w-full px-3 py-2 text-left
            border rounded-md
            bg-white dark:bg-dark-bg-tertiary
            cursor-pointer
            focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent
            hover:border-gray-400 dark:hover:border-dark-border/80
            disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 dark:disabled:bg-gray-800
            transition-colors
            flex items-center justify-between
            ${error
              ? 'border-red-500 dark:border-red-600'
              : 'border-gray-300 dark:border-dark-border'
            }
            ${leftIcon ? 'pl-10' : ''}
          `}
        >
          <span className={`flex items-center gap-2 ${selectedOption ? 'text-gray-900 dark:text-dark-text' : 'text-gray-500 dark:text-dark-text-secondary'}`}>
            {selectedOption?.icon && <span className="flex-shrink-0">{selectedOption.icon}</span>}
            {selectedLabel}
          </span>
          <ChevronDown
            size={18}
            className={`
              flex-shrink-0 ml-2 transition-transform
              ${isOpen ? 'rotate-180' : ''}
              ${error ? 'text-red-500 dark:text-red-400' : 'text-gray-400 dark:text-gray-500'}
            `}
            aria-hidden="true"
          />
        </button>

        {/* Dropdown Options */}
        {isOpen && (
          <div className={`absolute left-0 right-0 bg-white dark:bg-dark-bg-secondary border border-gray-300 dark:border-dark-border rounded-md shadow-lg z-50 ${
            dropdownDirection === 'up'
              ? 'bottom-full mb-2'
              : 'top-full mt-2'
          }`}>
            <ul
              role="listbox"
              className="max-h-64 overflow-y-auto"
              aria-labelledby={selectId}
            >
              {options.map((option, index) => {
                const isSelected = option.value === value;
                const isHighlighted = highlightedIndex === index;

                return (
                  <li key={option.value}>
                    <button
                      ref={el => (optionRefs.current[index] = el)}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={option.disabled}
                      onClick={() => !option.disabled && handleSelect(option.value)}
                      className={`
                        w-full px-4 py-2.5 text-left text-sm transition-colors flex items-center gap-2
                        ${isHighlighted
                          ? 'bg-isla-primary/20 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                          : isSelected
                          ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                          : 'text-gray-700 dark:text-dark-text hover:bg-blue-50 dark:hover:bg-isla-primary/20'
                        }
                        ${option.disabled ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                    >
                      {option.icon && <span className="flex-shrink-0">{option.icon}</span>}
                      {option.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Hint Text */}
      {hint && !error && (
        <p id={hintId} className="mt-2 text-sm text-gray-500 dark:text-gray-400">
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
};

export default CustomSelect;
