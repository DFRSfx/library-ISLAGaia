/**
 * Form Error Summary Component
 * WCAG 3.3.1 Error Identification (Level A)
 * WCAG 3.3.3 Error Suggestion (Level AA)
 *
 * Displays a summary of form errors with:
 * - role="alert" for immediate screen reader announcement
 * - Links to jump to each error field
 * - Clear error identification
 */

import React from 'react';
import { AlertTriangle } from 'lucide-react';

export interface FormError {
  field: string;
  fieldId: string;
  message: string;
}

interface FormErrorSummaryProps {
  errors: FormError[];
  title?: string;
  className?: string;
}

export const FormErrorSummary: React.FC<FormErrorSummaryProps> = ({
  errors,
  title = 'Existem erros no formulário',
  className = '',
}) => {
  if (errors.length === 0) return null;

  const handleErrorClick = (fieldId: string) => {
    const element = document.getElementById(fieldId);
    if (element) {
      element.focus();
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`
        bg-red-50 dark:bg-red-900/20
        border-2 border-red-200 dark:border-red-800
        rounded-lg p-4
        ${className}
      `}
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <AlertTriangle
          size={24}
          className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-red-800 dark:text-red-300">
            {title}
          </h2>
          <p className="text-sm text-red-700 dark:text-red-400 mt-1">
            Por favor, corrija {errors.length === 1 ? 'o seguinte erro' : `os seguintes ${errors.length} erros`}:
          </p>
        </div>
      </div>

      {/* Error List */}
      <ul className="space-y-2 ml-9">
        {errors.map((error, index) => (
          <li key={`${error.fieldId}-${index}`}>
            <button
              type="button"
              onClick={() => handleErrorClick(error.fieldId)}
              className="text-sm text-red-700 dark:text-red-400 hover:text-red-900 dark:hover:text-red-200 underline text-left focus:outline-none focus:ring-2 focus:ring-red-500 rounded px-1"
            >
              <strong>{error.field}:</strong> {error.message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FormErrorSummary;
