export const ISLA_PRIMARY_COLOR = '#c7072c';

export const BOOK_CONDITIONS = {
  NOVO: 'novo',
  BOM: 'bom',
  ACEITAVEL: 'aceitavel',
  DANIFICADO: 'danificado',
  PERDIDO: 'perdido',
} as const;

export const CONDITION_STYLES = {
  [BOOK_CONDITIONS.NOVO]: {
    icon: '✨',
    textColor: 'text-emerald-700 dark:text-emerald-300',
    bgColor: 'bg-emerald-50 dark:bg-emerald-900/20',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
  },
  [BOOK_CONDITIONS.BOM]: {
    icon: '✓',
    textColor: 'text-blue-700 dark:text-blue-300',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    borderColor: 'border-blue-200 dark:border-blue-800',
  },
  [BOOK_CONDITIONS.ACEITAVEL]: {
    icon: '≈',
    textColor: 'text-amber-700 dark:text-amber-300',
    bgColor: 'bg-amber-50 dark:bg-amber-900/20',
    borderColor: 'border-amber-200 dark:border-amber-800',
  },
  [BOOK_CONDITIONS.DANIFICADO]: {
    icon: '⚠',
    textColor: 'text-red-700 dark:text-red-300',
    bgColor: 'bg-red-50 dark:bg-red-900/20',
    borderColor: 'border-red-200 dark:border-red-800',
  },
  [BOOK_CONDITIONS.PERDIDO]: {
    icon: '✕',
    textColor: 'text-gray-500 dark:text-gray-400',
    bgColor: 'bg-gray-100 dark:bg-gray-800/30',
    borderColor: 'border-gray-200 dark:border-gray-700',
  },
} as const;

export const BOOK_TYPE_KEYS = {
  BOOK: 'book',
  ARTICLE: 'article',
  THESIS: 'thesis',
  EBOOK: 'ebook',
} as const;

export const IMAGE_CAROUSEL_CONFIG = {
  HISTORY_LIMIT: 10,
  ASPECT_RATIO: '2/3',
  MAX_WIDTH: '340px',
} as const;
