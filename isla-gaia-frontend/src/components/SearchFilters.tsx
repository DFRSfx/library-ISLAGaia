import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Filter, X, ChevronDown, ChevronUp } from 'lucide-react';
import { CustomCheckbox } from './CustomCheckbox';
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
   * Fetches categories from the API and updates the areas state.
   * This function is called on component mount and when the language changes.
   * Fetches up to 5 unique categories from the backend, which automatically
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

        if (uniqueCategories.length >= 5) {
          break;
        }
      }

      if (uniqueCategories.length) {
        setAreas(uniqueCategories);
        return;
      }
    } catch (error) {
      // Silently handle error and use fallback
    }

    // Fallback se não conseguir buscar
    setAreas(fallbackAreas);
  }, []); // fallbackAreas is in scope, no need as dependency

  // ✅ Refetch automático quando idioma mudar
  useLanguageRefetch(fetchCategories);

  // Fetch inicial
  useEffect(() => {
    fetchCategories();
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
   * Only triggers the toggle functionality on mobile devices (screen width < 768px).
   * On desktop, this function has no effect to prevent accidental collapsing of filters.
   *
   * @sideEffects
   * - Conditionally calls toggleFilters() based on screen width
   * - Accesses window.innerWidth to detect mobile devices
   */
  const handleHeaderClick = () => {
    // Only toggle on mobile (screen width < 768px)
    if (window.innerWidth < 768) {
      toggleFilters();
    }
  };

  return (
    <div className="filters-container bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-3 md:p-6">
      {/* Header - always visible */}
      <div className="flex items-center justify-between mb-3 md:mb-4">
        <button
          onClick={handleHeaderClick}
          className="md:cursor-default flex items-center justify-start md:justify-start min-h-[44px] text-base md:text-lg font-semibold text-gray-900 dark:text-dark-text md:pointer-events-none focus:outline-none focus:ring-2 focus:ring-isla-primary rounded md:focus:ring-0 transition-[color] w-full md:w-auto px-2 md:px-0"
          aria-expanded={isFiltersOpen}
          aria-label={isFiltersOpen ? t('filters.collapse') : t('filters.expand')}
        >
          <Filter size={18} className="mr-2 text-isla-primary flex-shrink-0" aria-hidden="true" />
          <span className="flex-1 text-left md:flex-none">{t('filters.title')}</span>
          {/* Chevron only visible on mobile */}
          <span className="ml-auto md:hidden flex-shrink-0">
            {isFiltersOpen ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
          </span>
        </button>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded px-3 py-2 min-h-[44px] flex items-center transition-[color]"
            aria-label={t('filters.clear')}
          >
            <X size={16} className="mr-1" aria-hidden="true" />
            <span className="hidden sm:inline">{t('filters.clear')}</span>
          </button>
        )}
      </div>

      {/* Filters content - collapsible on mobile, always open on desktop */}
      <div
        className={`overflow-hidden space-y-6 transition-all duration-500 ease-in-out md:block ${
          isFiltersOpen
            ? 'block opacity-100 max-h-[2000px] translate-y-0'
            : 'hidden opacity-0 max-h-0 -translate-y-4 md:opacity-100 md:max-h-none md:translate-y-0'
        }`}
      >
        {/* Area Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('filters.area')}</h3>
          <div className="space-y-2">
            {areas.map((areaOption) => (
              <CustomCheckbox
                key={areaOption.id}
                id={`filter-area-${areaOption.id}`}
                name={`area-${areaOption.id}`}
                checked={selectedFilters.area === areaOption.label}
                onChange={() => handleFilterChange('area', areaOption.label, areaOption.label)}
                label={areaOption.label}
                aria-label={`Filtrar por ${areaOption.label}`}
              />
            ))}
          </div>
        </div>

        {/* Type Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('filters.type')}</h3>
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
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('filters.availability')}</h3>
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
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('common.language')}</h3>
          <select
            name="language"
            value={selectedFilters.language}
            onChange={(e) => handleFilterChange('language', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
            aria-label={t('common.language')}
          >
            <option value="">{t('filters.all')}</option>
            {languages.map((language) => (
              <option key={language} value={language}>{language}</option>
            ))}
          </select>
        </div>

        {/* Year Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('filters.year')}</h3>
          <select
            name="year"
            value={selectedFilters.year}
            onChange={(e) => handleFilterChange('year', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
            aria-label={t('filters.year')}
          >
            <option value="">{t('filters.all')}</option>
            {yearRanges.map((yearRange) => (
              <option key={yearRange.value} value={yearRange.value}>{yearRange.label}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};