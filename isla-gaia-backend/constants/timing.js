/**
 * Timing Constants
 * Centralized time values used across the application
 * All values in milliseconds for consistency
 */

/**
 * Converts time string format (e.g., '15m', '7d') to milliseconds
 * Supports: s (seconds), m (minutes), h (hours), d (days)
 * @param {string} timeStr - Time string (e.g., '15m', '2h', '7d')
 * @returns {number} Time in milliseconds
 */
function parseTimeToMs(timeStr) {
    if (typeof timeStr === 'number') return timeStr;
    if (!timeStr) return 0;

    const match = timeStr.match(/^(\d+)([smhd])$/);
    if (!match) {
        console.warn(`Invalid time format: ${timeStr}, defaulting to 0`);
        return 0;
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    const multipliers = {
        's': 1000,           // seconds
        'm': 60 * 1000,      // minutes
        'h': 60 * 60 * 1000, // hours
        'd': 24 * 60 * 60 * 1000 // days
    };

    return value * multipliers[unit];
}

// JWT Token Expiration Times
// Read from environment variables, with fallbacks
const JWT_TOKEN_EXPIRES_MS = parseTimeToMs(process.env.JWT_EXPIRES_IN) || 15 * 60 * 1000; // 15 minutes default
const JWT_REFRESH_TOKEN_EXPIRES_MS = parseTimeToMs(process.env.JWT_REFRESH_EXPIRES_IN) || 7 * 24 * 60 * 60 * 1000; // 7 days default

// Notification Timing Windows
const NOTIFICATION_WINDOWS = {
    // 48-hour reminder window (±1 hour for safety margin)
    REMINDER_48H_MIN_HOURS: 47,
    REMINDER_48H_MAX_HOURS: 49,

    // 72-hour advance notice window
    REMINDER_72H_MIN_HOURS: 71,
    REMINDER_72H_MAX_HOURS: 73,

    // Due date approaching (3+ days before)
    DUE_DATE_APPROACHING_DAYS: 3
};

// Fine Processing Intervals
const FINE_PROCESSING = {
    // How often to check for overdue loans (daily at midnight)
    CHECK_INTERVAL_MS: 24 * 60 * 60 * 1000, // 24 hours

    // Grace period before applying fines (e.g., 1 day)
    GRACE_PERIOD_DAYS: 0 // No grace period currently
};

// File Upload Limits
const UPLOAD_LIMITS = {
    // Maximum file sizes in bytes
    MAX_PROFILE_IMAGE_SIZE_BYTES: 5 * 1024 * 1024,  // 5 MB
    MAX_BOOK_IMAGE_SIZE_BYTES: 10 * 1024 * 1024,    // 10 MB

    // Maximum file sizes in MB (for display)
    MAX_PROFILE_IMAGE_SIZE_MB: 5,
    MAX_BOOK_IMAGE_SIZE_MB: 10
};

module.exports = {
    parseTimeToMs,
    JWT_TOKEN_EXPIRES_MS,
    JWT_REFRESH_TOKEN_EXPIRES_MS,
    NOTIFICATION_WINDOWS,
    FINE_PROCESSING,
    UPLOAD_LIMITS
};
