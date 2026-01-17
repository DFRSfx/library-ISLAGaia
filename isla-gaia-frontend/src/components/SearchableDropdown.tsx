import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';

interface SearchableDropdownOption {
  id: string | number;
  label: string;
}

interface SearchableDropdownProps {
  options: SearchableDropdownOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  ariaLabel?: string;
  id?: string;
}

/**
 * Searchable dropdown (combobox) component for filtering with many options.
 * Features a text input field that shows the selected value, opens on click/focus,
 * and displays a scrollable list of options that can be filtered by search term.
 *
 * @param {SearchableDropdownProps} props - Component props
 * @param {SearchableDropdownOption[]} props.options - Array of options with id and label
 * @param {string} props.selectedValue - Currently selected value (label)
 * @param {Function} props.onSelect - Callback when an option is selected
 * @param {string} [props.placeholder] - Text shown when no value selected (default: "Selecionar...")
 * @param {string} [props.searchPlaceholder] - Placeholder for search input (default: "Procurar...")
 * @param {string} [props.ariaLabel] - ARIA label for accessibility
 * @param {string} [props.id] - HTML id attribute for the container
 *
 * @returns {JSX.Element} Searchable dropdown component
 */
export const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  options,
  selectedValue,
  onSelect,
  placeholder = 'Selecionar...',
  searchPlaceholder = 'Procurar...',
  ariaLabel,
  id
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter options based on search term
  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const handleSelect = (label: string) => {
    onSelect(label);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClear = () => {
    onSelect('');
    setSearchTerm('');
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative" id={id}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors text-left flex items-center justify-between hover:border-gray-400 dark:hover:border-dark-border/80"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className={selectedValue ? 'text-gray-900 dark:text-dark-text' : 'text-gray-500 dark:text-dark-text-secondary'}>
          {selectedValue || placeholder}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {selectedValue && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className="p-1 hover:bg-gray-100 dark:hover:bg-dark-bg rounded transition-colors cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label="Limpar seleção"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  handleClear();
                }
              }}
            >
              <X size={16} className="text-gray-400 dark:text-dark-text-muted" />
            </div>
          )}
          <ChevronDown
            size={18}
            className={`text-gray-400 dark:text-dark-text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </div>
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-dark-bg-secondary border border-gray-300 dark:border-dark-border rounded-md shadow-lg z-50">
          {/* Search Input */}
          <div className="p-3 border-b border-gray-200 dark:border-dark-border">
            <div className="relative">
              <Search size={16} className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors text-sm"
                aria-label={searchPlaceholder}
              />
            </div>
          </div>

          {/* Options List */}
          <ul
            className="max-h-64 overflow-y-auto"
            role="listbox"
          >
            {/* "All" / Clear Option */}
            <li>
              <button
                onClick={() => handleClear()}
                className={`w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-blue-50 dark:hover:bg-isla-primary/20 ${
                  !selectedValue
                    ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                    : 'text-gray-700 dark:text-dark-text'
                }`}
                role="option"
                aria-selected={!selectedValue}
              >
                Todas as categorias
              </button>
            </li>

            {/* Filter Results */}
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <li key={option.id}>
                  <button
                    onClick={() => handleSelect(option.label)}
                    className={`w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-blue-50 dark:hover:bg-isla-primary/20 ${
                      selectedValue === option.label
                        ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                        : 'text-gray-700 dark:text-dark-text'
                    }`}
                    role="option"
                    aria-selected={selectedValue === option.label}
                  >
                    {option.label}
                  </button>
                </li>
              ))
            ) : (
              <li className="px-4 py-3 text-sm text-gray-500 dark:text-dark-text-secondary text-center">
                Nenhuma categoria encontrada
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
