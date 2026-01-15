/**
 * API fetch wrapper that automatically includes credentials (cookies)
 * Replaces the need for localStorage token management
 *
 * Usage:
 * ```
 * const response = await apiFetch('/api/endpoint', { method: 'POST', body: ... })
 * ```
 */

export interface ApiFetchOptions extends RequestInit {
  body?: any;
}

/**
 * Wrapper around fetch that automatically includes credentials for cookie-based auth
 * Converts JSON body objects to strings automatically
 *
 * @param url - API endpoint URL (relative or absolute)
 * @param options - Fetch options (body can be an object, will be JSON stringified)
 * @returns Promise<Response> - Fetch response
 */
export const apiFetch = (url: string, options: ApiFetchOptions = {}): Promise<Response> => {
  const fetchOptions: RequestInit = {
    ...options,
    credentials: 'include' // Always include cookies for auth
  };

  // Convert body object to JSON string if needed
  if (fetchOptions.body && typeof fetchOptions.body === 'object') {
    fetchOptions.body = JSON.stringify(fetchOptions.body);
  }

  // Ensure Content-Type is set for JSON
  if (fetchOptions.body && !fetchOptions.headers) {
    fetchOptions.headers = { 'Content-Type': 'application/json' };
  } else if (fetchOptions.body && fetchOptions.headers instanceof Headers) {
    fetchOptions.headers.set('Content-Type', 'application/json');
  } else if (fetchOptions.body && typeof fetchOptions.headers === 'object') {
    fetchOptions.headers = {
      'Content-Type': 'application/json',
      ...fetchOptions.headers
    };
  }

  return fetch(url, fetchOptions).catch((error) => {
    // Network errors are logged, but 401/403 responses are normal when not authenticated
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      // Network error - could be CORS or connection issue
      console.debug('[API] Network error (might be CORS or offline):', url);
    }
    throw error;
  });
};

/**
 * Convenience method for GET requests
 */
export const apiGet = (url: string, options?: RequestInit) => {
  return apiFetch(url, { ...options, method: 'GET' });
};

/**
 * Convenience method for POST requests
 */
export const apiPost = (url: string, body?: any, options?: RequestInit) => {
  return apiFetch(url, { ...options, method: 'POST', body });
};

/**
 * Convenience method for PUT requests
 */
export const apiPut = (url: string, body?: any, options?: RequestInit) => {
  return apiFetch(url, { ...options, method: 'PUT', body });
};

/**
 * Convenience method for PATCH requests
 */
export const apiPatch = (url: string, body?: any, options?: RequestInit) => {
  return apiFetch(url, { ...options, method: 'PATCH', body });
};

/**
 * Convenience method for DELETE requests
 */
export const apiDelete = (url: string, options?: RequestInit) => {
  return apiFetch(url, { ...options, method: 'DELETE' });
};
