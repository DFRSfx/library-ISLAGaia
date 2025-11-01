import React, { useEffect, useMemo, useState } from 'react';
import { Filter, X, ChevronDown, ChevronUp } from 'lucide-react';
import { CustomCheckbox } from './CustomCheckbox';
import { useLanguage } from '../contexts/LanguageContext';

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
}

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  selectedFilters,
  setSelectedFilters,
  announce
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
  const [hasFetchedCategories, setHasFetchedCategories] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/categories`);

        if (!response.ok) {
          throw new Error(`Failed to fetch categories: ${response.status}`);
        }

        const data = await response.json();
        const rawCategories = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];

        const uniqueCategories: CategoryOption[] = [];
        const seenLabels = new Set<string>();

        for (const category of rawCategories) {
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
          setHasFetchedCategories(true);
          return;
        }
      } catch (error) {
        console.error('Failed to load categories:', error);
      }

      setAreas(fallbackAreas);
      setHasFetchedCategories(false);
    };

    fetchCategories();
  }, [API_BASE_URL, fallbackAreas]);

  useEffect(() => {
    if (!hasFetchedCategories) {
      setAreas(fallbackAreas);
    }
  }, [fallbackAreas, hasFetchedCategories]);

  const types = [t('type.book'), t('type.article'), t('type.thesis'), 'Multimédia', t('type.document')];
  const availabilities = [t('common.available'), t('common.borrowed'), t('common.digitalOnly'), t('common.reserved')];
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

  const toggleFilters = () => {
    setIsFiltersOpen(!isFiltersOpen);
    announce(isFiltersOpen ? t('filters.collapsed') : t('filters.expanded'));
  };

  const handleHeaderClick = (e: React.MouseEvent) => {
    // Only toggle on mobile (screen width < 768px)
    if (window.innerWidth < 768) {
      toggleFilters();
    }
  };

  return (
    <div className="filters-container bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
      {/* Header - always visible */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={handleHeaderClick}
          className="md:cursor-default flex items-center justify-center md:justify-start min-h-[44px] text-lg font-semibold text-gray-900 dark:text-dark-text md:pointer-events-none focus:outline-none focus:ring-2 focus:ring-isla-primary rounded md:focus:ring-0 transition-[color] w-full md:w-auto -ml-2 pl-2 md:ml-0 md:pl-0"
          aria-expanded={isFiltersOpen}
          aria-label={isFiltersOpen ? t('filters.collapse') : t('filters.expand')}
        >
          <Filter size={20} className="mr-2 text-isla-primary" aria-hidden="true" />
          {t('filters.title')}
          {/* Chevron only visible on mobile */}
          <span className="ml-2 md:hidden">
            {isFiltersOpen ? <ChevronUp size={20} aria-hidden="true" /> : <ChevronDown size={20} aria-hidden="true" />}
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
        className={`space-y-6 transition-all duration-300 ease-in-out md:block ${
          isFiltersOpen
            ? 'block opacity-100 max-h-[2000px]'
            : 'hidden opacity-0 max-h-0 md:opacity-100 md:max-h-none'
        }`}
      >
        {/* Area Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('filters.area')}</h3>
          <div className="space-y-2">
            {areas.map((areaOption) => (
              <CustomCheckbox
                key={areaOption.id}
                checked={selectedFilters.area === areaOption.id}
                onChange={() => handleFilterChange('area', areaOption.id, areaOption.label)}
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