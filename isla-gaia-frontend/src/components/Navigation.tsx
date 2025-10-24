import React, { useRef, useEffect, useState } from 'react';
import {
  BookOpen,
  Database,
  User,
  HelpCircle,
  Settings,
  ChevronLeft,
  ChevronRight,
  FolderOpen
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface NavigationProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  announce: (message: string) => void;
  user?: any;
}

interface Category {
  id: number;
  name: string;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentView,
  setCurrentView,
  announce,
  user
}) => {
  const navRef = useRef<HTMLUListElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const { t } = useLanguage();

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  // Fetch categories from backend
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        // Fetch categories from the backend
        const response = await fetch(`${API_BASE_URL}/categories`);
        if (response.ok) {
          const data = await response.json();

          // Get up to 6 categories (increased from 4)
          const categoriesArray = data.slice(0, 6).map((cat: any) => ({
            id: cat.id,
            name: cat.nome
          }));

          setCategories(categoriesArray);
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };

    fetchCategories();
  }, []);

  const baseNavItems = [
    { id: 'catalog', label: t('nav.catalog'), shortLabel: t('nav.catalog'), icon: BookOpen },
    ...categories.map(cat => ({
      id: `category-${cat.id}`,
      label: cat.name,
      shortLabel: cat.name.split(' ')[0],
      icon: FolderOpen,
      category: cat.name
    })),
    { id: 'databases', label: t('nav.databases'), shortLabel: t('nav.databases').split(' ')[0], icon: Database },
  ];

  // Add user-specific items
  const navItems = [
    ...baseNavItems,
    ...(user ? [
      {
        id: user.accountType === 'admin' ? 'admin' : 'profile',
        label: user.accountType === 'admin' ? t('adminPanel.title') : t('userProfile.title'),
        shortLabel: user.accountType === 'admin' ? 'Admin' : t('header.profile').split(' ')[0],
        icon: user.accountType === 'admin' ? Settings : User
      }
    ] : []),
    { id: 'help', label: t('help.title'), shortLabel: t('nav.help'), icon: HelpCircle }
  ];

  const checkScrollButtons = () => {
    if (navRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = navRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth);
    }
  };

  const scrollNav = (direction: 'left' | 'right') => {
    if (navRef.current) {
      const scrollAmount = 200;
      const newScrollLeft = direction === 'left'
        ? navRef.current.scrollLeft - scrollAmount
        : navRef.current.scrollLeft + scrollAmount;

      navRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    checkScrollButtons();
    const handleResize = () => checkScrollButtons();
    const handleScroll = () => checkScrollButtons();

    window.addEventListener('resize', handleResize);
    if (navRef.current) {
      navRef.current.addEventListener('scroll', handleScroll);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (navRef.current) {
        navRef.current.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  const handleNavigation = (viewId: string, label: string) => {
    // Check if user has permission for admin area
    if (viewId === 'admin' && (!user || user.accountType !== 'admin')) {
      announce('Acesso negado - apenas administradores podem aceder a esta área');
      return;
    }

    setCurrentView(viewId);
    announce(`Navegando para ${label}`);

    // Scroll the active item into view
    setTimeout(() => {
      const activeItem = document.querySelector(`[data-nav-id="${viewId}"]`);
      if (activeItem && navRef.current) {
        activeItem.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center'
        });
      }
    }, 100);
  };

  return (
    <nav
      id="main-navigation"
      className="main-nav bg-white dark:bg-dark-bg border-b border-gray-200 dark:border-dark-border shadow-sm sticky top-0 z-40"
      role="navigation"
      aria-label="Navegação principal"
    >
      <div className="container mx-auto px-4">
        {/* Desktop Navigation */}
        <ul className="hidden md:flex items-center space-x-1 overflow-x-auto">
          {navItems.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                onClick={() => handleNavigation(id, label)}
                className={`nav-item flex items-center space-x-2 px-4 py-3 text-sm font-medium rounded-t-lg transition-all duration-200 ${currentView === id
                  ? 'bg-isla-primary text-white border-b-2 border-isla-accent shadow-sm'
                  : 'text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary focus:text-isla-primary dark:focus:text-isla-accent focus:bg-gray-50 dark:focus:bg-dark-bg-tertiary'
                  } focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-inset ${id === 'admin' ? 'bg-gradient-to-r from-isla-primary to-isla-secondary' : ''
                  }`}
                aria-current={currentView === id ? 'page' : undefined}
                title={id === 'admin' ? 'Painel de Administração' : label}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
                {id === 'admin' && (
                  <span className="ml-1 px-1.5 py-0.5 bg-white/20 text-xs rounded-full">
                    Admin
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {/* Mobile Navigation */}
        <div className="md:hidden relative">
          {/* Scroll buttons */}
          {canScrollLeft && (
            <button
              onClick={() => scrollNav('left')}
              className="absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-white dark:bg-dark-bg-secondary shadow-md rounded-full p-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary"
              aria-label="Rolar navegação para a esquerda"
            >
              <ChevronLeft size={16} />
            </button>
          )}

          {canScrollRight && (
            <button
              onClick={() => scrollNav('right')}
              className="absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-white dark:bg-dark-bg-secondary shadow-md rounded-full p-2 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary"
              aria-label="Rolar navegação para a direita"
            >
              <ChevronRight size={16} />
            </button>
          )}

          <ul
            ref={navRef}
            className="flex items-center space-x-2 overflow-x-auto scrollbar-hide py-2 px-8"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            {navItems.map(({ id, label, shortLabel, icon: Icon }) => (
              <li key={id} className="flex-shrink-0">
                <button
                  data-nav-id={id}
                  onClick={() => handleNavigation(id, label)}
                  className={`nav-item flex flex-col items-center justify-center p-3 min-w-[4rem] rounded-lg transition-all duration-200 relative ${currentView === id
                    ? 'bg-isla-primary text-white shadow-sm'
                    : 'text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary'
                    } focus:outline-none focus:ring-2 focus:ring-isla-primary ${id === 'admin' ? 'bg-gradient-to-br from-isla-primary to-isla-secondary' : ''
                    }`}
                  aria-current={currentView === id ? 'page' : undefined}
                  aria-label={label}
                  title={id === 'admin' ? 'Painel de Administração' : label}
                >
                  <Icon size={20} aria-hidden="true" className="mb-1" />
                  <span className="text-xs font-medium whitespace-nowrap">
                    {shortLabel}
                  </span>
                  {id === 'admin' && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-isla-accent rounded-full border border-white"></div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <style>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </nav>
  );
};