const nodemailer = require('nodemailer');
require('dotenv').config();

class EmailService {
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

    async sendPasswordResetEmail(email, resetToken, userName) {
        const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Redefinição de Palavra-passe',
            html: `
<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Redefinição de Palavra-passe</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
        <h2 style="color: #2c3e50; margin-top: 0;">Redefinição de Palavra-passe</h2>

        <p>Olá${userName ? ` ${userName}` : ''},</p>

        <p>Recebemos um pedido para redefinir a palavra-passe da sua conta na Biblioteca Digital ISLA Gaia.</p>

        <p>Se existir uma conta associada a este endereço de email, pode redefinir a sua palavra-passe clicando no botão abaixo:</p>

        <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}"
               style="background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Redefinir Palavra-passe
            </a>
        </div>

        <p style="color: #7f8c8d; font-size: 14px;">
            Se não conseguir clicar no botão, copie e cole o seguinte link no seu navegador:
        </p>
        <p style="word-break: break-all; color: #7f8c8d; font-size: 12px; background-color: #fff; padding: 10px; border-radius: 3px;">
            ${resetUrl}
        </p>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #e74c3c; font-weight: bold; margin-bottom: 10px;">⚠️ Importante:</p>
            <ul style="color: #7f8c8d; font-size: 14px;">
                <li>Este link é válido por apenas 15 minutos</li>
                <li>Só pode ser usado uma vez</li>
                <li>Se não solicitou esta redefinição, ignore este email</li>
                <li>A sua palavra-passe atual permanece segura até que seja alterada</li>
            </ul>
        </div>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #7f8c8d; font-size: 12px;">
            <p><strong>Dica de Segurança:</strong> Nunca partilhe a sua palavra-passe com ninguém. A equipa do ISLA Gaia nunca solicitará a sua palavra-passe por email.</p>
        </div>

        <div style="margin-top: 30px; text-align: center; color: #95a5a6; font-size: 12px;">
            <p>Este é um email automático, por favor não responda.</p>
            <p>© ${new Date().getFullYear()} ISLA Gaia - Biblioteca Digital</p>
        </div>
    </div>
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

    async sendPasswordChangedNotification(email, userName) {
        const mailOptions = {
            from: `"${process.env.EMAIL_FROM_NAME || 'ISLA Gaia Library'}" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Palavra-passe Alterada com Sucesso',
            html: `
<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Palavra-passe Alterada</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
        <h2 style="color: #27ae60; margin-top: 0;">✅ Palavra-passe Alterada com Sucesso</h2>

        <p>Olá${userName ? ` ${userName}` : ''},</p>

        <p>A sua palavra-passe foi alterada com sucesso.</p>

        <div style="background-color: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #155724;">
                <strong>✓</strong> A alteração foi concluída em ${new Date().toLocaleString('pt-PT')}
            </p>
        </div>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #e74c3c; font-weight: bold;">⚠️ Não foi você?</p>
            <p style="color: #7f8c8d; font-size: 14px;">
                Se não realizou esta alteração, a sua conta pode estar comprometida.
                Por favor, contacte imediatamente o suporte técnico.
            </p>
        </div>

        <div style="margin-top: 30px; text-align: center; color: #95a5a6; font-size: 12px;">
            <p>Este é um email automático, por favor não responda.</p>
            <p>© ${new Date().getFullYear()} ISLA Gaia - Biblioteca Digital</p>
        </div>
    </div>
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
}

module.exports = new EmailService();
