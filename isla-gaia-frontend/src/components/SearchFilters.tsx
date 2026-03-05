import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, X, ChevronLeft, Check } from 'lucide-react';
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
  const { t, language } = useLanguage();
  const navigate = useNavigate();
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

  const fetchCategories = useCallback(async () => {
    try {
      const data = await api.get<any>(`/categories?lang=${language}`);
      const rawCategories = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      const uniqueCategories: CategoryOption[] = [];
      const seenLabels = new Set<string>();

      for (const category of rawCategories) {
        const label = (category?.nome || category?.name || '').trim();
        if (!label || seenLabels.has(label)) continue;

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
    setAreas(fallbackAreas);
  }, [fallbackAreas, language]);

  useLanguageRefetch(fetchCategories);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchCategories();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [fetchCategories]);

  const types = [t('type.book'), t('type.article'), t('type.thesis'), 'Multimédia', t('type.document')];

  const availabilities = useMemo(() => {
    const baseAvailabilities = [t('common.available'), t('common.borrowed')];
    if (user) {
      baseAvailabilities.push(t('common.reserved'));
    }
    return baseAvailabilities;
  }, [user, t]);

  const languageOptions = useMemo(() => {
    const options = [
      { value: t('language.portuguese'), label: t('language.portuguese'), icon: <img src="/images/flags/pt.svg" alt="PT" className="w-5 h-5 rounded" width="20" height="20" /> },
      { value: t('language.english'), label: t('language.english'), icon: <img src="/images/flags/en.svg" alt="EN" className="w-5 h-5 rounded" width="20" height="20" /> },
      { value: t('language.spanish'), label: t('language.spanish'), icon: <img src="/images/flags/es.svg" alt="ES" className="w-5 h-5 rounded" width="20" height="20" /> },
      { value: t('language.french'), label: t('language.french'), icon: <img src="/images/flags/fr.svg" alt="FR" className="w-5 h-5 rounded" width="20" height="20" /> }
    ];
    return [{ value: '', label: t('filters.all') }, ...options];
  }, [t]);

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

  const yearOptions = useMemo(() => {
    return [{ value: '', label: t('filters.all') }, ...yearRanges];
  }, [yearRanges, t]);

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
    setSelectedFilters({ area: '', type: '', availability: '', language: '', year: '' });
    announce('Todos os filtros foram limpos');
    navigate('/');
  };

  const hasActiveFilters = Object.values(selectedFilters).some(filter => filter !== '');
  const activeFilterCount = Object.values(selectedFilters).filter(filter => filter !== '').length;

  // Prevent scrolling on the body when mobile filter drawer is open
  useEffect(() => {
    if (isFiltersOpen && window.innerWidth < 1024) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isFiltersOpen]);

  return (
    <>
      {/* ======================================================================
          MOBILE TRIGGER BUTTON (Visible only on < 1024px)
          ====================================================================== */}
      <button
        onClick={() => setIsFiltersOpen(true)}
        className="lg:hidden w-full flex items-center justify-between bg-white dark:bg-dark-bg-secondary border border-gray-200 dark:border-dark-border rounded-xl px-4 py-3.5 text-gray-900 dark:text-dark-text shadow-sm focus:outline-none focus:ring-2 focus:ring-isla-primary active:scale-[0.98] transition-all mb-4"
        aria-expanded={isFiltersOpen}
        aria-label="Abrir filtros"
      >
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-md bg-isla-primary/10 dark:bg-isla-primary/20 text-isla-primary">
            <Filter size={18} />
          </div>
          <span className="font-semibold text-[15px]">{t('filters.title')}</span>
          
          {activeFilterCount > 0 && (
            <span className="bg-isla-primary text-white text-xs font-bold px-2 py-0.5 rounded-full ml-1 animate-in zoom-in">
              {activeFilterCount}
            </span>
          )}
        </div>
        <ChevronLeft size={20} className="text-gray-400 dark:text-gray-500" />
      </button>

      {/* ======================================================================
          MOBILE OVERLAY BACKDROP
          ====================================================================== */}
      {isFiltersOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] lg:hidden transition-opacity duration-300"
          onClick={() => setIsFiltersOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ======================================================================
          MAIN FILTERS CONTAINER: Mobile Drawer OR Desktop Sidebar
          ====================================================================== */}
      <div
        className={`
          /* MOBILE DRAWER STYLES */
          fixed inset-y-0 right-0 w-[85vw] max-w-sm bg-gray-50 dark:bg-dark-bg-secondary shadow-2xl z-[10000] flex flex-col transform transition-transform duration-300 ease-in-out
          ${isFiltersOpen ? 'translate-x-0' : 'translate-x-full'}
          
          /* DESKTOP SIDEBAR STYLES (Overrides mobile drawer behavior) */
          lg:relative lg:inset-auto lg:translate-x-0 lg:w-full lg:max-w-none lg:bg-white lg:dark:bg-dark-bg-secondary lg:shadow-sm lg:border lg:border-gray-200 lg:dark:border-dark-border lg:rounded-lg lg:z-auto lg:transition-none lg:block lg:overflow-hidden
        `}
      >
        {/* === MOBILE DRAWER HEADER === (Hidden on Desktop) */}
        <div className="flex lg:hidden items-center justify-between p-5 bg-white dark:bg-dark-bg-tertiary border-b border-gray-200 dark:border-dark-border shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-isla-primary/10 text-isla-primary dark:bg-isla-primary/20">
              <Filter size={20} />
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text tracking-tight">{t('filters.title')}</h2>
          </div>
          <button
            onClick={() => setIsFiltersOpen(false)}
            className="p-2 -mr-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark-bg-secondary rounded-full transition-colors"
            aria-label="Fechar filtros"
          >
            <X size={24} />
          </button>
        </div>

        {/* === ORIGINAL DESKTOP HEADER === (Hidden on Mobile) */}
        <div className="hidden lg:block bg-none border-0 p-6 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center justify-start min-h-[44px] text-lg font-semibold text-gray-900 dark:text-dark-text">
              <div className="p-1.5 rounded-md bg-isla-primary/10 dark:bg-isla-primary/20 mr-2.5 flex-shrink-0">
                <Filter size={18} className="text-isla-primary" aria-hidden="true" />
              </div>
              <span className="tracking-tight">{t('filters.title')}</span>
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-xs font-medium text-isla-primary hover:text-white dark:hover:text-white bg-isla-primary/10 hover:bg-isla-primary dark:bg-isla-primary/20 dark:hover:bg-isla-primary focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-1 rounded-md px-3 py-2 min-h-[44px] min-w-[44px] flex items-center justify-center transition-all duration-200 ease-in-out shadow-sm hover:shadow-md hover:-translate-y-px active:scale-95 active:translate-y-0"
                aria-label={t('filters.clear')}
              >
                <X size={16} className="mr-1.5 flex-shrink-0" aria-hidden="true" />
                <span className="uppercase tracking-wide">{t('filters.clear')}</span>
              </button>
            )}
          </div>
        </div>

        {/* === FILTERS CONTENT === */}
        <div className="flex-1 overflow-y-auto p-5 space-y-8 lg:p-6 lg:pt-0 lg:space-y-6 lg:overflow-visible">
          
          {/* Area Filter */}
          <div>
            <h3 className="text-xs font-semibold lg:font-semibold lg:text-gray-600 uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center">
              <span className="hidden lg:block w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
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
            <h3 className="text-xs font-semibold lg:font-semibold lg:text-gray-600 uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center">
              <span className="hidden lg:block w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
              {t('filters.type')}
            </h3>
            <div className="space-y-3 lg:space-y-2">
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
            <h3 className="text-xs font-semibold lg:font-semibold lg:text-gray-600 uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center">
              <span className="hidden lg:block w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
              {t('filters.availability')}
            </h3>
            <div className="space-y-3 lg:space-y-2">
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
            <h3 className="text-xs font-semibold lg:font-semibold lg:text-gray-600 uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center">
              <span className="hidden lg:block w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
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
            <h3 className="text-xs font-semibold lg:font-semibold lg:text-gray-600 uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center">
              <span className="hidden lg:block w-1 h-4 bg-isla-primary rounded-full mr-2"></span>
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

        {/* === MOBILE DRAWER FOOTER === (Hidden on Desktop) */}
       <div className="flex lg:hidden p-4 bg-white dark:bg-dark-bg-tertiary border-t border-gray-200 dark:border-dark-border shrink-0 gap-3">
          <button
            onClick={clearAllFilters}
            disabled={!hasActiveFilters}
            className="flex-[0.9] flex items-center justify-center px-2 py-3.5 bg-gray-100 hover:bg-red-50 dark:bg-dark-bg-secondary dark:hover:bg-red-950/40 text-gray-700 hover:text-red-600 dark:text-gray-300 dark:hover:text-red-400 border border-transparent hover:border-red-200 dark:hover:border-red-800/50 rounded-xl text-[13px] sm:text-sm font-bold transition-all duration-200 ease-in-out active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
          >
            <span className="whitespace-nowrap truncate">
              {t('filters.clear') || 'Limpar'}
            </span>
          </button>
          <button
            onClick={() => setIsFiltersOpen(false)}
            className="flex-[1.1] flex justify-center items-center gap-1.5 px-3 py-3.5 bg-isla-primary text-white hover:bg-isla-primary-dark rounded-xl text-sm sm:text-base font-bold transition-colors shadow-md active:scale-[0.98] overflow-hidden"
          >
            <Check size={18} className="flex-shrink-0" />
            <span className="whitespace-nowrap truncate">Ver Resultados</span>
          </button>
        </div>

      </div>
    </>
  );
};