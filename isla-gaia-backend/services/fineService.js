const Loan = require('../models/Loan');
const Fine = require('../models/Fine');
const { getFinePerDay } = require('../utils/settingsHelper');
const nodemailer = require('nodemailer');

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Configurar transporter de email
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

class FineService {
    /**
     * Processes all overdue loans and creates fines for users with late returns.
     * This is the main automated function for the fine management system, typically
     * run on a scheduled basis (e.g., daily cron job).
     *
     * @async
     * @static
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Updates loan statuses to 'atrasado' (overdue) in database via Loan.checkOverdue()
     * - Retrieves all overdue loans from database
     * - Creates new fine records for loans that don't already have fines
     * - Sends email notifications to users with overdue books
     * - Logs processing information to console
     *
     * @remarks
     * Processing flow:
     * 1. Update all loan statuses (marks overdue loans)
     * 2. Retrieve all overdue loans with user and book information
     * 3. For each overdue loan:
     *    - Check if a fine already exists for this loan
     *    - If no fine exists, calculate fine amount based on days overdue
     *    - Create fine record in database
     *    - Send overdue notification email to user
     * 4. Log completion message
     *
     * Fine calculation:
     * - Configured via global_settings table (fine_per_day, defaults to €0.50/day)
     * - Calculated by Fine.calculateFine() based on days overdue
     *
     * Error handling:
     * - Wrapped in try-catch to prevent system crashes
     * - Errors are logged but don't stop processing
     * - Individual email failures don't interrupt the process
     *
     * @example
     * // Typically called by a cron job or scheduler
     * await FineService.processOverdueLoans();
     * // Console output:
     * // "A verificar empréstimos atrasados..."
     * // "Multa criada para empréstimo 123: €1.50"
     * // "Processamento de multas concluído"
     */
    static async processOverdueLoans() {
        try {
            console.log('A verificar empréstimos atrasados...');

            // Atualizar estado dos empréstimos atrasados
            await Loan.checkOverdue();

            // Obter empréstimos atrasados
            const overdueLoans = await Loan.getOverdueLoans();

            const finePerDay = getFinePerDay();

            for (const loan of overdueLoans) {
                // Verificar se já existe multa para este empréstimo
                const existingFines = await Fine.findByUserId(loan.user_id);
                const hasExistingFine = existingFines.some(f => f.loan_id === loan.id);

                if (!hasExistingFine) {
                    const fineData = await Fine.calculateFine(loan.id, finePerDay);

                    if (fineData) {
                        await Fine.create({
                            user_id: fineData.user_id,
                            loan_id: loan.id,
                            valor: fineData.valor
                        });

                        // Enviar notificação por email
                        await this.sendOverdueNotification(loan);

                        console.log(`Multa criada para empréstimo ${loan.id}: €${fineData.valor}`);
                    }
                }
            }

            console.log('Processamento de multas concluído');
        } catch (error) {
            console.error('Erro ao processar multas:', error);
        }
    }

    /**
     * Sends an email notification to a user about their overdue loan.
     * Creates a formatted HTML email with loan details and fine information.
     *
     * @async
     * @static
     * @param {Object} loan - The overdue loan object with user and book information
     * @param {number} loan.id - Loan ID
     * @param {string} loan.email - User's email address
     * @param {string} loan.user_nome - User's full name
     * @param {string} loan.titulo - Book title
     * @param {string|Date} loan.data_fim_prevista - Expected return date
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Sends an email via nodemailer transporter
     * - Logs success/error messages to console
     * - Uses EMAIL_FROM environment variable and fine_per_day from settings
     *
     * @remarks
     * Email contents:
     * - Subject: "Empréstimo em atraso - Biblioteca Universitária"
     * - Personalized greeting with user's name
     * - Book title in bold
     * - Expected return date formatted as dd/mm/yyyy
     * - Fine amount per day from dynamic settings
     * - Request to return book to avoid additional fines
     *
     * Error handling:
     * - Errors are caught and logged to console
     * - Does not throw errors (fail-safe design)
     * - Will not interrupt the fine processing workflow
     *
     * @example
     * const loan = {
     *   id: 123,
     *   email: 'user@example.com',
     *   user_nome: 'João Silva',
     *   titulo: 'Clean Code',
     *   data_fim_prevista: '2024-01-15'
     * };
     * await FineService.sendOverdueNotification(loan);
     * // Logs: "Email de atraso enviado para user@example.com"
     */
    static async sendOverdueNotification(loan) {
        try {
            const finePerDay = getFinePerDay();

            const mailOptions = {
                from: process.env.EMAIL_FROM,
                to: loan.email,
                subject: 'Empréstimo em atraso - Biblioteca Universitária',
                html: `
                    <h2>Empréstimo em atraso</h2>
                    <p>Olá ${escapeHtml(loan.user_nome || loan.nome)},</p>
                    <p>O empréstimo do livro "<strong>${escapeHtml(loan.titulo)}</strong>" está em atraso.</p>
                    <p>Data prevista de devolução: ${new Date(loan.data_fim_prevista).toLocaleDateString('pt-PT')}</p>
                    <p>Por favor, devolva o livro o mais rápido possível para evitar acumulação de multas.</p>
                    <p>Multa por dia de atraso: €${finePerDay.toFixed(2)}</p>
                    <br>
                    <p>Atenciosamente,<br>Biblioteca Universitária</p>
                `
            };

            await transporter.sendMail(mailOptions);
            console.log(`Email de atraso enviado para ${loan.email}`);
        } catch (error) {
            console.error('Erro ao enviar email:', error);
        }
    }

