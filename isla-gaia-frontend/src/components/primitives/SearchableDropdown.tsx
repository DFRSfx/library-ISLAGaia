import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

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
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { t } = useLanguage();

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
      setHighlightedIndex(-1); // Reset highlight when opening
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

  const handleSelect = (label: string) => {
    onSelect(label);
    setIsOpen(false);
    setSearchTerm('');
    setHighlightedIndex(-1);
  };

  const handleClear = () => {
    onSelect('');
    setSearchTerm('');
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  // Keyboard navigation handler
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    const allOptions = [{ label: '' }, ...filteredOptions]; // Include "clear" option
    const maxIndex = allOptions.length - 1;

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
        e.preventDefault();
        if (highlightedIndex >= 0) {
          if (highlightedIndex === 0) {
            handleClear();
          } else {
            const selectedOption = allOptions[highlightedIndex];
            if (selectedOption) {
              handleSelect(selectedOption.label);
            }
          }
        }
        break;

      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
    }
  };

  return (
    <div ref={containerRef} className="relative" id={id}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full min-h-[38px] px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors text-left flex items-center justify-between hover:border-gray-400 dark:hover:border-dark-border/80"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className={selectedValue ? 'text-gray-900 dark:text-dark-text' : 'text-gray-500 dark:text-dark-text-secondary'}>
          {selectedValue || placeholder}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {selectedValue && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  handleClear();
                }
              }}
              className="p-1 hover:bg-gray-100 dark:hover:bg-dark-bg rounded transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary cursor-pointer"
              aria-label="Limpar seleção"
            >
              <X size={16} className="text-gray-400 dark:text-dark-text-muted" aria-hidden="true" />
            </span>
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
                onKeyDown={handleKeyDown}
                className="w-full pl-8 pr-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors text-sm"
                aria-label={searchPlaceholder}
                aria-controls="dropdown-listbox"
                aria-activedescendant={highlightedIndex >= 0 ? `option-${highlightedIndex}` : undefined}
              />
            </div>
          </div>

          {/* Options List */}
          <ul
            id="dropdown-listbox"
            className="max-h-64 overflow-y-auto"
            role="listbox"
          >
            {/* "All" / Clear Option */}
            <li>
              <button
                ref={(el) => (optionRefs.current[0] = el)}
                onClick={() => handleClear()}
                className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                  highlightedIndex === 0
                    ? 'bg-isla-primary/20 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                    : !selectedValue
                    ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                    : 'text-gray-700 dark:text-dark-text hover:bg-blue-50 dark:hover:bg-isla-primary/20'
                }`}
                role="option"
                aria-selected={!selectedValue}
                id="option-0"
              >
                {t('searchableDropdown.allCategories') || "Todas as categorias"}
              </button>
            </li>

            {/* Filter Results */}
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => {
                const optionIndex = index + 1; // +1 because index 0 is "clear" option
                const isHighlighted = highlightedIndex === optionIndex;
                const isSelected = selectedValue === option.label;

                return (
                  <li key={option.id}>
                    <button
                      ref={(el) => (optionRefs.current[optionIndex] = el)}
                      onClick={() => handleSelect(option.label)}
                      className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                        isHighlighted
                          ? 'bg-isla-primary/20 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                          : isSelected
                          ? 'bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/30 dark:text-isla-primary font-medium'
                          : 'text-gray-700 dark:text-dark-text hover:bg-blue-50 dark:hover:bg-isla-primary/20'
                      }`}
                      role="option"
                      aria-selected={isSelected}
                      id={`option-${optionIndex}`}
                    >
                      {option.label}
                    </button>
                  </li>
                );
              })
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
