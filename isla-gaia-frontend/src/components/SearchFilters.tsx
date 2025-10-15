import React from 'react';
import { Filter, X } from 'lucide-react';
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

  const areas = [
    t('nav.management'),
    t('nav.technology'),
    t('nav.tourism'),
    t('nav.communication'),
    'Multidisciplinar'
  ];

  const types = [t('type.book'), t('type.article'), t('type.thesis'), 'Multimédia', t('type.document')];
  const availabilities = [t('availability.available'), t('availability.borrowed'), t('availability.digital'), t('availability.reserved')];
  const languages = [t('language.portuguese'), t('language.english'), t('language.spanish'), t('language.french')];
  const years = ['2024', '2023', '2022', '2021', '2020'];

  const handleFilterChange = (filterType: string, value: string) => {
    const newFilters = {
      ...selectedFilters,
      [filterType]: selectedFilters[filterType as keyof typeof selectedFilters] === value ? '' : value
    };
    setSelectedFilters(newFilters);

    if (value) {
      announce(`Filtro aplicado: ${value}`);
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

  return (
    <div className="filters-container bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text flex items-center">
          <Filter size={20} className="mr-2 text-isla-primary" aria-hidden="true" />
          {t('filters.title')}
        </h2>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded px-2 py-1 transition-colors"
            aria-label={t('filters.clear')}
          >
            <X size={16} className="inline mr-1" aria-hidden="true" />
            {t('filters.clear')}
          </button>
        )}
      </div>

      <div className="space-y-6">
        {/* Area Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('filters.area')}</h3>
          <div className="space-y-2">
            {areas.map((area) => (
              <CustomCheckbox
                key={area}
                checked={selectedFilters.area === area}
                onChange={() => handleFilterChange('area', area)}
                label={area}
                aria-label={`Filtrar por ${area}`}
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
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">{t('filters.language')}</h3>
          <select
            value={selectedFilters.language}
            onChange={(e) => handleFilterChange('language', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
            aria-label={t('filters.language')}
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
            {years.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};