import React, { useRef, useEffect } from 'react';
import {
  BookOpen,
  Briefcase,
  Monitor,
  Plane,
  MessageCircle,
  Database,
  User,
  HelpCircle,
  ChevronLeft,
  ChevronRight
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
  const navRef = useRef<HTMLUListElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const navItems = [
    { id: 'catalog', label: 'Catálogo', shortLabel: 'Catálogo', icon: BookOpen },
    { id: 'management', label: 'Gestão e Economia', shortLabel: 'Gestão', icon: Briefcase },
    { id: 'technology', label: 'Tecnologia e Multimédia', shortLabel: 'Tecnologia', icon: Monitor },
    { id: 'tourism', label: 'Turismo e Hotelaria', shortLabel: 'Turismo', icon: Plane },
    { id: 'communication', label: 'Comunicação', shortLabel: 'Comunicação', icon: MessageCircle },
    { id: 'databases', label: 'Bases de Dados', shortLabel: 'Bases', icon: Database },
    { id: 'profile', label: 'Meus Empréstimos', shortLabel: 'Perfil', icon: User },
    { id: 'help', label: 'Tutorial e Suporte', shortLabel: 'Ajuda', icon: HelpCircle }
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
                  } focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-inset`}
                aria-current={currentView === id ? 'page' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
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
                  className={`nav-item flex flex-col items-center justify-center p-3 min-w-[4rem] rounded-lg transition-all duration-200 ${currentView === id
                    ? 'bg-isla-primary text-white shadow-sm'
                    : 'text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary'
                    } focus:outline-none focus:ring-2 focus:ring-isla-primary`}
                  aria-current={currentView === id ? 'page' : undefined}
                  aria-label={label}
                >
                  <Icon size={20} aria-hidden="true" className="mb-1" />
                  <span className="text-xs font-medium whitespace-nowrap">
                    {shortLabel}
                  </span>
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