/**
 * API Service
 *
 * Centralized API configuration and helpers for frontend-backend communication
 */

// API base URL from environment variable or relative /api default (ideal for unified deployment)
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Module-level language tracking for Accept-Language header
let _currentLanguage = 'pt';

// Initialize from cookie on module load (browser environment only)
if (typeof document !== 'undefined') {
  const match = document.cookie.match(/(^| )userLanguage=([^;]+)/);
  if (match && ['pt', 'en', 'fr', 'es'].includes(match[2])) {
    _currentLanguage = match[2];
  }
}

/**
 * Update the language used in Accept-Language header for all API requests.
 * Call this whenever the user's language preference changes.
 */
export const setApiLanguage = (lang: string): void => {
  _currentLanguage = lang;
};

/**
 * API Configuration
 */
export const API_CONFIG = {
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
};

/**
 * Generic fetch wrapper with error handling
 */
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_CONFIG.baseURL}${endpoint}`;

  const config: RequestInit = {
    ...options,
    credentials: 'include', // Include cookies in requests
    headers: {
      ...API_CONFIG.headers,
      'Accept-Language': _currentLanguage,
      ...options.headers, // Allow per-call override
    },
  };

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        error: 'Network error',
      }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

/**
 * API Methods
 */
export const api = {
  /**
   * GET request
   */
  get: <T>(endpoint: string, options?: RequestInit): Promise<T> => {
    return apiFetch<T>(endpoint, {
      ...options,
      method: 'GET',
    });
  },

  /**
   * POST request
   */
  post: <T>(endpoint: string, data?: unknown, options?: RequestInit): Promise<T> => {
    return apiFetch<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  /**
   * PUT request
   */
  put: <T>(endpoint: string, data?: unknown, options?: RequestInit): Promise<T> => {
    return apiFetch<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  /**
   * DELETE request
   */
  delete: <T>(endpoint: string, options?: RequestInit): Promise<T> => {
    return apiFetch<T>(endpoint, {
      ...options,
      method: 'DELETE',
    });
  },
};

/**
 * Language API
 */
export const languageApi = {
  /**
   * Set user's preferred language via cookie
   */
  setLanguage: (language: string): Promise<{ success: boolean; language: string }> => {
    return api.post('/language', { language });
  },
};

/**
 * Helper to get cookie value
 */
export function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? match[2] : null;
}

/**
 * Helper to set cookie value
 */
export function setCookie(name: string, value: string, days: number = 365): void {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
}

export default api;
