import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Home, 
  BookOpen, 
  Calendar, 
  History, 
  Settings, 
  Users, 
  BarChart3,
  Plus,
  FileText
} from 'lucide-react';

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  roles?: string[];
}

const navItems: NavItem[] = [
  {
    to: '/',
    icon: <Home className="h-5 w-5" />,
    label: 'Início'
  },
  {
    to: '/catalog',
    icon: <BookOpen className="h-5 w-5" />,
    label: 'Catálogo'
  },
  {
    to: '/my-loans',
    icon: <Calendar className="h-5 w-5" />,
    label: 'Meus Empréstimos',
    roles: ['STUDENT', 'TEACHER']
  },
  {
    to: '/my-reservations',
    icon: <History className="h-5 w-5" />,
    label: 'Minhas Reservas',
    roles: ['STUDENT', 'TEACHER']
  },
  {
    to: '/loans',
    icon: <Calendar className="h-5 w-5" />,
    label: 'Gestão de Empréstimos',
    roles: ['LIBRARIAN', 'ADMIN']
  },
  {
    to: '/reservations',
    icon: <History className="h-5 w-5" />,
    label: 'Gestão de Reservas',
    roles: ['LIBRARIAN', 'ADMIN']
  },
  {
    to: '/add-book',
    icon: <Plus className="h-5 w-5" />,
    label: 'Adicionar Livro',
    roles: ['LIBRARIAN', 'ADMIN']
  },
  {
    to: '/reports',
    icon: <BarChart3 className="h-5 w-5" />,
    label: 'Relatórios',
    roles: ['LIBRARIAN', 'ADMIN']
  },
  {
    to: '/users',
    icon: <Users className="h-5 w-5" />,
    label: 'Utilizadores',
    roles: ['ADMIN']
  },
  {
    to: '/settings',
    icon: <Settings className="h-5 w-5" />,
    label: 'Configurações',
    roles: ['ADMIN']
  }
];

export const Sidebar: React.FC = () => {
  const { user, hasAnyRole } = useAuth();

  const filteredNavItems = navItems.filter(item => {
    if (!item.roles) return true;
    return hasAnyRole(item.roles);
  });

  return (
    <aside className="w-64 bg-white shadow-sm border-r border-gray-200 min-h-screen">
      <nav className="mt-8 px-4">
        <ul className="space-y-2">
          {filteredNavItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    isActive
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                {item.icon}
                <span className="ml-3">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};