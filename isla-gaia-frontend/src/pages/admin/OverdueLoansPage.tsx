import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { OverdueLoansView } from '../../components/admin/OverdueLoansView';

export const OverdueLoansPage: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Page Header - Simplificado e Limpo */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
          {t('secretary.overdueLoans') || 'Empréstimos em Atraso'}
        </h1>
        <p className="text-sm text-gray-500 dark:text-dark-text-muted mt-1">
          {t('adminPanel.overdueLoansDescription') || 'Monitorização e gestão de devoluções fora do prazo'}
        </p>
      </div>

      {/* Content */}
      <OverdueLoansView />
    </div>
  );
};

export default OverdueLoansPage;