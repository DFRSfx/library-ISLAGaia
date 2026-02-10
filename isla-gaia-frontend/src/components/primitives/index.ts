/**
 * Accessible UI Primitives
 *
 * These components enforce WCAG 2.2 AA accessibility standards:
 * - Button: Proper semantics, keyboard support, touch targets
 * - Input: Label association, error handling, ARIA attributes
 * - Select: Dropdown with consistent styling and accessibility
 * - Modal: Focus trap, keyboard navigation, focus restoration
 * - FormErrorSummary: Error identification and navigation
 *
 * Import examples:
 * import { Button, Input, Select, Modal, FormErrorSummary } from '@/components/primitives';
 */

export { default as Button } from './Button';
export type { ButtonProps } from './Button';

export { default as Input } from './Input';
export type { InputProps } from './Input';

export { default as Select } from './Select';
export type { SelectProps, SelectOption, SelectOptionGroup } from './Select';

export { default as Modal } from './Modal';

export { default as FormErrorSummary } from './FormErrorSummary';
export type { FormError } from './FormErrorSummary';

// Re-export for convenience
export * from './Button';
export * from './Input';
export * from './Select';
export * from './Modal';
export * from './FormErrorSummary';
