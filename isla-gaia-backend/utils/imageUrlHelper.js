/**
 * Image URL Helper Utilities
 * Converts stored image paths to absolute URLs for API responses
 */

/**
 * Converts a stored image path to an absolute URL
 * Uses environment variables for flexibility across dev/prod
 * Falls back to localhost:3000 if BACKEND_URL not set
 *
 * @param {string} imagePath - The stored image path (e.g., '/uploads/profiles/1/profile.webp')
 * @param {string} [backendUrl] - Optional backend URL (uses BACKEND_URL env var if not provided)
 * @returns {string|null} The absolute image URL or null if imagePath is null/empty
 *
 * @example
 * // Returns: http://localhost:3000/uploads/profiles/1/profile.webp
 * convertImagePathToUrl('/uploads/profiles/1/profile.webp');
 *
 * @example
 * // Returns: https://api.example.com/uploads/books/1/1-1.webp
 * convertImagePathToUrl('/uploads/books/1/1-1.webp', 'https://api.example.com');
 */
function convertImagePathToUrl(imagePath, backendUrl = null) {
    if (!imagePath || typeof imagePath !== 'string') {
        return null;
    }

    // If imagePath already includes a protocol, it's already a full URL
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }

    // Use provided backendUrl or environment variable or default
    const baseUrl = backendUrl || process.env.BACKEND_URL || 'http://localhost:3000';

    // Ensure path starts with /
    const normalizedPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;

    return `${baseUrl}${normalizedPath}`;
}

/**
 * Converts a stored image path to an absolute URL using req object
 * Automatically detects the backend host from the request
 *
 * @param {string} imagePath - The stored image path
 * @param {Object} req - Express request object (used to get host)
 * @returns {string|null} The absolute image URL or null if imagePath is null/empty
 *
 * @example
 * // In a route handler
 * const imageUrl = convertImagePathToUrlFromRequest('/uploads/profiles/1/profile.webp', req);
 */
function convertImagePathToUrlFromRequest(imagePath, req) {
    if (!imagePath || typeof imagePath !== 'string') {
        return null;
    }

    // If imagePath already includes a protocol, it's already a full URL
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }

    // Build base URL from request
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    // Ensure path starts with /
    const normalizedPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;

    return `${baseUrl}${normalizedPath}`;
}

module.exports = {
    convertImagePathToUrl,
    convertImagePathToUrlFromRequest
};
