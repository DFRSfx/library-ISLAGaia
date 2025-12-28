/**
 * Calcula o número de dias restantes até uma data
 * @param dueDate - Data de vencimento
 * @returns Número de dias (negativo se atrasado)
 */
export const calculateDaysRemaining = (dueDate: string | Date): number => {
    const due = new Date(dueDate);
    const today = new Date();
    due.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

/**
 * Retorna classes de cor baseadas nos dias restantes
 * Verde: > 5 dias, Amarelo: 2-5 dias, Vermelho: < 2 dias
 */
export const getDueDateColor = (daysRemaining: number): string => {
    if (daysRemaining < 0) {
        return 'text-red-800 bg-red-50 dark:bg-red-900/20 dark:text-red-300';
    }
    if (daysRemaining <= 2) {
        return 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400';
    }
    if (daysRemaining <= 5) {
        return 'text-yellow-700 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-300';
    }
    return 'text-green-700 bg-green-50 dark:bg-green-900/20 dark:text-green-300';
};

/**
 * Formata o texto de dias restantes em linguagem natural
 */
export const formatDaysRemaining = (daysRemaining: number, t: (key: string) => string): string => {
    if (daysRemaining < 0) {
        const overdueDays = Math.abs(daysRemaining);
        return `${overdueDays} ${overdueDays === 1 ? t('loan.dayOverdue') : t('loan.daysOverdue')}`;
    }
    if (daysRemaining === 0) return t('loan.dueToday');
    if (daysRemaining === 1) return t('loan.dueTomorrow');
    return `${daysRemaining} ${t('loan.daysRemaining')}`;
};
