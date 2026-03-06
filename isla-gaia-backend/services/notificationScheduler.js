const cron = require('node-cron');
const pool = require('../config/database');
const emailService = require('./emailService');
const { getDaysBeforeDeadlineReminder, isLoanDeadlineReminderEnabled } = require('../utils/settingsHelper');

/**
 * Notification Scheduler Service
 * Handles scheduled notifications for loan deadlines, overdue books, and expired reservations
 * Uses node-cron to run daily tasks
 */
class NotificationScheduler {
    constructor() {
        this.tasks = {};
    }

    /**
     * Initialize all scheduled tasks
     * Should be called when the server starts
     */
    initializeSchedules() {
        console.log('\nInitializing notification schedules...');

        // Run daily at 08:00 (8 AM)
        this.tasks.loanReminders = cron.schedule('0 8 * * *', async () => {
            console.log('[CRON] Running loan deadline reminders task...');
            await this.sendLoanDeadlineReminders();
        });

        // Run daily at 09:00 (9 AM)
        this.tasks.expireReservations = cron.schedule('0 9 * * *', async () => {
            console.log('[CRON] Running expire reservations task...');
            await this.expireOldReservations();
        });

        console.log('Notification schedules initialized successfully\n');
    }

    /**
     * Send loan deadline reminders to users
     * Sends notifications for loans that are:
     * - Due within the configured number of days (default 3)
     * - Already overdue
     * @returns {Promise<void>}
     */
    async sendLoanDeadlineReminders() {
        try {
            if (!isLoanDeadlineReminderEnabled()) {
                console.log('Loan deadline reminders are disabled');
                return;
            }

            const daysBeforeDeadline = getDaysBeforeDeadlineReminder();
            console.log(`Checking loans due within ${daysBeforeDeadline} days or overdue...`);

            // Get all loans that need reminders
            const [loans] = await pool.execute(`
                SELECT
                    l.id,
                    l.user_id,
                    l.data_fim_prevista,
                    l.estado,
                    b.titulo,
                    u.email,
                    u.nome,
                    u.language,
                    DATEDIFF(l.data_fim_prevista, CURDATE()) as days_remaining
                FROM loan l
                INNER JOIN users u ON l.user_id = u.id
                INNER JOIN copy c ON l.copy_id = c.id
                INNER JOIN books b ON c.book_id = b.id
                WHERE l.estado IN ('activo', 'atrasado')
                AND DATEDIFF(l.data_fim_prevista, CURDATE()) <= ?
                AND DATEDIFF(l.data_fim_prevista, CURDATE()) >= -999
                ORDER BY l.data_fim_prevista ASC
            `, [daysBeforeDeadline]);

            if (loans.length === 0) {
                console.log('No loans require reminders at this time');
                return;
            }

            console.log(`Found ${loans.length} loans that need reminder notifications`);

            let sentCount = 0;
            let errorCount = 0;

            for (const loan of loans) {
                try {
                    // Check if notification was already sent today
                    const [existingNotif] = await pool.execute(`
                        SELECT id FROM email_notification_log
                        WHERE loan_id = ?
                        AND notification_type = 'loan_deadline_reminder'
                        AND DATE(sent_at) = CURDATE()
                    `, [loan.id]);

                    if (existingNotif.length > 0) {
                        console.log(`Notification already sent today for loan ${loan.id}, skipping...`);
                        continue;
                    }

                    // Send email reminder
                    const result = await emailService.sendLoanDeadlineReminderEmail(
                        loan.email,
                        loan.nome,
                        loan.titulo,
                        loan.data_fim_prevista,
                        Math.max(loan.days_remaining, 0),
                        loan.language || 'pt'
                    );

                    if (result.success) {
                        // Log the notification
                        await pool.execute(`
                            INSERT INTO email_notification_log
                            (user_id, loan_id, notification_type, email, status, sent_at)
                            VALUES (?, ?, 'loan_deadline_reminder', ?, 'sent', NOW())
                        `, [loan.user_id, loan.id, loan.email]);

                        sentCount++;
                        console.log(`Reminder sent to ${loan.email} for book: ${loan.titulo}`);
                    } else {
                        errorCount++;
                        console.error(`Failed to send reminder to ${loan.email}: ${result.error}`);
                    }
                } catch (error) {
                    errorCount++;
                    console.error(`Error processing loan ${loan.id}:`, error.message);
                }
            }

            console.log(`Loan deadline reminders completed: ${sentCount} sent, ${errorCount} errors`);
        } catch (error) {
            console.error('Error in sendLoanDeadlineReminders:', error);
        }
    }

