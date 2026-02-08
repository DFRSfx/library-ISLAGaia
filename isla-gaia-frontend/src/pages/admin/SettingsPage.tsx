import { useOutletContext } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { GlobalSettingsTab } from '../../components/admin/GlobalSettingsTab';

interface AdminOutletContext {
  user: any;
  announce: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function SettingsPage() {
  const { user, announce } = useOutletContext<AdminOutletContext>();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b border-gray-200 dark:border-dark-border pb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-isla-primary/10 rounded-lg">
            <Settings className="w-6 h-6 text-isla-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-text">
              Definições Globais
            </h1>
            <p className="text-gray-600 dark:text-dark-text-secondary mt-1">
              Configure as definições do sistema e limites globais
            </p>
          </div>
        </div>
      </div>

      {/* Settings Content */}
      <GlobalSettingsTab user={user} announce={announce} />
    </div>
  );
}
