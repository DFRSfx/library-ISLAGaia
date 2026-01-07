/**
 * Settings Helper Module
 * Provides convenient access to service parameters from the global_settings cache
 * All functions return default values if settings are not available
 */

const settingsCache = require('../services/settingsCache');

/**
 * Get loan duration in days
 * @returns {number} Duration in days (default: 15)
 */
const getLoanDurationDays = () => {
    const value = settingsCache.get('loan_duration_days');
    return value ? parseInt(value, 10) : 15;
};

/**
 * Get maximum number of renewals allowed per loan
 * @returns {number} Maximum renewals (default: 3)
 */
const getMaxRenewals = () => {
    const value = settingsCache.get('max_renewals');
    return value ? parseInt(value, 10) : 3;
};

/**
 * Get maximum number of books a user can have simultaneously
 * @returns {number} Maximum books (default: 5)
 */
const getMaxBooksPerUser = () => {
    const value = settingsCache.get('max_books_per_user');
    return value ? parseInt(value, 10) : 5;
};

/**
 * Get reservation expiry time in hours
 * @returns {number} Hours until reservation expires (default: 48)
 */
const getReservationExpiryHours = () => {
    const value = settingsCache.get('reservation_expiry_hours');
    return value ? parseInt(value, 10) : 48;
};

/**
 * Get fine per day in euros
 * @returns {number} Fine amount per day (default: 0.50)
 */
const getFinePerDay = () => {
    const value = settingsCache.get('fine_per_day');
    return value ? parseFloat(value) : 0.50;
};

/**
 * Get service email for notifications
 * @returns {string} Email address (default: null)
 */
const getServiceEmail = () => {
    return settingsCache.get('service_email') || null;
};

/**
 * Get number of days before loan deadline to start sending reminders
 * @returns {number} Days before deadline (default: 3)
 */
const getDaysBeforeDeadlineReminder = () => {
    const value = settingsCache.get('days_before_deadline_reminder');
    return value ? parseInt(value, 10) : 3;
};

/**
 * Get whether to send loan deadline reminders
 * @returns {boolean} Enable deadline reminders (default: true)
 */
const isLoanDeadlineReminderEnabled = () => {
    const value = settingsCache.get('loan_deadline_reminder_enabled');
    return value === null || value === undefined || value === 'true' || value === true;
};

module.exports = {
    getLoanDurationDays,
    getMaxRenewals,
    getMaxBooksPerUser,
    getReservationExpiryHours,
    getFinePerDay,
    getServiceEmail,
    getDaysBeforeDeadlineReminder,
    isLoanDeadlineReminderEnabled
};