    /**
     * Expire old reservations that haven't been picked up
     * Marks reservations as 'expirada' if they've been available longer than configured time
     * @returns {Promise<void>}
     */
    async expireOldReservations() {
        try {
            console.log('Checking for expired reservations...');

            const expiryHours = 48; // Standard 48-hour window after notification
            const expiryDate = new Date(Date.now() - expiryHours * 60 * 60 * 1000);

            // Get reservations that will be expired
            const [reservationsToExpire] = await pool.execute(`
                SELECT r.id, r.user_id, r.book_id, b.titulo, u.email, u.nome, u.language
                FROM reservation r
                INNER JOIN users u ON r.user_id = u.id
                INNER JOIN books b ON r.book_id = b.id
                WHERE r.estado = 'disponivel'
                AND r.notified_at < ?
            `, [expiryDate]);

            if (reservationsToExpire.length === 0) {
                console.log('No reservations to expire at this time');
                return;
            }

            console.log(`Found ${reservationsToExpire.length} reservations to expire`);

            // Update reservations to expired
            const expiredCount = await pool.execute(`
                UPDATE reservation
                SET estado = 'expirada'
                WHERE estado = 'disponivel'
                AND notified_at < ?
            `, [expiryDate]);

            console.log(`Expired ${expiredCount[0].affectedRows} reservations`);

            // Send notification to next user in queue for each book
            const bookIds = [...new Set(reservationsToExpire.map(r => r.book_id))];
            for (const bookId of bookIds) {
                try {
                    const Reservation = require('../models/Reservation');
                    const nextReservation = await Reservation.findPendingByBookId(bookId);

                    if (nextReservation) {
                        // Check if book has available copies
                        const [[{ available }]] = await pool.execute(
                            `SELECT COUNT(*) as available FROM copy c
                             WHERE c.book_id = ? AND c.ativo = 1
                             AND c.id NOT IN (SELECT l.copy_id FROM loan l WHERE l.estado IN ('activo','atrasado'))`,
                            [bookId]
                        );

                        if (available > 0) {
                            const [nextUser] = await pool.execute(
                                'SELECT nome, email, language FROM users WHERE id = ?',
                                [nextReservation.user_id]
                            );

                            const [book] = await pool.execute(
                                'SELECT titulo FROM books WHERE id = ?',
                                [bookId]
                            );

                            if (nextUser.length > 0 && book.length > 0) {
                                await Reservation.markAsAvailable(nextReservation.id);

                                await emailService.sendReservationAvailableEmail(
                                    nextUser[0].email,
                                    nextUser[0].nome,
                                    book[0].titulo,
                                    nextUser[0].language || 'pt'
                                );

                                await pool.execute(`
                                    INSERT INTO email_notification_log
                                    (user_id, reservation_id, notification_type, email, status)
                                    VALUES (?, ?, 'reservation_available', ?, 'sent')
                                `, [nextReservation.user_id, nextReservation.id, nextUser[0].email]);

                                console.log(`Notified next user for book ${bookId}`);
                            }
                        }
                    }
                } catch (error) {
                    console.error(`Error processing book ${bookId} for next reservation:`, error.message);
                }
            }
        } catch (error) {
            console.error('Error in expireOldReservations:', error);
        }
    }

    /**
     * Stop all scheduled tasks
     * Should be called when the server is shutting down
     */
    stopSchedules() {
        console.log('Stopping notification schedules...');
        Object.values(this.tasks).forEach(task => {
            if (task) task.stop();
        });
        console.log('Notification schedules stopped');
    }
}

module.exports = new NotificationScheduler();
