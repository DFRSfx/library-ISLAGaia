const nodemailer = require('nodemailer');
require('dotenv').config();

// Email translations
const emailTranslations = {
    pt: {
        resetPassword: {
            subject: 'Redefinição de Palavra-passe - ISLA Gaia',
            title: 'Recuperar Palavra-passe',
            subtitle: 'Não se preocupe, nós ajudamos!',
            greeting: 'Olá',
            message: 'Recebemos um pedido para redefinir a palavra-passe da sua conta na',
            libraryName: 'Biblioteca Digital ISLA Gaia',
            ifAccountExists: '. Se existir uma conta associada a este endereço de email, pode redefinir a sua palavra-passe clicando no botão abaixo:',
            buttonText: 'Redefinir Palavra-passe',
            cantClick: 'Se não conseguir clicar no botão, copie e cole este link:',
            importantInfo: 'Informações Importantes',
            validFor15: 'Este link é válido por',
            fifteenMinutes: '15 minutos',
            onlyOnce: 'Só pode ser usado',
            once: 'uma vez',
            notYou: 'Não solicitou?',
            ignoreEmail: 'Ignore este email',
            currentPasswordSafe: 'A sua senha atual permanece',
            safe: 'segura',
            securityTip: 'Dica de Segurança:',
            neverShare: 'Nunca partilhe a sua palavra-passe com ninguém. A equipa do ISLA Gaia',
            neverAsk: 'nunca',
            neverAskContinued: 'solicitará a sua palavra-passe por email.',
            automaticEmail: 'Este é um email automático, por favor não responda.',
            copyright: '© {year} ISLA Gaia - Biblioteca Digital'
        },
        passwordChanged: {
            subject: 'Palavra-passe Alterada com Sucesso - ISLA Gaia',
            title: 'Senha Redefinida!',
            subtitle: 'A sua conta está agora segura',
            greeting: 'Olá',
            message: 'A sua palavra-passe da',
            libraryName: 'Biblioteca Digital ISLA Gaia',
            wasChanged: 'foi alterada com sucesso.',
            changeCompleted: 'Alteração Concluída',
            yourAccountProtected: 'A sua conta está protegida',
            noActionNeeded: 'Nenhuma ação adicional é necessária. Pode fazer login normalmente com a sua nova palavra-passe.',
            notYou: 'Não foi você?',
            accountCompromised: 'Se',
            didNot: 'não realizou',
            accountCompromisedContinued: 'esta alteração, a sua conta pode estar comprometida. Por favor, contacte',
            immediately: 'imediatamente',
            techSupport: 'o suporte técnico do ISLA Gaia.',
            needHelp: 'Precisa de ajuda?',
            contactSupport: 'Entre em contacto com o suporte:',
            automaticEmail: 'Este é um email automático, por favor não responda.',
            copyright: '© {year} ISLA Gaia - Biblioteca Digital'
        }
    },
    en: {
        resetPassword: {
            subject: 'Password Reset - ISLA Gaia',
            title: 'Recover Password',
            subtitle: "Don't worry, we'll help you!",
            greeting: 'Hello',
            message: 'We received a request to reset your password for your account at',
            libraryName: 'ISLA Gaia Digital Library',
            ifAccountExists: '. If an account exists with this email address, you can reset your password by clicking the button below:',
            buttonText: 'Reset Password',
            cantClick: "If you can't click the button, copy and paste this link:",
            importantInfo: 'Important Information',
            validFor15: 'This link is valid for',
            fifteenMinutes: '15 minutes',
            onlyOnce: 'Can only be used',
            once: 'once',
            notYou: 'Not you?',
            ignoreEmail: 'Ignore this email',
            currentPasswordSafe: 'Your current password remains',
            safe: 'safe',
            securityTip: 'Security Tip:',
            neverShare: 'Never share your password with anyone. The ISLA Gaia team will',
            neverAsk: 'never',
            neverAskContinued: 'ask for your password by email.',
            automaticEmail: 'This is an automatic email, please do not reply.',
            copyright: '© {year} ISLA Gaia - Digital Library'
        },
        passwordChanged: {
            subject: 'Password Successfully Changed - ISLA Gaia',
            title: 'Password Reset!',
            subtitle: 'Your account is now secure',
            greeting: 'Hello',
            message: 'Your password for',
            libraryName: 'ISLA Gaia Digital Library',
            wasChanged: 'has been successfully changed.',
            changeCompleted: 'Change Completed',
            yourAccountProtected: 'Your account is protected',
            noActionNeeded: 'No additional action is needed. You can log in normally with your new password.',
            notYou: 'Was it not you?',
            accountCompromised: 'If you',
            didNot: 'did not',
            accountCompromisedContinued: 'make this change, your account may be compromised. Please contact',
            immediately: 'immediately',
            techSupport: 'ISLA Gaia technical support.',
            needHelp: 'Need help?',
            contactSupport: 'Contact support:',
            automaticEmail: 'This is an automatic email, please do not reply.',
            copyright: '© {year} ISLA Gaia - Digital Library'
        }
    },
    es: {
        resetPassword: {
            subject: 'Restablecimiento de Contraseña - ISLA Gaia',
            title: 'Recuperar Contraseña',
            subtitle: 'No te preocupes, te ayudaremos.',
            greeting: 'Hola',
            message: 'Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en',
            libraryName: 'Biblioteca Digital ISLA Gaia',
            ifAccountExists: '. Si existe una cuenta con este correo electrónico, podrás restablecer tu contraseña haciendo clic en el botón de abajo:',
            buttonText: 'Restablecer Contraseña',
            cantClick: 'Si no puedes hacer clic en el botón, copia y pega este enlace:',
            importantInfo: 'Información Importante',
            validFor15: 'Este enlace es válido por',
            fifteenMinutes: '15 minutos',
            onlyOnce: 'Solo puede usarse',
            once: 'una vez',
            notYou: '¿No fuiste tú?',
            ignoreEmail: 'Ignora este correo',
            currentPasswordSafe: 'Tu contraseña actual sigue',
            safe: 'segura',
            securityTip: 'Consejo de Seguridad:',
            neverShare: 'Nunca compartas tu contraseña con nadie. El equipo de ISLA Gaia',
            neverAsk: 'nunca',
            neverAskContinued: 'te pedirá tu contraseña por correo electrónico.',
            automaticEmail: 'Este es un correo automático, por favor no respondas.',
            copyright: '© {year} ISLA Gaia - Biblioteca Digital'
        },
        passwordChanged: {
            subject: 'Contraseña Cambiada con Éxito - ISLA Gaia',
            title: '¡Contraseña Restablecida!',
            subtitle: 'Tu cuenta está ahora segura',
            greeting: 'Hola',
            message: 'Tu contraseña de',
            libraryName: 'Biblioteca Digital ISLA Gaia',
            wasChanged: 'se ha cambiado correctamente.',
            changeCompleted: 'Cambio Completado',
            yourAccountProtected: 'Tu cuenta está protegida',
            noActionNeeded: 'No necesitas realizar ninguna acción adicional. Puedes iniciar sesión con tu nueva contraseña.',
            notYou: '¿No fuiste tú?',
            accountCompromised: 'Si',
            didNot: 'no',
            accountCompromisedContinued: 'realizaste este cambio, tu cuenta podría estar comprometida. Por favor contacta',
            immediately: 'de inmediato',
            techSupport: 'al soporte técnico de ISLA Gaia.',
            needHelp: '¿Necesitas ayuda?',
            contactSupport: 'Contacta al soporte:',
            automaticEmail: 'Este es un correo automático, por favor no respondas.',
            copyright: '© {year} ISLA Gaia - Biblioteca Digital'
        }
    },
    fr: {
        resetPassword: {
            subject: 'Réinitialisation du mot de passe - ISLA Gaia',
            title: 'Récupérer le mot de passe',
            subtitle: "Ne vous inquiétez pas, nous allons vous aider !",
            greeting: 'Bonjour',
            message: 'Nous avons reçu une demande de réinitialisation du mot de passe pour votre compte sur',
            libraryName: 'Bibliothèque numérique ISLA Gaia',
            ifAccountExists: ". Si un compte existe avec cette adresse e-mail, vous pouvez réinitialiser votre mot de passe en cliquant sur le bouton ci-dessous :",
            buttonText: 'Réinitialiser le mot de passe',
            cantClick: "Si vous ne pouvez pas cliquer sur le bouton, copiez et collez ce lien :",
            importantInfo: 'Informations importantes',
            validFor15: 'Ce lien est valable pendant',
            fifteenMinutes: '15 minutes',
            onlyOnce: 'Peut être utilisé',
            once: 'une seule fois',
            notYou: 'Ce n’était pas vous ?',
            ignoreEmail: 'Ignorez cet e-mail',
            currentPasswordSafe: 'Votre mot de passe actuel reste',
            safe: 'sécurisé',
            securityTip: 'Conseil de sécurité :',
            neverShare: 'Ne partagez jamais votre mot de passe avec qui que ce soit. L’équipe ISLA Gaia ne vous demandera',
            neverAsk: 'jamais',
            neverAskContinued: 'votre mot de passe par e-mail.',
            automaticEmail: "Ceci est un e-mail automatique, veuillez ne pas y répondre.",
            copyright: '© {year} ISLA Gaia - Bibliothèque numérique'
        },
        passwordChanged: {
            subject: 'Mot de passe modifié avec succès - ISLA Gaia',
            title: 'Réinitialisation du mot de passe !',
            subtitle: 'Votre compte est maintenant sécurisé',
            greeting: 'Bonjour',
            message: 'Votre mot de passe pour',
            libraryName: 'Bibliothèque numérique ISLA Gaia',
            wasChanged: 'a été modifié avec succès.',
            changeCompleted: 'Changement effectué',
            yourAccountProtected: 'Votre compte est protégé',
            noActionNeeded: 'Aucune autre action n’est requise. Vous pouvez vous connecter normalement avec votre nouveau mot de passe.',
            notYou: 'Ce n’était pas vous ?',
            accountCompromised: 'Si vous',
            didNot: 'n’avez pas',
            accountCompromisedContinued: 'effectué ce changement, votre compte peut être compromis. Veuillez contacter',
            immediately: 'immédiatement',
            techSupport: 'le support technique ISLA Gaia.',
            needHelp: 'Besoin d’aide ?',
            contactSupport: 'Contactez le support :',
            automaticEmail: "Ceci est un e-mail automatique, veuillez ne pas y répondre.",
            copyright: '© {year} ISLA Gaia - Bibliothèque numérique'
        }
    }
};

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
     * - Success: Logs "✅ Servidor de email pronto e verificado"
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

        console.log('🔧 Configuração de email:', {
            host: emailConfig.host,
            port: emailConfig.port,
            secure: emailConfig.secure,
            user: emailConfig.auth.user
        });

        this.transporter = nodemailer.createTransport(emailConfig);

        // Verificar configuração ao inicializar (não bloquear)
        this.transporter.verify()
            .then(() => {
                console.log('✅ Servidor de email pronto e verificado');
            })
            .catch((error) => {
                console.error('❌ Erro na configuração do email:', error.message);
                console.warn('⚠️ Servidor de email pode não estar disponível, mas a aplicação continuará');
            });
    }

    /**
     * Sends a beautifully formatted password reset email with security information.
     * Supports multiple languages (PT, EN, ES, FR) with fully translated content.
     * Includes HTML email with inline styles for maximum compatibility.
     *
     * @async
     * @param {string} email - Recipient's email address
     * @param {string} resetToken - Unique password reset token (JWT or random string)
     * @param {string} userName - User's display name for personalization (can be null/undefined)
     * @param {string} [language='pt'] - Language code for email content ('pt', 'en', 'es', 'fr')
     * @returns {Promise<Object>} Result object with success status and message ID
     * @returns {boolean} return.success - True if email sent successfully
     * @returns {string} return.messageId - Nodemailer message ID for tracking
     * @returns {Object} return.info - Full nodemailer response info
     *
     * @throws {Error} Throws with descriptive message if email send fails
     *
     * @sideEffects
     * - Sends HTML and plain text email via SMTP
     * - Logs detailed information about email send attempt
     * - Constructs reset URL using FRONTEND_URL environment variable
     * - Uses emailTranslations object for multilingual support
     *
     * @remarks
     * Email features:
     * - Responsive HTML design with gradient backgrounds
     * - Lock icon and visual indicators
     * - Red CTA button with shadow effects
     * - Important information box with:
     *   - 15-minute expiration warning
     *   - Single-use token notice
     *   - Current password safety assurance
     * - Security tip box
     * - Plain text fallback for email clients without HTML support
     *
     * Reset URL format:
     * - {FRONTEND_URL}/recuperar-senha?token={resetToken}
     * - Token should be validated on backend before allowing password reset
     *
     * Token security considerations:
     * - Tokens should expire after 15 minutes (mentioned in email)
     * - Tokens should be single-use only
     * - Use cryptographically secure random generation or signed JWTs
     *
     * Logging:
     * - Logs recipient email
     * - Logs reset URL (helpful for debugging, but consider security implications in production)
     * - Logs messageId, response, accepted, and rejected arrays
     * - Logs detailed error information on failure
     *
     * @example
     * try {
     *   const result = await emailService.sendPasswordResetEmail(
     *     'user@example.com',
     *     'abc123token',
     *     'João Silva',
     *     'pt'
     *   );
     *   console.log('Email sent:', result.messageId);
     * } catch (error) {
     *   console.error('Failed to send email:', error.message);
     * }
     *
     * @example
     * // Send in English without user name
     * await emailService.sendPasswordResetEmail(
     *   'user@example.com',
     *   'token123',
     *   null,
     *   'en'
     * );
     */
    async sendPasswordResetEmail(email, resetToken, userName, language = 'pt') {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const resetUrl = `${frontendUrl}/recuperar-senha?token=${resetToken}`;
        const imageBaseUrl = `${frontendUrl}/images/email`;
        const t = emailTranslations[language] || emailTranslations.pt;
        const content = t.resetPassword;

        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: content.subject,
            html: `
<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Redefinição de Palavra-passe</title>
    
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f5f5f5 100%); min-height: 100vh;">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 0; padding: 40px 20px;">
        <tr>
            <td align="center">
                <!-- Main Container -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1); overflow: hidden;">

                    <!-- Icon & Title Section -->
                    <tr>
                        <td style="padding: 48px 40px 32px; text-align: center;">
                            <div style="display: inline-block; width: 80px; height: 80px; background: linear-gradient(135deg, #c7072c 0%, #a5061f 100%); border-radius: 20px; box-shadow: 0 8px 20px rgba(199, 7, 44, 0.3); margin-bottom: 24px; line-height: 80px; text-align: center;">
                                <img src="${imageBaseUrl}/lock-white.png" alt="Lock" width="40" height="40" style="display: inline-block; vertical-align: middle;">
                            </div>
                            <h1 style="margin: 0 0 12px; font-size: 28px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.5px;">
                                ${content.title}
                            </h1>
                            <p style="margin: 0; font-size: 15px; color: #8c8c8c;">
                                ${content.subtitle}
                            </p>
                        </td>
                    </tr>

                    <!-- Content Section -->
                    <tr>
                        <td style="padding: 0 40px 40px;">
                            <p style="margin: 0 0 24px; font-size: 16px; line-height: 1.6; color: #404040;">
                                ${content.greeting}${userName ? ` <strong>${userName}</strong>` : ''},
                            </p>
                            <p style="margin: 0 0 32px; font-size: 15px; line-height: 1.7; color: #5f6368;">
                                ${content.message} <strong>${content.libraryName}</strong>${content.ifAccountExists}
                            </p>

                            <!-- CTA Button -->
                            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                                <tr>
                                    <td align="center" style="padding: 0 0 32px;">
                                        <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(135deg, #c7072c 0%, #a5061f 100%); color: #ffffff; font-size: 16px; font-weight: 600; text-decoration: none; padding: 16px 48px; border-radius: 12px; box-shadow: 0 4px 12px rgba(199, 7, 44, 0.3); transition: all 0.3s ease;">
                                            ${content.buttonText}
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Alternative Link -->
                            <div style="background: linear-gradient(135deg, #f8f9fa 0%, #e8eaed 100%); border-radius: 12px; padding: 20px; margin-bottom: 32px;">
                                <p style="margin: 0 0 12px; font-size: 13px; font-weight: 600; color: #5f6368;">
                                    ${content.cantClick}
                                </p>
                                <p style="margin: 0; word-break: break-all; font-size: 12px; color: #8c8c8c; background-color: #ffffff; padding: 12px; border-radius: 8px; border: 1px solid #e8eaed;">
                                    ${resetUrl}
                                </p>
                            </div>

                            <!-- Important Info Box -->
                            <div style="background: linear-gradient(135deg, #fff5f5 0%, #ffe5e5 100%); border-left: 4px solid #c7072c; border-radius: 12px; padding: 24px; margin-bottom: 32px;">
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                                    <tr>
                                        <td style="padding-bottom: 16px;">
                                            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                                <tr>
                                                    <td style="vertical-align: middle; padding-right: 8px;">
                                                        <img src="${imageBaseUrl}/alert-triangle-red.png" alt="Warning" width="18" height="18" style="display: inline-block; vertical-align: middle;">
                                                    </td>
                                                    <td style="vertical-align: middle;">
                                                        <span style="font-size: 15px; font-weight: 700; color: #c7072c;">${content.importantInfo}</span>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0;">
                                            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                                <tr>
                                                    <td style="vertical-align: middle; padding-right: 8px;">
                                                        <img src="${imageBaseUrl}/clock-gray.png" alt="Clock" width="16" height="16" style="display: inline-block; vertical-align: middle;">
                                                    </td>
                                                    <td style="vertical-align: middle;">
                                                        <span style="font-size: 14px; color: #5f6368;">${content.validFor15} <strong>${content.fifteenMinutes}</strong></span>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0;">
                                            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                                <tr>
                                                    <td style="vertical-align: middle; padding-right: 8px;">
                                                        <img src="${imageBaseUrl}/lock-gray.png" alt="Lock" width="16" height="16" style="display: inline-block; vertical-align: middle;">
                                                    </td>
                                                    <td style="vertical-align: middle;">
                                                        <span style="font-size: 14px; color: #5f6368;">${content.onlyOnce} <strong>${content.once}</strong></span>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0;">
                                            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                                <tr>
                                                    <td style="vertical-align: middle; padding-right: 8px;">
                                                        <img src="${imageBaseUrl}/x-gray.png" alt="X" width="16" height="16" style="display: inline-block; vertical-align: middle;">
                                                    </td>
                                                    <td style="vertical-align: middle;">
                                                        <span style="font-size: 14px; color: #5f6368;">${content.notYou} <strong>${content.ignoreEmail}</strong></span>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0;">
                                            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                                <tr>
                                                    <td style="vertical-align: middle; padding-right: 8px;">
                                                        <img src="${imageBaseUrl}/check-circle-gray.png" alt="Check" width="16" height="16" style="display: inline-block; vertical-align: middle;">
                                                    </td>
                                                    <td style="vertical-align: middle;">
                                                        <span style="font-size: 14px; color: #5f6368;">${content.currentPasswordSafe} <strong>${content.safe}</strong></span>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Security Tip -->
                            <div style="background: linear-gradient(135deg, #e7f3ff 0%, #d4e9ff 100%); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                    <tr>
                                        <td style="vertical-align: top; padding-right: 8px;">
                                            <img src="${imageBaseUrl}/shield-blue.png" alt="Shield" width="16" height="16" style="display: inline-block; vertical-align: top; margin-top: 2px;">
                                        </td>
                                        <td style="vertical-align: top;">
                                            <p style="margin: 0; font-size: 13px; color: #1a5490; line-height: 1.6;">
                                                <strong>${content.securityTip}</strong> ${content.neverShare} <strong>${content.neverAsk}</strong> ${content.neverAskContinued}
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding: 32px 40px; border-top: 1px solid #e8eaed; text-align: center; background: linear-gradient(180deg, #ffffff 0%, #f8f9fa 100%);">
                            <p style="margin: 0 0 8px; font-size: 13px; color: #8c8c8c;">
                                ${content.automaticEmail}
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #b3b3b3;">
                                ${content.copyright.replace('{year}', new Date().getFullYear())}
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
            `,
            text: `
Redefinição de Palavra-passe

Olá${userName ? ` ${userName}` : ''},

Recebemos um pedido para redefinir a palavra-passe da sua conta na Biblioteca Digital ISLA Gaia.

Se existir uma conta associada a este endereço de email, pode redefinir a sua palavra-passe usando o seguinte link:

${resetUrl}

IMPORTANTE:
- Este link é válido por apenas 15 minutos
- Só pode ser usado uma vez
- Se não solicitou esta redefinição, ignore este email
- A sua palavra-passe atual permanece segura até que seja alterada

Dica de Segurança: Nunca partilhe a sua palavra-passe com ninguém. A equipa do ISLA Gaia nunca solicitará a sua palavra-passe por email.

Este é um email automático, por favor não responda.
© ${new Date().getFullYear()} ISLA Gaia - Biblioteca Digital
            `
        };

        try {
            console.log('📧 Enviando email para:', email);
            console.log('🔗 Link de reset:', resetUrl);

            const info = await this.transporter.sendMail(mailOptions);

            console.log('✅ Email de reset enviado com sucesso!');
            console.log('   Message ID:', info.messageId);
            console.log('   Response:', info.response);
            console.log('   Accepted:', info.accepted);
            console.log('   Rejected:', info.rejected);

            return { success: true, messageId: info.messageId, info };
        } catch (error) {
            console.error('❌ Erro ao enviar email de reset:', error);
            console.error('   Código:', error.code);
            console.error('   Command:', error.command);
            console.error('   Response:', error.response);
            throw new Error(`Não foi possível enviar o email: ${error.message}`);
        }
    }

    /**
     * Sends a confirmation email after successful password change.
     * Security notification to alert users of account changes.
     * Includes warning section if the change wasn't made by the user.
     *
     * @async
     * @param {string} email - Recipient's email address
     * @param {string} userName - User's display name for personalization (can be null/undefined)
     * @param {string} [language='pt'] - Language code for email content ('pt', 'en', 'es', 'fr')
     * @returns {Promise<Object>} Result object with success status
     * @returns {boolean} return.success - True if email sent successfully
     * @returns {string} [return.messageId] - Nodemailer message ID (only on success)
     * @returns {string} [return.error] - Error message (only on failure)
     *
     * @sideEffects
     * - Sends HTML and plain text email via SMTP
     * - Logs success or error messages to console
     * - Does not throw errors (fail-safe design)
     *
     * @remarks
     * Email features:
     * - Green success theme (vs red for password reset)
     * - Check circle icon for positive confirmation
     * - Timestamp of password change
     * - Blue info box confirming account is protected
     * - Red warning box if user didn't make the change
     * - Support contact information
     * - Responsive HTML design
     *
     * Security considerations:
     * - Always send this notification after password changes
     * - Helps users detect unauthorized access attempts
     * - Provides immediate contact information for compromised accounts
     * - Include timestamp so users can verify the change matches their action
     *
     * Error handling:
     * - Does not throw errors (password has already been changed)
     * - Returns {success: false, error: message} on failure
     * - Logs error to console
     * - This is intentional: password change succeeded, email is secondary
     *
     * Timing:
     * - Send immediately after password change
     * - Don't delay or queue - security notifications should be instant
     *
     * @example
     * const result = await emailService.sendPasswordChangedNotification(
     *   'user@example.com',
     *   'João Silva',
     *   'pt'
     * );
     * if (result.success) {
     *   console.log('Notification sent');
     * } else {
     *   console.log('Failed but password was changed:', result.error);
     * }
     *
     * @example
     * // Send notification in French
     * await emailService.sendPasswordChangedNotification(
     *   'user@example.com',
     *   'Jean Dupont',
     *   'fr'
     * );
     */
    async sendPasswordChangedNotification(email, userName, language = 'pt') {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const imageBaseUrl = `${frontendUrl}/images/email`;
        const t = emailTranslations[language] || emailTranslations.pt;
        const content = t.passwordChanged;

        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: content.subject,
            html: `
<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Palavra-passe Alterada</title>
    
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f5f5f5 100%); min-height: 100vh;">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 0; padding: 40px 20px;">
        <tr>
            <td align="center">
                <!-- Main Container -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1); overflow: hidden;">


                    <!-- Icon & Title Section -->
                    <tr>
                        <td style="padding: 48px 40px 32px; text-align: center;">
                            <div style="display: inline-block; width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 20px; box-shadow: 0 8px 20px rgba(16, 185, 129, 0.3); margin-bottom: 24px; line-height: 80px; text-align: center;">
                                <img src="${imageBaseUrl}/check-circle-white.png" alt="Check" width="40" height="40" style="display: inline-block; vertical-align: middle;">
                            </div>
                            <h1 style="margin: 0 0 12px; font-size: 28px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.5px;">
                                ${content.title}
                            </h1>
                            <p style="margin: 0; font-size: 15px; color: #8c8c8c;">
                                ${content.subtitle}
                            </p>
                        </td>
                    </tr>

                    <!-- Content Section -->
                    <tr>
                        <td style="padding: 0 40px 40px;">
                            <p style="margin: 0 0 24px; font-size: 16px; line-height: 1.6; color: #404040;">
                                ${content.greeting}${userName ? ` <strong>${userName}</strong>` : ''},
                            </p>
                            <p style="margin: 0 0 32px; font-size: 15px; line-height: 1.7; color: #5f6368;">
                                ${content.message} <strong>${content.libraryName}</strong> ${content.wasChanged}
                            </p>

                            <!-- Success Box -->
                            <div style="background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); border-left: 4px solid #10b981; border-radius: 12px; padding: 24px; margin-bottom: 32px;">
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                                    <tr>
                                        <td style="padding-right: 16px; vertical-align: middle; width: 40px;">
                                            <div style="width: 40px; height: 40px; background: #10b981; border-radius: 10px; text-align: center; line-height: 40px;">
                                                <img src="${imageBaseUrl}/check-white.png" alt="Check" width="24" height="24" style="display: inline-block; vertical-align: middle;">
                                            </div>
                                        </td>
                                        <td style="vertical-align: middle;">
                                            <p style="margin: 0 0 8px; font-size: 15px; font-weight: 700; color: #065f46;">
                                                ${content.changeCompleted}
                                            </p>
                                            <p style="margin: 0; font-size: 13px; color: #047857;">
                                                ${new Date().toLocaleString('pt-PT', {
                                                    dateStyle: 'full',
                                                    timeStyle: 'short'
                                                })}
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Security Info -->
                            <div style="background: linear-gradient(135deg, #e7f3ff 0%, #d4e9ff 100%); border-radius: 12px; padding: 20px; margin-bottom: 32px;">
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                    <tr>
                                        <td style="vertical-align: top; padding-right: 8px;">
                                            <img src="${imageBaseUrl}/shield-blue.png" alt="Shield" width="16" height="16" style="display: inline-block; vertical-align: top; margin-top: 2px;">
                                        </td>
                                        <td style="vertical-align: top;">
                                            <p style="margin: 0 0 12px; font-size: 13px; color: #1a5490; line-height: 1.6;">
                                                <strong>${content.yourAccountProtected}</strong>
                                            </p>
                                            <p style="margin: 0; font-size: 13px; color: #3b82f6; line-height: 1.6;">
                                                ${content.noActionNeeded}
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Warning Box -->
                            <div style="background: linear-gradient(135deg, #fff5f5 0%, #ffe5e5 100%); border-left: 4px solid #c7072c; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                    <tr>
                                        <td style="vertical-align: top; padding-right: 8px;">
                                            <img src="${imageBaseUrl}/alert-triangle-red-18.png" alt="Warning" width="18" height="18" style="display: inline-block; vertical-align: top; margin-top: 2px;">
                                        </td>
                                        <td style="vertical-align: top;">
                                            <p style="margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #c7072c;">
                                                ${content.notYou}
                                            </p>
                                            <p style="margin: 0; font-size: 14px; color: #5f6368; line-height: 1.6;">
                                                ${content.accountCompromised} <strong>${content.didNot}</strong> ${content.accountCompromisedContinued} <strong>${content.immediately}</strong> ${content.techSupport}
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Support Contact -->
                            <div style="background: #f8f9fa; border-radius: 12px; padding: 20px; text-align: center;">
                                <p style="margin: 0 0 12px; font-size: 13px; color: #5f6368;">
                                    <strong>${content.needHelp}</strong>
                                </p>
                                <p style="margin: 0; font-size: 13px; color: #8c8c8c;">
                                    ${content.contactSupport} <a href="mailto:biblioteca@islagaia.pt" style="color: #c7072c; text-decoration: none; font-weight: 600;">biblioteca@islagaia.pt</a>
                                </p>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding: 32px 40px; border-top: 1px solid #e8eaed; text-align: center; background: linear-gradient(180deg, #ffffff 0%, #f8f9fa 100%);">
                            <p style="margin: 0 0 8px; font-size: 13px; color: #8c8c8c;">
                                ${content.automaticEmail}
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #b3b3b3;">
                                ${content.copyright.replace('{year}', new Date().getFullYear())}
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
            `,
            text: `
Palavra-passe Alterada com Sucesso

Olá${userName ? ` ${userName}` : ''},

A sua palavra-passe foi alterada com sucesso em ${new Date().toLocaleString('pt-PT')}.

NÃO FOI VOCÊ?
Se não realizou esta alteração, a sua conta pode estar comprometida.
Por favor, contacte imediatamente o suporte técnico.

Este é um email automático, por favor não responda.
© ${new Date().getFullYear()} ISLA Gaia - Biblioteca Digital
            `
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('Email de confirmação de alteração enviado:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('Erro ao enviar email de confirmação:', error.message);
            // Não lançar erro aqui, pois a senha já foi alterada
            return { success: false, error: error.message };
        }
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
                urgentNotice: daysRemaining <= 0 ? 'Este livro está em atraso e pode estar sujeito a multa.' : null,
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

        const t = translations[language] || translations.pt;
        const dueDateFormatted = new Date(dueDate).toLocaleDateString(
            language === 'pt' ? 'pt-PT' : language === 'en' ? 'en-US' : language === 'es' ? 'es-ES' : 'fr-FR',
            { year: 'numeric', month: 'long', day: 'numeric' }
        );

        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: t.subject,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                </head>
                <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
                    <!-- Header -->
                    <div style="background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); padding: 40px 20px; border-radius: 10px 10px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">${t.daysRemainingLabel}</h1>
                        <p style="color: #dbeafe; margin: 10px 0 0 0; font-size: 16px;">${t.reminderMessage}</p>
                    </div>

                    <!-- Main Content -->
                    <div style="background: white; padding: 40px 20px; border-radius: 0 0 10px 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                        <p style="font-size: 16px; color: #374151; margin: 0 0 20px 0;">${t.greeting},</p>

                        <!-- Book Card -->
                        <div style="background: #f3f4f6; border-left: 4px solid ${daysRemaining <= 0 ? '#dc2626' : '#2563eb'}; padding: 20px; border-radius: 5px; margin: 20px 0;">
                            <p style="color: ${daysRemaining <= 0 ? '#7f1d1d' : '#1e40af'}; font-size: 18px; font-weight: bold; margin: 0 0 10px 0;">${t.bookTitle}</p>
                            <p style="color: #6b7280; font-size: 14px; margin: 5px 0;">
                                <strong>${t.dueDateLabel}</strong> ${dueDateFormatted}
                            </p>
                        </div>

                        <!-- Urgent Notice for Overdue -->
                        ${t.urgentNotice ? `
                        <div style="background: #fee2e2; border-left: 4px solid #dc2626; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p style="color: #7f1d1d; font-size: 14px; margin: 0; font-weight: 500;">${t.urgentNotice}</p>
                        </div>
                        ` : ''}

                        <!-- Action Button -->
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${frontendUrl}/meus-emprestimos" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
                                ${t.actionText}
                            </a>
                        </div>

                        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">

                        <!-- Footer -->
                        <p style="color: #6b7280; font-size: 12px; margin: 0; text-align: center;">
                            ${t.footer}<br>
                            © ${new Date().getFullYear()} ISLA Gaia - Biblioteca Digital<br>
                            Este é um email automático, por favor não responda.
                        </p>
                    </div>
                </body>
                </html>
            `,
            text: `${t.greeting},\n\n${t.reminderMessage}\n\nLivro: ${t.bookTitle}\n${t.dueDateLabel} ${dueDateFormatted}\n\n${t.urgentNotice ? t.urgentNotice + '\n\n' : ''}Ver empréstimos: ${frontendUrl}/meus-emprestimos\n\n${t.footer}`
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

        const t = translations[language] || translations.pt;

        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: t.subject,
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
                        <p style="font-size: 16px; color: #374151; margin: 0 0 20px 0;">${t.greeting},</p>

                        <p style="font-size: 16px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">${t.message}</p>

                        <!-- Card do Livro -->
                        <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 20px; border-radius: 5px; margin: 20px 0;">
                            <p style="color: #047857; font-size: 18px; font-weight: bold; margin: 0;">${t.book}</p>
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
