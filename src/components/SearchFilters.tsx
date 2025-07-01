import React from 'react';
import { Filter, X } from 'lucide-react';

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
  const areas = [
    'Gestão e Economia',
    'Tecnologia e Multimédia',
    'Turismo e Hotelaria',
    'Comunicação',
    'Multidisciplinar'
  ];

  const types = ['Livro', 'Artigo', 'Tese', 'Multimédia', 'Documento'];
  const availabilities = ['Disponível', 'Emprestado', 'Só Digital', 'Reservado'];
  const languages = ['Português', 'Inglês', 'Espanhol', 'Francês'];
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
          Filtros de Pesquisa
        </h2>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded px-2 py-1 transition-colors"
            aria-label="Limpar todos os filtros"
          >
            <X size={16} className="inline mr-1" aria-hidden="true" />
            Limpar
          </button>
        )}
      </div>

      <div className="space-y-6">
        {/* Area Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">Área do Conhecimento</h3>
          <div className="space-y-2">
            {areas.map((area) => (
              <label key={area} className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  checked={selectedFilters.area === area}
                  onChange={() => handleFilterChange('area', area)}
                  className="form-checkbox h-4 w-4 text-isla-primary focus:ring-isla-primary border-gray-300 dark:border-dark-border dark:bg-dark-bg-tertiary rounded transition-colors"
                  aria-label={`Filtrar por ${area}`}
                />
                <span className="ml-2 text-sm text-gray-600 dark:text-dark-text-secondary group-hover:text-gray-900 dark:group-hover:text-dark-text transition-colors">
                  {area}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Type Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">Tipo de Recurso</h3>
          <div className="space-y-2">
            {types.map((type) => (
              <label key={type} className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  checked={selectedFilters.type === type}
                  onChange={() => handleFilterChange('type', type)}
                  className="form-checkbox h-4 w-4 text-isla-primary focus:ring-isla-primary border-gray-300 dark:border-dark-border dark:bg-dark-bg-tertiary rounded transition-colors"
                />
                <span className="ml-2 text-sm text-gray-600 dark:text-dark-text-secondary group-hover:text-gray-900 dark:group-hover:text-dark-text transition-colors">
                  {type}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Availability Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">Disponibilidade</h3>
          <div className="space-y-2">
            {availabilities.map((availability) => (
              <label key={availability} className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  checked={selectedFilters.availability === availability}
                  onChange={() => handleFilterChange('availability', availability)}
                  className="form-checkbox h-4 w-4 text-isla-primary focus:ring-isla-primary border-gray-300 dark:border-dark-border dark:bg-dark-bg-tertiary rounded transition-colors"
                />
                <span className="ml-2 text-sm text-gray-600 dark:text-dark-text-secondary group-hover:text-gray-900 dark:group-hover:text-dark-text transition-colors">
                  {availability}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Language Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">Idioma</h3>
          <select
            value={selectedFilters.language}
            onChange={(e) => handleFilterChange('language', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
            aria-label="Selecionar idioma"
          >
            <option value="">Todos os idiomas</option>
            {languages.map((language) => (
              <option key={language} value={language}>{language}</option>
            ))}
          </select>
        </div>

        {/* Year Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-3">Ano de Publicação</h3>
          <select
            value={selectedFilters.year}
            onChange={(e) => handleFilterChange('year', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-md focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
            aria-label="Selecionar ano de publicação"
          >
            <option value="">Todos os anos</option>
            {years.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};