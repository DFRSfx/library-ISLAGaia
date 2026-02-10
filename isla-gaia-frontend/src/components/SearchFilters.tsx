import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Filter, X, ChevronDown } from 'lucide-react';
import { CustomCheckbox } from './CustomCheckbox';
import { CustomSelect, SearchableDropdown } from './primitives';
import { useLanguage } from '../contexts/LanguageContext';
import { useLanguageRefetch } from '../hooks/useLanguageRefetch';
import api from '../services/api';

interface SearchFiltersProps {
  selectedFilters: {
    area: string;
    type: string;
    availability: string;
    language: string;
    year: string;
  };
  setSelectedFilters: (filters: any) => void;
  announce: (message: string) => void;
  user?: any;
}

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  selectedFilters,
  setSelectedFilters,
  announce,
  user
}) => {
  const { t } = useLanguage();
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  type CategoryOption = { id: string; label: string };

  const fallbackAreas = useMemo<CategoryOption[]>(() => [
    { id: 'fallback-management', label: t('nav.management') },
    { id: 'fallback-technology', label: t('nav.technology') },
    { id: 'fallback-tourism', label: t('nav.tourism') },
    { id: 'fallback-communication', label: t('nav.communication') },
    { id: 'fallback-multidisciplinar', label: 'Multidisciplinar' }
  ], [t]);

  const [areas, setAreas] = useState<CategoryOption[]>(fallbackAreas);

  /**
   * Fetches all categories from the API and updates the areas state.
   * This function is called on component mount and when the language changes.
   * Fetches all unique categories from the backend, which automatically
   * returns translated category names based on the current language cookie.
   * Falls back to predefined categories if the API request fails.
   *
   * @returns {Promise<void>} A promise that resolves when categories are fetched
   *
   * @sideEffects
   * - Updates the `areas` state with fetched categories
   * - Silently handles errors and falls back to default categories
   * - Sends a GET request to /categories endpoint with authentication cookies
   */
  const fetchCategories = useCallback(async () => {
    try {
      // Usa o serviço api que envia cookies automaticamente
      const data = await api.get<any>('/categories');

      const rawCategories = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];

      const uniqueCategories: CategoryOption[] = [];
      const seenLabels = new Set<string>();

      for (const category of rawCategories) {
        // Backend já retorna 'nome' traduzido automaticamente
        const label = (category?.nome || category?.name || '').trim();
        if (!label || seenLabels.has(label)) {
          continue;
        }

        const idValue = category?.id ?? category?.category_id ?? category?.categoryId;
        uniqueCategories.push({
          id: idValue !== undefined ? String(idValue) : label,
          label
        });
        seenLabels.add(label);
      }

      if (uniqueCategories.length) {
        setAreas(uniqueCategories);
        return;
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }

    // Fallback se não conseguir buscar
    setAreas(fallbackAreas);
  }, [fallbackAreas]);

  // ✅ Refetch automático quando idioma mudar
  useLanguageRefetch(fetchCategories);

  // Defer initial fetch to after render to avoid blocking
  useEffect(() => {
    // Use setTimeout to defer to next macrotask
    const timeoutId = setTimeout(() => {
      fetchCategories();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [fetchCategories]);

  const types = [t('type.book'), t('type.article'), t('type.thesis'), 'Multimédia', t('type.document')];

  // Disponibilidade condicional baseada no utilizador
  const availabilities = useMemo(() => {
    const baseAvailabilities = [t('common.available'), t('common.borrowed')];

    // Apenas utilizadores autenticados podem ver "Reservado"
    if (user) {
      baseAvailabilities.push(t('common.reserved'));
    }

    return baseAvailabilities;
  }, [user, t]);

  const languages = [t('language.portuguese'), t('language.english'), t('language.spanish'), t('language.french')];

  // Build language options for CustomSelect
  const languageOptions = useMemo(() => {
    const options = [
      {
        value: t('language.portuguese'),
        label: t('language.portuguese'),
        icon: <img src="/images/flags/pt.svg" alt="PT" className="w-5 h-5 rounded" />
      },
      {
        value: t('language.english'),
        label: t('language.english'),
        icon: <img src="/images/flags/en.svg" alt="EN" className="w-5 h-5 rounded" />
      },
      {
        value: t('language.spanish'),
        label: t('language.spanish'),
        icon: <img src="/images/flags/es.svg" alt="ES" className="w-5 h-5 rounded" />
      },
      {
        value: t('language.french'),
        label: t('language.french'),
        icon: <img src="/images/flags/fr.svg" alt="FR" className="w-5 h-5 rounded" />
      }
    ];
    // Add "All" option at the beginning (using empty string as value)
    return [{ value: '', label: t('filters.all') }, ...options];
  }, [t]);

  // Generate year ranges from 1800 to current year
  const currentYear = new Date().getFullYear();
  const yearRanges = [
    { value: `${currentYear}-${currentYear}`, label: `${currentYear}` },
    { value: `${currentYear - 1}-${currentYear - 1}`, label: `${currentYear - 1}` },
    { value: `${currentYear - 5}-${currentYear}`, label: `Últimos 5 anos (${currentYear - 5}-${currentYear})` },
    { value: `2010-${currentYear}`, label: `2010-${currentYear}` },
    { value: '2000-2009', label: '2000-2009' },
    { value: '1990-1999', label: '1990-1999' },
    { value: '1980-1989', label: '1980-1989' },
    { value: '1970-1979', label: '1970-1979' },
    { value: '1960-1969', label: '1960-1969' },
    { value: '1950-1959', label: '1950-1959' },
    { value: '1900-1949', label: '1900-1949' },
    { value: '1800-1899', label: '1800-1899' },
  ];

  // Build year options for CustomSelect
  const yearOptions = useMemo(() => {
    // Add "All" option at the beginning
    return [{ value: '', label: t('filters.all') }, ...yearRanges];
  }, [yearRanges, t]);

  /**
   * Handles changes to filter selections.
   * Toggles a filter value on or off - if the filter is already selected,
   * it will be cleared; otherwise, it will be set to the new value.
   * Announces the change to screen readers for accessibility.
   *
   * @param {string} filterType - The type of filter being changed (e.g., 'area', 'type', 'availability')
   * @param {string} value - The value to set for the filter
   * @param {string} [announcementLabel] - Optional custom label for screen reader announcement. If not provided, uses the value
   *
   * @sideEffects
   * - Updates filter state through setSelectedFilters
   * - Announces filter changes to screen readers via the announce function
   *
   * @example
   * handleFilterChange('area', 'Technology', 'Tecnologia')
   */
  const handleFilterChange = (filterType: string, value: string, announcementLabel?: string) => {
    const newFilters = {
      ...selectedFilters,
      [filterType]: selectedFilters[filterType as keyof typeof selectedFilters] === value ? '' : value
    };
    setSelectedFilters(newFilters);

    const isRemoving = selectedFilters[filterType as keyof typeof selectedFilters] === value;
    const spokenValue = announcementLabel || value;

    if (!isRemoving) {
      announce(`Filtro aplicado: ${spokenValue}`);
    } else {
      announce(`Filtro removido`);
    }
  };

  /**
   * Clears all active filters and resets them to their default empty state.
   * Announces the action to screen readers for accessibility.
   *
   * @sideEffects
   * - Resets all filter values to empty strings via setSelectedFilters
   * - Announces "Todos os filtros foram limpos" to screen readers
   */
  const clearAllFilters = () => {
    setSelectedFilters({
      area: '',
      type: '',
      availability: '',
      language: '',
      year: ''
    });
    announce('Todos os filtros foram limpos');
  };

  const hasActiveFilters = Object.values(selectedFilters).some(filter => filter !== '');

  /**
   * Toggles the filters panel open/closed state on mobile devices.
   * Announces the state change to screen readers using translated messages.
   *
   * @sideEffects
   * - Toggles the isFiltersOpen state
   * - Announces the new state (collapsed/expanded) to screen readers
   */
  const toggleFilters = () => {
    setIsFiltersOpen(!isFiltersOpen);
    announce(isFiltersOpen ? t('filters.collapsed') : t('filters.expanded'));
  };

  /**
   * Handles clicks on the filter header.
   * Only triggers the toggle functionality on mobile and tablet devices (screen width < 1024px).
   * On desktop, this function has no effect to prevent accidental collapsing of filters.
   *
   * @sideEffects
   * - Conditionally calls toggleFilters() based on screen width
   * - Accesses window.innerWidth to detect mobile and tablet devices
   */
  const handleHeaderClick = () => {
    // Only toggle on mobile and tablets (screen width < 1024px)
    if (window.innerWidth < 1024) {
      toggleFilters();
    }
  };

  return (
    <div className="filters-container bg-white dark:bg-dark-bg-secondary rounded-lg shadow-md lg:shadow-sm border border-gray-200 dark:border-dark-border overflow-hidden">
      {/* Header - always visible with professional styling */}
      <div className="bg-gradient-to-r from-isla-primary/5 to-transparent dark:from-isla-primary/10 lg:bg-none border-b border-gray-200 dark:border-dark-border lg:border-0 p-3 md:p-6 lg:pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={handleHeaderClick}
            className="lg:cursor-default flex items-center justify-start min-h-[44px] text-base md:text-lg font-semibold text-gray-900 dark:text-dark-text lg:pointer-events-none focus:outline-none focus:ring-2 focus:ring-isla-primary rounded-md lg:focus:ring-0 transition-all px-3 py-2 lg:px-0 lg:py-0 border border-transparent hover:border-isla-primary/30 dark:hover:border-isla-primary/30 lg:border-0 lg:hover:border-0 active:bg-white/50 dark:active:bg-dark-bg-tertiary/50 lg:active:bg-transparent hover:shadow-sm lg:hover:shadow-none"
            aria-expanded={isFiltersOpen}
            aria-label={isFiltersOpen ? t('filters.collapse') : t('filters.expand')}
          >
            <div className="p-1.5 rounded-md bg-isla-primary/10 dark:bg-isla-primary/20 mr-2.5 flex-shrink-0">
              <Filter size={18} className="text-isla-primary" aria-hidden="true" />
            </div>
            <span className="tracking-tight">{t('filters.title')}</span>
            {/* Chevron visible on mobile and tablets (< 1024px) with smooth rotation */}
            <span className={`ml-auto lg:hidden flex-shrink-0 transition-transform duration-300 ${isFiltersOpen ? 'rotate-180' : 'rotate-0'}`}>
              <ChevronDown size={20} aria-hidden="true" className="text-gray-600 dark:text-dark-text-secondary" />
            </span>
          </button>
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="text-xs font-medium text-isla-primary hover:text-white dark:hover:text-white bg-isla-primary/10 hover:bg-isla-primary dark:bg-isla-primary/20 dark:hover:bg-isla-primary focus:outline-none focus:ring-2 focus:ring-isla-primary rounded-md px-3 py-2 min-h-[44px] min-w-[44px] flex items-center justify-center sm:justify-start transition-all shadow-sm hover:shadow-md active:scale-95"
              aria-label={t('filters.clear')}
            >
              <X size={16} className="sm:mr-1.5 flex-shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline uppercase tracking-wide">{t('filters.clear')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters content - collapsible on mobile and tablets (< 1024px), always open on desktop */}
      <div
        className={`p-3 md:px-6 md:pb-6 lg:pt-0 space-y-6 transition-all duration-500 ease-in-out lg:block ${
          isFiltersOpen
            ? 'block opacity-100 max-h-[2000px] translate-y-0'
            : 'hidden opacity-0 max-h-0 -translate-y-4 lg:opacity-100 lg:max-h-none lg:translate-y-0'
        }`}
      >
        {/* Area Filter - Searchable Dropdown */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-dark-text-secondary mb-3 flex items-center">
            <span className="w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
            {t('filters.area')}
          </h3>
          <SearchableDropdown
            options={areas}
            selectedValue={selectedFilters.area}
            onSelect={(value: string) => handleFilterChange('area', value, value)}
            placeholder={t('filters.all')}
            searchPlaceholder={t('filters.searchPlaceholder') || 'Procurar categorias...'}
            ariaLabel={`Filtrar por ${t('filters.area')}`}
            id="filter-area"
          />
        </div>

        {/* Type Filter */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-dark-text-secondary mb-3 flex items-center">
            <span className="w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
            {t('filters.type')}
          </h3>
          <div className="space-y-2">
            {types.map((type) => (
              <CustomCheckbox
                key={type}
                id={`filter-type-${type.toLowerCase().replace(/\s+/g, '-')}`}
                name={`type-${type.toLowerCase().replace(/\s+/g, '-')}`}
                checked={selectedFilters.type === type}
                onChange={() => handleFilterChange('type', type)}
                label={type}
                aria-label={`Filtrar por tipo ${type}`}
              />
            ))}
          </div>
        </div>

        {/* Availability Filter */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-dark-text-secondary mb-3 flex items-center">
            <span className="w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
            {t('filters.availability')}
          </h3>
          <div className="space-y-2">
            {availabilities.map((availability) => (
              <CustomCheckbox
                key={availability}
                id={`filter-availability-${availability.toLowerCase().replace(/\s+/g, '-')}`}
                name={`availability-${availability.toLowerCase().replace(/\s+/g, '-')}`}
                checked={selectedFilters.availability === availability}
                onChange={() => handleFilterChange('availability', availability)}
                label={availability}
                aria-label={`Filtrar por disponibilidade ${availability}`}
              />
            ))}
          </div>
        </div>

        {/* Language Filter */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-dark-text-secondary mb-3 flex items-center">
            <span className="w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
            {t('common.language')}
          </h3>
          <CustomSelect
            id="filter-language"
            label={t('common.language')}
            showLabel={false}
            value={selectedFilters.language}
            options={languageOptions}
            onChange={(value) => handleFilterChange('language', value)}
            placeholder={t('filters.all')}
            dropdownDirection="up"
          />
        </div>

        {/* Year Filter */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-dark-text-secondary mb-3 flex items-center">
            <span className="w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
            {t('filters.year')}
          </h3>
          <CustomSelect
            id="filter-year"
            label={t('filters.year')}
            showLabel={false}
            value={selectedFilters.year}
            options={yearOptions}
            onChange={(value) => handleFilterChange('year', value)}
            placeholder={t('filters.all')}
            dropdownDirection="up"
          />
        </div>
      </div>
    </div>
  );
};