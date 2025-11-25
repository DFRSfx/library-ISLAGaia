import React from 'react';
import { Check } from 'lucide-react';

interface CustomCheckboxProps {
    id?: string;
    name?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    className?: string;
    disabled?: boolean;
    'aria-label'?: string;
}

/**
 * Custom styled checkbox component with accessibility support
 *
 * Provides a visually enhanced checkbox with custom styling that supports both
 * light and dark modes, keyboard navigation, and screen reader announcements.
 *
 * @param {string} [id] - Unique identifier for the checkbox input element
 * @param {string} [name] - Name attribute for form submission (defaults to id if not provided)
 * @param {boolean} checked - Current checked state of the checkbox
 * @param {Function} onChange - Callback function called with new checked state when toggled
 * @param {string} [label] - Optional text label displayed next to the checkbox
 * @param {string} [className=''] - Additional CSS classes to apply to the wrapper
 * @param {boolean} [disabled=false] - Whether the checkbox is disabled and non-interactive
 * @param {string} [aria-label] - Accessibility label for screen readers (defaults to label prop)
 *
 * @returns {JSX.Element} Styled checkbox with optional label
 *
 * @remarks
 * - Supports keyboard navigation (Space and Enter keys to toggle)
 * - Includes smooth animations for check mark appearance
 * - Provides visual feedback for hover, focus, and disabled states
 * - Hidden native checkbox with visible custom-styled replacement
 * - ARIA attributes for full accessibility compliance
 */
export const CustomCheckbox: React.FC<CustomCheckboxProps> = ({
    id,
    name,
    checked,
    onChange,
    label,
    className = '',
    disabled = false,
    'aria-label': ariaLabel,
}) => {
    /**
     * Handles keyboard events to toggle checkbox with Space or Enter keys
     *
     * @param {React.KeyboardEvent} e - Keyboard event from user interaction
     * @returns {void}
     *
     * @remarks
     * - Prevents default behavior to avoid page scrolling on Space key
     * - Toggles checkbox only when not disabled
     * - Supports both Space and Enter keys for accessibility
     */
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (!disabled) {
                onChange(!checked);
            }
        }
    };

    return (
        <label className={`flex items-center cursor-pointer ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}>
            <div className="relative">
                <input
                    type="checkbox"
                    id={id}
                    name={name || id}
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    disabled={disabled}
                    className="sr-only"
                    aria-label={ariaLabel || label}
                />
                <div
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={ariaLabel || label}
                    tabIndex={disabled ? -1 : 0}
                    onKeyDown={handleKeyDown}
                    className={`
            custom-checkbox
            w-5 h-5
            border-2 rounded
            transition-all duration-200
            flex items-center justify-center
            ${checked
                            ? 'bg-isla-primary border-isla-primary dark:bg-isla-primary dark:border-isla-primary'
                            : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600'
                        }
            ${!disabled && !checked && 'hover:border-isla-primary dark:hover:border-isla-accent'}
            ${!disabled && 'focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-2 dark:focus:ring-offset-gray-800'}
          `}
                >
                    {checked && (
                        <Check
                            size={14}
                            className="text-white animate-scale-check"
                            strokeWidth={3}
                        />
                    )}
                </div>
            </div>
            {label && (
                <span className="ml-2 text-sm text-gray-600 dark:text-gray-300 select-none">
                    {label}
                </span>
            )}
        </label>
    );
};