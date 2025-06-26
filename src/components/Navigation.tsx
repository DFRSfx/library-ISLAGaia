import React from 'react';
import {
  BookOpen,
  Briefcase,
  Monitor,
  Plane,
  MessageCircle,
  Database,
  User,
  HelpCircle
} from 'lucide-react';

interface NavigationProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  announce: (message: string) => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentView,
  setCurrentView,
  announce
}) => {
  const navItems = [
    { id: 'catalog', label: 'Catálogo Geral', icon: BookOpen },
    { id: 'management', label: 'Gestão e Economia', icon: Briefcase },
    { id: 'technology', label: 'Tecnologia e Multimédia', icon: Monitor },
    { id: 'tourism', label: 'Turismo e Hotelaria', icon: Plane },
    { id: 'communication', label: 'Comunicação', icon: MessageCircle },
    { id: 'databases', label: 'Bases de Dados', icon: Database },
    { id: 'profile', label: 'Meus Empréstimos', icon: User },
    { id: 'help', label: 'Tutorial e Suporte', icon: HelpCircle }
  ];

  const handleNavigation = (viewId: string, label: string) => {
    setCurrentView(viewId);
    announce(`Navegando para ${label}`);
  };

  return (
    <nav
      id="main-navigation"
      className="main-nav bg-white dark:bg-dark-bg border-b border-gray-200 dark:border-dark-border shadow-sm sticky top-0 z-40"
      role="navigation"
      aria-label="Navegação principal"
    >
      <div className="container mx-auto px-4">
        <ul className="flex items-center space-x-1 overflow-x-auto">
          {navItems.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                onClick={() => handleNavigation(id, label)}
                className={`nav-item flex items-center space-x-2 px-4 py-3 text-sm font-medium rounded-t-lg transition-all duration-200 ${currentView === id
                    ? 'bg-isla-primary text-white border-b-2 border-isla-accent shadow-sm'
                    : 'text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary focus:text-isla-primary dark:focus:text-isla-accent focus:bg-gray-50 dark:focus:bg-dark-bg-tertiary'
                  } focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-inset`}
                aria-current={currentView === id ? 'page' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};