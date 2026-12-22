const nodemailer = require('nodemailer');
require('dotenv').config();

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

class EmailService {
    /**
     * Initializes the Email Service with nodemailer transporter configuration.
     * Automatically verifies the email server connection on startup (non-blocking).
     * Supports multiple email providers including cPanel, Gmail, SendGrid, etc.
     *
     * @constructor
     * @sideEffects
     * - Creates nodemailer transporter with configuration from environment variables
     * - Initiates non-blocking connection verification
     * - Logs configuration details to console (excluding password)
     * - Logs success/error messages for connection verification
     *
     * @remarks
     * Environment variables required:
     * - EMAIL_HOST: SMTP server hostname (e.g., 'smtp.gmail.com', 'mail.example.com')
     * - EMAIL_PORT: SMTP port (defaults to 587 for TLS)
     * - EMAIL_SECURE: 'true' for SSL (port 465), 'false' for TLS (port 587)
     * - EMAIL_USER: Email account username/email address
     * - EMAIL_PASSWORD: Email account password or app-specific password
     * - EMAIL_FROM_NAME: Sender name displayed in emails (optional, defaults to 'ISLA Gaia Library')
     * - FRONTEND_URL: Base URL for frontend (used in email links)
     *
     * Port recommendations:
     * - 587: TLS/STARTTLS (most compatible, recommended)
     * - 465: SSL (legacy but still widely supported)
     * - 25: Unencrypted (not recommended for production)
     *
     * Connection verification:
     * - Runs asynchronously after initialization
     * - Does not block application startup
     * - Success: Logs "Servidor de email pronto e verificado"
     * - Failure: Logs warning but allows application to continue
     *
     * Error handling:
     * - Connection failures are non-fatal
     * - Application continues even if email server is unavailable
     * - Actual email sends will fail gracefully with appropriate error messages
     *
     * @example
     * // Automatically instantiated as singleton at module export
     * const emailService = require('./services/emailService');
     */
    constructor() {
        // Configuração otimizada para cPanel e diferentes provedores
        const emailConfig = {
            host: process.env.EMAIL_HOST,
            port: parseInt(process.env.EMAIL_PORT) || 587,
            secure: process.env.EMAIL_SECURE === 'true', // Converter para booleano
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            },
        };

        this.transporter = nodemailer.createTransport(emailConfig);

