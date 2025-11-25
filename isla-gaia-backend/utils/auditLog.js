const db = require('../config/database');

/**
 * Registers an action in the audit log system for security, compliance, and monitoring purposes.
 * Creates a permanent record of user actions and system events in the audit_log database table.
 * This function is designed to be non-blocking and fail-safe - if logging fails, it will not
 * interrupt the main operation that triggered the audit entry.
 *
 * @async
 * @function logAudit
 * @param {number|null} userId - The ID of the user who performed the action.
 *                                Use null for system-initiated actions (e.g., automated processes, scheduled tasks).
 *                                When null, logs will show 'SYSTEM' as the actor.
 * @param {string} action - The type of action performed. Common values include:
 *                          - Authentication: 'LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'PASSWORD_RESET'
 *                          - CRUD operations: 'CREATE', 'READ', 'UPDATE', 'DELETE'
 *                          - Library operations: 'BORROW', 'RETURN', 'RESERVE', 'CANCEL_RESERVATION'
 *                          - Admin operations: 'SUSPEND_USER', 'ACTIVATE_USER', 'GRANT_PERMISSION'
 * @param {string|null} [targetType=null] - The type of entity that was affected by the action.
 *                                          Common values include:
 *                                          - 'USER' - User account modifications
 *                                          - 'BOOK' - Book/resource modifications
 *                                          - 'LOAN' - Loan transactions
 *                                          - 'RESERVATION' - Reservation actions
 *                                          - 'CATEGORY' - Category management
 *                                          - 'AUTHOR' - Author management
 *                                          Use null for actions without a specific target entity.
 * @param {number|null} [targetId=null] - The database ID of the specific entity that was affected.
 *                                         For example, the book ID, user ID, or loan ID.
 *                                         Use null if the action doesn't target a specific entity.
 * @param {Object|null} [meta=null] - Additional metadata about the action as a plain JavaScript object.
 *                                    This will be serialized to JSON before storage.
 *                                    Useful for storing context like:
 *                                    - IP address: { ip: '192.168.1.1' }
 *                                    - Changed fields: { changes: { email: 'old@new.com' } }
 *                                    - Error details: { error: 'Invalid credentials' }
 *                                    - Request details: { endpoint: '/api/books', method: 'POST' }
 *
 * @returns {Promise<void>} Resolves when the audit log has been written (or when error is caught).
 *                          Does not return any value. Errors are caught and logged but not thrown.
 *
 * @throws {Error} Never throws - all errors are caught internally to ensure non-blocking behavior
 *
 * @sideEffects
 * - Inserts a new row into the audit_log database table
 * - Logs a formatted message to console for immediate visibility: "[AUDIT] User {userId} - {action} {targetType} {targetId}"
 * - On error, logs error message to console.error but does not propagate the error
 * - Serializes meta object to JSON string for database storage
 *
 * @example
 * // Log a successful user login
 * await logAudit(123, 'LOGIN', 'USER', 123, {
 *   ip: '192.168.1.100',
 *   userAgent: 'Mozilla/5.0...'
 * });
 *
 * @example
 * // Log a book creation by an admin
 * await logAudit(456, 'CREATE', 'BOOK', 789, {
 *   title: 'New Book Title',
 *   isbn: '978-1234567890'
 * });
 *
 * @example
 * // Log a failed login attempt (no user ID yet)
 * await logAudit(null, 'LOGIN_FAILED', 'USER', null, {
 *   email: 'attempted@email.com',
 *   ip: '192.168.1.100',
 *   reason: 'Invalid password'
 * });
 *
 * @example
 * // Log a system-initiated automated task
 * await logAudit(null, 'CLEANUP', 'RESERVATION', null, {
 *   deletedCount: 15,
 *   reason: 'Expired reservations cleanup'
 * });
 *
 * @example
 * // Log a book deletion with details of what was deleted
 * await logAudit(789, 'DELETE', 'BOOK', 456, {
 *   title: 'Deleted Book',
 *   deletedBy: 'admin@library.com',
 *   reason: 'Duplicate entry'
 * });
 *
 * @remarks
 * - This function uses prepared statements to prevent SQL injection
 * - The function is fail-safe: if the audit log write fails, it will NOT affect the main operation
 * - All errors are caught and logged to console.error but not propagated
 * - The meta parameter should contain only JSON-serializable data (no functions, circular references, etc.)
 * - Audit logs are permanent records and should be retained per organizational compliance policies
 * - Consider database storage limits when storing large meta objects
 *
*/
async function logAudit(userId, action, targetType = null, targetId = null, meta = null) {
    try {
        const metaJson = meta ? JSON.stringify(meta) : null;

        await db.query(`
            INSERT INTO audit_log (user_id, action, target_type, target_id, meta)
            VALUES (?, ?, ?, ?, ?)
        `, [userId, action, targetType, targetId, metaJson]);

        console.log(`[AUDIT] User ${userId || 'SYSTEM'} - ${action} ${targetType || ''} ${targetId || ''}`);
    } catch (error) {
        // Não falhar a operação se o log falhar, apenas registar o erro
        console.error('Failed to write audit log:', error);
    }
}

module.exports = { logAudit };