    /**
     * Sends reminder emails to users with loans due within the next 48 hours.
     * Proactive notification system to help users avoid overdue fines.
     * Should be run daily to ensure timely reminders.
     *
     * @async
     * @static
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Queries database for active loans due within 48 hours
     * - Sends reminder emails to affected users
     * - Logs success/error messages to console
     *
     * @remarks
     * Query criteria:
     * - Loan status: 'activo' (active)
     * - Due date: Between NOW and NOW + 48 hours
     * - Joins users and books tables for complete information
     *
     * Email contents:
     * - Subject: "Lembrete de devolução - Biblioteca Universitária"
     * - Personalized greeting
     * - Book title in bold
     * - Return date formatted as dd/mm/yyyy
     * - Friendly reminder tone (not punitive)
     *
     * Timing recommendations:
     * - Run once daily (e.g., 9 AM)
     * - 48-hour window gives users adequate time
     * - Prevents last-minute panic and overdue fines
     *
     * Error handling:
     * - Database errors are caught and logged
     * - Individual email failures don't stop other reminders
     * - Logs each successful email send
     *
     * @example
     * // Typically called by a cron job
     * await FineService.sendDueReminders();
     * // Console output:
     * // "Lembrete enviado para user1@example.com"
     * // "Lembrete enviado para user2@example.com"
     */
    static async sendDueReminders() {
        try {
            const pool = require('../config/database');
            const transporter = require('./emailService').transporter;

            // ============ LEMBRETE 48H ============
            const [loans48h] = await pool.execute(
                `SELECT l.id, l.data_fim_prevista, l.user_id,
                        u.nome as user_nome, u.email, b.titulo
                 FROM loan l
                 INNER JOIN users u ON l.user_id = u.id
                 INNER JOIN copy c ON l.copy_id = c.id
                 INNER JOIN books b ON c.book_id = b.id
                 WHERE l.estado = 'activo'
                 AND l.data_fim_prevista BETWEEN DATE_ADD(NOW(), INTERVAL 47 HOUR)
                                             AND DATE_ADD(NOW(), INTERVAL 49 HOUR)`
            );

            console.log(`📧 Encontrados ${loans48h.length} empréstimos para lembrete 48h`);

            for (const loan of loans48h) {
                // Verificar se já enviou este aviso (evitar duplicados)
                const [existingNotification] = await pool.execute(
                    `SELECT id FROM email_notification_log
                     WHERE loan_id = ? AND notification_type = '48h_reminder'`,
                    [loan.id]
                );

                if (existingNotification.length === 0) {
                    const mailOptions = {
                        from: process.env.EMAIL_FROM_NAME ? `"${process.env.EMAIL_FROM_NAME}" <${process.env.EMAIL_USER}>` : process.env.EMAIL_USER,
                        to: loan.email,
                        subject: 'Lembrete: Devolução em 48h - Biblioteca ISLA Gaia',
                        html: `
                            <!DOCTYPE html>
                            <html>
                            <head><meta charset="UTF-8"></head>
                            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                                <div style="background: #f3f4f6; padding: 20px; border-radius: 10px;">
                                    <h2 style="color: #1f2937; margin-top: 0;">Lembrete de Devolução</h2>
                                    <p>Olá ${escapeHtml(loan.user_nome || loan.nome)},</p>
                                    <p>O empréstimo do livro <strong>"${escapeHtml(loan.titulo)}"</strong> deve ser devolvido em <strong>48 horas</strong>.</p>
                                    <p><strong>Data de devolução:</strong> ${new Date(loan.data_fim_prevista).toLocaleDateString('pt-PT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                    <p style="background: #fef3c7; padding: 10px; border-left: 4px solid #f59e0b; color: #92400e;">
                                        💡 Pode renovar o empréstimo pela sua área pessoal (máximo 2 renovações) se nenhum utilizador tiver o livro reservado.
                                    </p>
                                    <br>
                                    <p>Atenciosamente,<br><strong>Biblioteca ISLA Gaia</strong></p>
                                </div>
                            </body>
                            </html>
                        `
                    };

                    try {
                        await transporter.sendMail(mailOptions);

                        // Registar no log de notificações
                        await pool.execute(
                            `INSERT INTO email_notification_log
                             (loan_id, user_id, notification_type, email, status)
                             VALUES (?, ?, '48h_reminder', ?, 'sent')`,
                            [loan.id, loan.user_id, loan.email]
                        );

                        console.log(`✅ Lembrete 48h enviado: ${loan.email}`);
                    } catch (emailError) {
                        console.error(`❌ Erro ao enviar email 48h para ${loan.email}:`, emailError.message);
                    }
                }
            }

            // ============ LEMBRETE 24H ============
            const [loans24h] = await pool.execute(
                `SELECT l.id, l.data_fim_prevista, l.user_id,
                        u.nome as user_nome, u.email, b.titulo
                 FROM loan l
                 INNER JOIN users u ON l.user_id = u.id
                 INNER JOIN copy c ON l.copy_id = c.id
                 INNER JOIN books b ON c.book_id = b.id
                 WHERE l.estado = 'activo'
                 AND l.data_fim_prevista BETWEEN DATE_ADD(NOW(), INTERVAL 23 HOUR)
                                             AND DATE_ADD(NOW(), INTERVAL 25 HOUR)`
            );

            console.log(`📧 Encontrados ${loans24h.length} empréstimos para lembrete 24h`);

            for (const loan of loans24h) {
                // Verificar se já enviou este aviso
                const [existingNotification] = await pool.execute(
                    `SELECT id FROM email_notification_log
                     WHERE loan_id = ? AND notification_type = '24h_reminder'`,
                    [loan.id]
                );

                if (existingNotification.length === 0) {
                    const finePerDay = getFinePerDay();

                    const mailOptions = {
                        from: process.env.EMAIL_FROM_NAME ? `"${process.env.EMAIL_FROM_NAME}" <${process.env.EMAIL_USER}>` : process.env.EMAIL_USER,
                        to: loan.email,
                        subject: '⚠️ URGENTE: Devolução AMANHÃ - Biblioteca ISLA Gaia',
                        html: `
                            <!DOCTYPE html>
                            <html>
                            <head><meta charset="UTF-8"></head>
                            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                                <div style="background: #fee2e2; padding: 20px; border-radius: 10px; border-left: 4px solid #dc2626;">
                                    <h2 style="color: #dc2626; margin-top: 0;">Lembrete Final de Devolução</h2>
                                    <p>Olá ${escapeHtml(loan.user_nome || loan.nome)},</p>
                                    <p style="font-size: 16px; color: #991b1b;"><strong>O empréstimo do livro "${escapeHtml(loan.titulo)}" deve ser devolvido AMANHÃ.</strong></p>
                                    <p><strong>Data de devolução:</strong> ${new Date(loan.data_fim_prevista).toLocaleDateString('pt-PT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                    <p style="background: #fef2f2; padding: 10px; border-left: 4px solid #dc2626; color: #7f1d1d;">
                                        ⚠️ Atrasos resultam em multas de €${finePerDay.toFixed(2)} por dia de atraso.
                                    </p>
                                    <br>
                                    <p>Atenciosamente,<br><strong>Biblioteca ISLA Gaia</strong></p>
                                </div>
                            </body>
                            </html>
                        `
                    };

                    try {
                        await transporter.sendMail(mailOptions);

                        // Registar no log de notificações
                        await pool.execute(
                            `INSERT INTO email_notification_log
                             (loan_id, user_id, notification_type, email, status)
                             VALUES (?, ?, '24h_reminder', ?, 'sent')`,
                            [loan.id, loan.user_id, loan.email]
                        );

                        console.log(`✅ Lembrete 24h enviado: ${loan.email}`);
                    } catch (emailError) {
                        console.error(`❌ Erro ao enviar email 24h para ${loan.email}:`, emailError.message);
                    }
                }
            }

        } catch (error) {
            console.error('❌ Erro ao enviar lembretes:', error);
        }
    }
}

module.exports = FineService;