        // Verificar configuração ao inicializar (não bloquear)
        this.transporter.verify()
            .then(() => {
                console.log('Servidor de email pronto e verificado');
            })
            .catch((error) => {
                console.error('❌ Erro na configuração do email:', error.message);
                console.warn('⚠️ Servidor de email pode não estar disponível, mas a aplicação continuará');
            });
    }

  /**
     * Sends a notification email about an upcoming loan deadline
     * Sent daily starting 3+ days before due date until overdue
     * @param {string} email - User's email
     * @param {string} userName - User's name
     * @param {string} bookTitle - Loan book title
     * @param {Date} dueDate - Loan due date
     * @param {number} daysRemaining - Days until due date
     * @param {string} language - Language code (pt, en, es, fr)
     * @returns {Promise<Object>} {success, messageId/error}
     */
    async sendLoanDeadlineReminderEmail(email, userName, bookTitle, dueDate, daysRemaining, language = 'pt') {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

        const translations = {
            pt: {
                subject: daysRemaining > 0
                    ? `Lembrete: Devolva "${bookTitle}" em ${daysRemaining} dia${daysRemaining === 1 ? '' : 's'}`
                    : `Livro em Atraso: "${bookTitle}"`,
                greeting: `Olá ${userName}`,
                dueDateLabel: 'Data de devolução:',
                daysRemainingLabel: daysRemaining > 0 ? `Tempo restante: ${daysRemaining} dia${daysRemaining === 1 ? '' : 's'}` : 'LIVRO EM ATRASO',
                reminderMessage: daysRemaining > 0
                    ? `O livro que tem emprestado vence em ${daysRemaining} dia${daysRemaining === 1 ? '' : 's'}.`
                    : `O livro que tem emprestado já passou da data de devolução. Por favor, devolva o livro assim que possível.`,
                bookTitle: bookTitle,
                actionText: daysRemaining > 0 ? 'Ver meus empréstimos' : 'Devolver agora',
                urgentNotice: daysRemaining <= 0 ? 'Este livro está em atraso e pode estar sujeito a multa. Deve ir à biblioteca devolver-lo.' : null,
                footer: 'Biblioteca ISLA Gaia'
            },
            en: {
                subject: daysRemaining > 0
                    ? `Reminder: Return "${bookTitle}" in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`
                    : `Overdue Book: "${bookTitle}"`,
                greeting: `Hello ${userName}`,
                dueDateLabel: 'Due date:',
                daysRemainingLabel: daysRemaining > 0 ? `Time remaining: ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}` : 'BOOK OVERDUE',
                reminderMessage: daysRemaining > 0
                    ? `Your borrowed book is due in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}.`
                    : `Your borrowed book is now overdue. Please return it as soon as possible.`,
                bookTitle: bookTitle,
                actionText: daysRemaining > 0 ? 'View my loans' : 'Return now',
                urgentNotice: daysRemaining <= 0 ? 'This book is overdue and may be subject to a fine.' : null,
                footer: 'ISLA Gaia Library'
            },
            es: {
                subject: daysRemaining > 0
                    ? `Recordatorio: Devuelve "${bookTitle}" en ${daysRemaining} día${daysRemaining === 1 ? '' : 's'}`
                    : `Libro Vencido: "${bookTitle}"`,
                greeting: `Hola ${userName}`,
                dueDateLabel: 'Fecha de devolución:',
                daysRemainingLabel: daysRemaining > 0 ? `Tiempo restante: ${daysRemaining} día${daysRemaining === 1 ? '' : 's'}` : 'LIBRO VENCIDO',
                reminderMessage: daysRemaining > 0
                    ? `El libro que has tomado prestado vence en ${daysRemaining} día${daysRemaining === 1 ? '' : 's'}.`
                    : `El libro que has tomado prestado ya está vencido. Por favor, devuélvelo lo antes posible.`,
                bookTitle: bookTitle,
                actionText: daysRemaining > 0 ? 'Ver mis préstamos' : 'Devolver ahora',
                urgentNotice: daysRemaining <= 0 ? 'Este libro está vencido y puede estar sujeto a una multa.' : null,
                footer: 'Biblioteca ISLA Gaia'
            },
            fr: {
                subject: daysRemaining > 0
                    ? `Rappel: Retournez "${bookTitle}" dans ${daysRemaining} jour${daysRemaining === 1 ? '' : 's'}`
                    : `Livre en Retard: "${bookTitle}"`,
                greeting: `Bonjour ${userName}`,
                dueDateLabel: 'Date limite:',
                daysRemainingLabel: daysRemaining > 0 ? `Temps restant: ${daysRemaining} jour${daysRemaining === 1 ? '' : 's'}` : 'LIVRE EN RETARD',
                reminderMessage: daysRemaining > 0
                    ? `Le livre emprunté expire dans ${daysRemaining} jour${daysRemaining === 1 ? '' : 's'}.`
                    : `Le livre emprunté est maintenant en retard. Veuillez le retourner dès que possible.`,
                bookTitle: bookTitle,
                actionText: daysRemaining > 0 ? 'Voir mes prêts' : 'Retourner maintenant',
                urgentNotice: daysRemaining <= 0 ? 'Ce livre est en retard et peut être soumis à une amende.' : null,
                footer: 'Bibliothèque ISLA Gaia'
            }
        };

        const safeUserName = escapeHtml(userName);
        const safeBookTitle = escapeHtml(bookTitle);
        const t = translations[language] || translations.pt;
        const safeGreeting = escapeHtml(t.greeting);
        const safeMessage = escapeHtml(t.reminderMessage);
        const safeSubjectBookTitle = String(bookTitle ?? '').replace(/[\r\n]+/g, ' ');
        const dueDateFormatted = new Date(dueDate).toLocaleDateString(
            language === 'pt' ? 'pt-PT' : language === 'en' ? 'en-US' : language === 'es' ? 'es-ES' : 'fr-FR',
            { year: 'numeric', month: 'long', day: 'numeric' }
        );

        // Define colors based on the state (Normal vs Overdue)
        const headerGradient = daysRemaining <= 0 
            ? 'linear-gradient(135deg, #a5061f 0%, #5c202f 100%)' // Darker red gradient for overdue
            : 'linear-gradient(135deg, #c7072c 0%, #5c202f 100%)'; // Primary ISLA gradient
            
        const accentColor = daysRemaining <= 0 ? '#a5061f' : '#c7072c';

        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: t.subject.replace(bookTitle, safeSubjectBookTitle),
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                </head>
                <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F7FAFC; margin: 0; padding: 40px 20px;">
                    
                    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); overflow: hidden;">
                        
                        <div style="background-image: ${headerGradient}; padding: 40px 30px; text-align: center;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">
                                ${t.daysRemainingLabel}
                            </h1>
                            <p style="color: #bb969b; margin: 12px 0 0 0; font-size: 16px; font-weight: 400;">
                                ${safeMessage}
                            </p>
                        </div>

                        <div style="padding: 40px 30px;">
                            <p style="font-size: 18px; font-weight: 600; color: #2D3748; margin: 0 0 24px 0;">
                                ${safeGreeting},
                            </p>

                            <div style="background-color: #F7FAFC; border: 1px solid #edf2f7; border-left: 4px solid ${accentColor}; padding: 24px; border-radius: 12px; margin: 24px 0;">
                                <p style="color: #2D3748; font-size: 18px; font-weight: 700; margin: 0 0 8px 0; line-height: 1.4;">
                                    ${safeBookTitle}
                                </p>
                                <p style="color: #718096; font-size: 15px; margin: 0;">
                                    <strong style="color: #2D3748;">${t.dueDateLabel}</strong> ${dueDateFormatted}
                                </p>
                            </div>

                            ${t.urgentNotice ? `
                            <div style="background-color: #fff5f5; border: 1px solid #fed7d7; padding: 16px 20px; border-radius: 12px; margin: 24px 0;">
                                <p style="color: #a5061f; font-size: 14px; margin: 0; font-weight: 600; text-align: center;">
                                    ⚠️ ${t.urgentNotice}
                                </p>
                            </div>
                            ` : ''}

                            <div style="text-align: center; margin: 36px 0 20px 0;">
                                <a href="${frontendUrl}/perfil" style="display: inline-block; background-color: #c7072c; background-image: linear-gradient(135deg, #d63851 0%, #c7072c 100%); color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 6px rgba(199, 7, 44, 0.2);">
                                    ${t.actionText}
                                </a>
                            </div>
                        </div>
                    </div>

                    <div style="max-width: 600px; margin: 0 auto; padding: 30px 20px; text-align: center;">
                        <p style="color: #718096; font-size: 13px; margin: 0 0 8px 0; line-height: 1.5;">
                            ${t.footer}<br>
                            © ${new Date().getFullYear()} ISLA Gaia - Biblioteca Digital
                        </p>
                        <p style="color: #a0aec0; font-size: 12px; margin: 0;">
                            Este é um email automático, por favor não responda.
                        </p>
                    </div>
                </body>
                </html>
            `,
            text: `${t.greeting},\n\n${t.reminderMessage}\n\nLivro: ${t.bookTitle}\n${t.dueDateLabel} ${dueDateFormatted}\n\n${t.urgentNotice ? t.urgentNotice + '\n\n' : ''}Ver empréstimos: ${frontendUrl}/perfil\n\n${t.footer}`
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('Email de lembrete de prazo enviado:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('Erro ao enviar email de lembrete:', error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * Envia email notificando que uma reserva está disponível para levantamento
     * @param {string} email - Email do utilizador
     * @param {string} userName - Nome do utilizador
     * @param {string} bookTitle - Título do livro reservado
     * @param {string} language - Idioma (pt, en, es, fr)
     * @returns {Promise<Object>} {success, messageId/error}
     */
    async sendReservationAvailableEmail(email, userName, bookTitle, language = 'pt') {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

        // Traduções em 4 idiomas
        const translations = {
            pt: {
                subject: 'Reserva Disponível - Biblioteca ISLA Gaia',
                title: 'Livro Disponível!',
                greeting: `Olá ${userName}`,
                message: 'O livro que reservou está agora disponível para levantamento:',
                book: bookTitle,
                action: 'Tem 48 horas para levantar o livro na biblioteca. Após este prazo, a reserva será cancelada e o livro passará para o próximo da fila.',
                cta: 'Ver Reservas',
                footer: 'Biblioteca ISLA Gaia'
            },
            en: {
                subject: 'Reservation Available - ISLA Gaia Library',
                title: 'Book Available!',
                greeting: `Hello ${userName}`,
                message: 'The book you reserved is now available for pickup:',
                book: bookTitle,
                action: 'You have 48 hours to pick up the book at the library. After this period, the reservation will be cancelled and the book will be offered to the next person on the waitlist.',
                cta: 'View Reservations',
                footer: 'ISLA Gaia Library'
            },
            es: {
                subject: 'Reserva Disponible - Biblioteca ISLA Gaia',
                title: '¡Libro Disponible!',
                greeting: `Hola ${userName}`,
                message: 'El libro que reservaste ahora está disponible para recogida:',
                book: bookTitle,
                action: 'Tienes 48 horas para recoger el libro en la biblioteca. Después de este período, la reserva será cancelada y el libro pasará al siguiente de la lista de espera.',
                cta: 'Ver Reservas',
                footer: 'Biblioteca ISLA Gaia'
            },
            fr: {
                subject: 'Réservation Disponible - Bibliothèque ISLA Gaia',
                title: 'Livre Disponible!',
                greeting: `Bonjour ${userName}`,
                message: 'Le livre que vous avez réservé est maintenant disponible pour le retrait:',
                book: bookTitle,
                action: 'Vous avez 48 heures pour récupérer le livre à la bibliothèque. Après cette période, la réservation sera annulée et le livre passera à la personne suivante sur la liste d\'attente.',
                cta: 'Voir Réservations',
                footer: 'Bibliothèque ISLA Gaia'
            }
        };

        const safeUserName = escapeHtml(userName);
        const safeBookTitle = escapeHtml(bookTitle);
        const t = translations[language] || translations.pt;
        const safeGreeting = escapeHtml(t.greeting);
        const safeMessage = escapeHtml(t.reminderMessage);
        const safeSubjectBookTitle = String(bookTitle ?? '').replace(/[\r\n]+/g, ' ');

        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: t.subject.replace(bookTitle, safeSubjectBookTitle),
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                </head>
                <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
                    <!-- Header com Gradient -->
                    <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 20px; border-radius: 10px 10px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0; font-size: 32px; font-weight: bold;">${t.title}</h1>
                        <p style="color: #d1fae5; margin: 10px 0 0 0; font-size: 16px;">Boa notícia!</p>
                    </div>

                    <!-- Conteúdo Principal -->
                    <div style="background: white; padding: 40px 20px; border-radius: 0 0 10px 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                        <p style="font-size: 16px; color: #374151; margin: 0 0 20px 0;">${escapeHtml(t.greeting)},</p>

                        <p style="font-size: 16px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">${escapeHtml(t.message)}</p>

                        <!-- Card do Livro -->
                        <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 20px; border-radius: 5px; margin: 20px 0;">
                            <p style="color: #047857; font-size: 18px; font-weight: bold; margin: 0;">${escapeHtml(t.book)}</p>
                        </div>

                        <!-- Alerta de Prazo -->
                        <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p style="color: #92400e; font-size: 14px; margin: 0;">⚠️ ${t.action}</p>
                        </div>

                        <!-- Botão de CTA -->
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${frontendUrl}/perfil" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
                                ${t.cta}
                            </a>
                        </div>

                        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">

                        <!-- Rodapé -->
                        <p style="color: #6b7280; font-size: 12px; margin: 0; text-align: center;">
                            ${t.footer}<br>
                            © ${new Date().getFullYear()} ISLA Gaia - Biblioteca Digital<br>
                            Este é um email automático, por favor não responda.
                        </p>
                    </div>
                </body>
                </html>
            `,
            text: `${t.greeting},\n\n${t.message}\n${t.book}\n\n${t.action}\n\nVer reservas: ${frontendUrl}/perfil\n\n${t.footer}`
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('✅ Email de reserva disponível enviado:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('❌ Erro ao enviar email de reserva:', error.message);
            return { success: false, error: error.message };
        }
    }
}

module.exports = new EmailService();
