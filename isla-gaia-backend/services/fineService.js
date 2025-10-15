const Loan = require('../models/Loan');
const Fine = require('../models/Fine');
const nodemailer = require('nodemailer');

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
    // Verificar empréstimos atrasados e criar multas
    static async processOverdueLoans() {
        try {
            console.log('A verificar empréstimos atrasados...');

            // Atualizar estado dos empréstimos atrasados
            await Loan.checkOverdue();

            // Obter empréstimos atrasados
            const overdueLoans = await Loan.getOverdueLoans();

            const finePerDay = parseFloat(process.env.FINE_PER_DAY) || 0.50;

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

    // Enviar notificação de atraso
    static async sendOverdueNotification(loan) {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM,
                to: loan.email,
                subject: 'Empréstimo em atraso - Biblioteca Universitária',
                html: `
                    <h2>Empréstimo em atraso</h2>
                    <p>Olá ${loan.user_nome},</p>
                    <p>O empréstimo do livro "<strong>${loan.titulo}</strong>" está em atraso.</p>
                    <p>Data prevista de devolução: ${new Date(loan.data_fim_prevista).toLocaleDateString('pt-PT')}</p>
                    <p>Por favor, devolva o livro o mais rápido possível para evitar acumulação de multas.</p>
                    <p>Multa por dia de atraso: €${process.env.FINE_PER_DAY || 0.50}</p>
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

    // Enviar lembrete 48h antes da devolução
    static async sendDueReminders() {
        try {
            const pool = require('../config/database');

            const [loans] = await pool.execute(
                `SELECT l.*, u.nome as user_nome, u.email, b.titulo
                 FROM loan l
                 INNER JOIN users u ON l.user_id = u.id
                 INNER JOIN copy c ON l.copy_id = c.id
                 INNER JOIN books b ON c.book_id = b.id
                 WHERE l.estado = 'activo'
                 AND l.data_fim_prevista BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 48 HOUR)`
            );

            for (const loan of loans) {
                const mailOptions = {
                    from: process.env.EMAIL_FROM,
                    to: loan.email,
                    subject: 'Lembrete de devolução - Biblioteca Universitária',
                    html: `
                        <h2>Lembrete de devolução</h2>
                        <p>Olá ${loan.user_nome},</p>
                        <p>Este é um lembrete de que o empréstimo do livro "<strong>${loan.titulo}</strong>" deve ser devolvido em breve.</p>
                        <p>Data de devolução: ${new Date(loan.data_fim_prevista).toLocaleDateString('pt-PT')}</p>
                        <br>
                        <p>Atenciosamente,<br>Biblioteca Universitária</p>
                    `
                };

                await transporter.sendMail(mailOptions);
                console.log(`Lembrete enviado para ${loan.email}`);
            }
        } catch (error) {
            console.error('Erro ao enviar lembretes:', error);
        }
    }
}

module.exports = FineService;
