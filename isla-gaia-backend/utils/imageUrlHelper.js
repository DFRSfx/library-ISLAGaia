/**
 * Image URL Helper Utilities
 * Converts stored image paths to absolute URLs for API responses
 * Supports Cloudflare R2 public URL / CDN when configured.
 */

/**
 * Converts a stored image path to an absolute URL
 * Prioritizes Cloudflare R2 public URL if configured.
 * Uses environment variables for flexibility across dev/prod
 * Falls back to localhost:3000 if BACKEND_URL not set
 *
 * @param {string} imagePath - The stored image path (e.g., '/uploads/profiles/1/profile.webp')
 * @param {string} [backendUrl] - Optional backend URL (uses BACKEND_URL env var if not provided)
 * @returns {string|null} The absolute image URL or null if imagePath is null/empty
 */
function convertImagePathToUrl(imagePath, backendUrl = null) {
    if (!imagePath || typeof imagePath !== 'string') {
        return null;
    }

    // If imagePath already includes a protocol, it's already a full URL
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('//')) {
        return imagePath;
    }

    // Ensure path starts with /
    const normalizedPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;

    // If Cloudflare R2 public URL is configured and path is inside /uploads, use R2 URL
    const r2PublicUrl = process.env.R2_PUBLIC_URL ? process.env.R2_PUBLIC_URL.replace(/\/+$/, '') : '';
    if (r2PublicUrl && normalizedPath.startsWith('/uploads')) {
        return `${r2PublicUrl}${normalizedPath}`;
    }

    // Use provided backendUrl or environment variable or default
    const baseUrl = (backendUrl || process.env.BACKEND_URL || 'http://localhost:3000').replace(/\/+$/, '');

    return `${baseUrl}${normalizedPath}`;
}

/**
 * Converts a stored image path to an absolute URL using req object
 * Automatically detects the backend host from the request
 * Prioritizes Cloudflare R2 public URL if configured.
 *
 * @param {string} imagePath - The stored image path
 * @param {Object} req - Express request object (used to get host)
 * @returns {string|null} The absolute image URL or null if imagePath is null/empty
 */
function convertImagePathToUrlFromRequest(imagePath, req) {
    if (!imagePath || typeof imagePath !== 'string') {
        return null;
    }

    // If imagePath already includes a protocol, it's already a full URL
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('//')) {
        return imagePath;
    }

    // Ensure path starts with /
    const normalizedPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;

    // If Cloudflare R2 public URL is configured and path is inside /uploads, use R2 URL
    const r2PublicUrl = process.env.R2_PUBLIC_URL ? process.env.R2_PUBLIC_URL.replace(/\/+$/, '') : '';
    if (r2PublicUrl && normalizedPath.startsWith('/uploads')) {
        return `${r2PublicUrl}${normalizedPath}`;
    }

    // Build base URL from request
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    const host = req ? (req.get('host') || 'localhost:3000') : 'localhost:3000';
    const baseUrl = `${protocol}://${host}`.replace(/\/+$/, '');

    return `${baseUrl}${normalizedPath}`;
}

module.exports = {
    convertImagePathToUrl,
    convertImagePathToUrlFromRequest
};
