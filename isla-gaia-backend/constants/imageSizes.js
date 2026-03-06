/**
 * Image Size Constants
 * Defines standard image dimensions for responsive images
 * Used for WebP conversion and optimization
 */

const IMAGE_SIZES = {
    // Book cover images
    BOOK_COVER: {
        // Thumbnail for lists and grids
        THUMBNAIL: {
            width: 144,  // old values 200
            height: 207, // old values 288
            fit: 'cover',
            position: 'top',
            suffix: '-thumb'
        },
        // Detail view for book pages
        DETAIL: {
            width: 694,
            height: 1000,
            fit: 'cover',
            position: 'top',
            suffix: '-detail'
        },
        // Master/original (no resize, just WebP conversion)
        MASTER: {
            suffix: '' // No suffix for master
        }
    },

    // User profile images
    PROFILE: {
        THUMBNAIL: {
            width: 100,
            height: 100,
            fit: 'cover',
            position: 'center',
            suffix: '-thumb'
        },
        FULL: {
            width: 400,
            height: 400,
            fit: 'cover',
            position: 'center',
            suffix: '' // No suffix for full size
        }
    }
};

// WebP quality settings
const WEBP_QUALITY = {
    HIGH: 90,      // For master/detail images
    MEDIUM: 80,    // For thumbnails
    LOW: 70        // For very small previews
};

module.exports = {
    IMAGE_SIZES,
    WEBP_QUALITY
};
