/**
 * Accessible UI Primitives
 *
 * These components enforce WCAG 2.2 AA accessibility standards:
 * - Button: Proper semantics, keyboard support, touch targets
 * - Input: Label association, error handling, ARIA attributes
 * - CustomSelect: Fully styled dropdown with keyboard navigation and accessibility
 * - SearchableDropdown: Searchable dropdown with custom styling
 * - Modal: Focus trap, keyboard navigation, focus restoration
 * - FormErrorSummary: Error identification and navigation
 *
 * Import examples:
 * import { Button, Input, CustomSelect, SearchableDropdown, Modal, FormErrorSummary } from '@/components/primitives';
 */

export { default as Button } from './Button';
export type { ButtonProps } from './Button';

export { default as Input } from './Input';
export type { InputProps } from './Input';

export { default as CustomSelect } from './CustomSelect';
export type { CustomSelectProps, CustomSelectOption } from './CustomSelect';

export { SearchableDropdown } from './SearchableDropdown';

export { default as Modal } from './Modal';

export { default as FormErrorSummary } from './FormErrorSummary';
export type { FormError } from './FormErrorSummary';

// Re-export for convenience
export * from './Button';
export * from './Input';
export * from './CustomSelect';
export * from './SearchableDropdown';
export * from './Modal';
export * from './FormErrorSummary';
