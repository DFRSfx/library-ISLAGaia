import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Database,
  User,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Sparkles
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useLanguageRefetch } from '../hooks/useLanguageRefetch';
import api from '../services/api';

interface NavigationProps {
  currentView: string;
  announce: (message: string) => void;
  user?: any;
}

interface Category {
  id: number;
  name: string;
  originalName: string;
}

/**
 * Main navigation component with dynamic category links and scroll functionality
 *
 * Displays primary navigation menu with academic area categories fetched from backend.
 * Supports horizontal scrolling on mobile with visual scroll indicators and automatic
 * active item highlighting. Dynamically refetches categories when language changes.
 *
 * @param {string} currentView - Currently active view identifier
 * @param {Function} announce - Function to announce navigation changes to screen readers
 * @param {any} [user] - Authenticated user object (determines visible menu items)
 *
 * @returns {JSX.Element} Navigation component with category links
 *
 * @remarks
 * - Fetches up to 6 categories from `/categories` API endpoint
 * - Backend returns translated category names based on Accept-Language header
 * - Automatically refetches when language context changes
 * - Desktop: Full horizontal menu with all items visible
 * - Mobile: Scrollable horizontal menu with left/right scroll buttons
 * - Highlights active item based on current URL path
 * - Restricts admin panel access to ADMIN and LIBRARIAN roles
 * - Auto-scrolls active item into view on navigation
 */
export const Navigation: React.FC<NavigationProps> = ({
  announce,
  user
}) => {
  const navRef = useRef<HTMLUListElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const { t, language } = useLanguage();

  /**
   * Fetches top categories from backend sorted by book count
   *
   * @async
   * @returns {Promise<void>}
   *
   * @remarks
   * - Fetches top 5 categories by number of books from `/categories/top` API endpoint
   * - Backend returns both translated name (nome) and original Portuguese name (nome_original)
   * - Uses translated name for display, original for URL routing
   * - Includes book_count field showing how many books are in each category
   * - Errors are handled silently to avoid disrupting UI
   * - Called on mount and when language changes via useLanguageRefetch hook
   */
  const fetchCategories = useCallback(async () => {
    try {
      // Include language in URL so each language has its own browser cache entry
      const data = await api.get<any>(`/categories/top?lang=${language}`);

      // Map categories with book count information (backend returns 'nome' and 'nome_original')
      const categoriesArray = data.map((cat: any) => ({
        id: cat.id,
        name: cat.nome || cat.name, // Translated name (for display)
        originalName: cat.nome_original || cat.nome, // Original Portuguese name (for URL) - fallback to nome if nome_original not present
        bookCount: cat.book_count // Number of books in this category
      }));

      setCategories(categoriesArray);
      setCategoriesLoaded(true);
    } catch (error) {
      console.debug('Error fetching top categories:', error);
      setCategoriesLoaded(true);
    }
  }, [language]);

  // ✅ Refetch categories when language changes
  useLanguageRefetch(fetchCategories);

  // Initial fetch
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const location = useLocation();

  // Dynamic nav item: shows the current area category even if it's not in the top 5
  // Label comes from router state (set on navigation) or falls back to the decoded URL name
  const dynamicAreaItem = useMemo(() => {
    if (!categoriesLoaded || !location.pathname.startsWith('/area/')) return null;

    const currentAreaOriginal = decodeURIComponent(location.pathname.slice('/area/'.length));
    const isInTopNav = categories.some(
      cat => cat.originalName.toLowerCase() === currentAreaOriginal.toLowerCase()
    );
    if (isInTopNav) return null;

    const translatedLabel = (location.state as any)?.translatedCategoryName as string | undefined;
    const label = translatedLabel || currentAreaOriginal;

    return {
      id: 'category-dynamic',
      label,
      shortLabel: label.split(' ')[0],
      icon: FolderOpen,
      category: currentAreaOriginal
    };
  }, [categoriesLoaded, location.pathname, location.state, categories]);

  const baseNavItems = [
    { id: 'catalog', label: t('nav.catalog'), shortLabel: t('nav.catalog'), icon: BookOpen },
    ...(!categoriesLoaded
      ? Array(5).fill(null).map((_, i) => ({ id: `skeleton-${i}`, isSkeleton: true, label: '', shortLabel: '', icon: BookOpen }))
      : [
          ...categories.map(cat => {
            const categoryItem = {
              id: `category-${cat.id}`,
              label: cat.name,
              shortLabel: cat.name.split(' ')[0],
              icon: FolderOpen,
              category: cat.originalName
            };
            if (!cat.originalName) {
              console.warn('Category missing originalName:', cat);
            }
            return categoryItem;
          }),
          ...(dynamicAreaItem ? [dynamicAreaItem] : []),
        ]
    ),
    { id: 'databases', label: t('nav.databases'), shortLabel: t('nav.databases').split(' ')[0], icon: Database },
  ];

  // Add user-specific items
  const navItems = [
    ...baseNavItems,
    { id: 'novidades', label: t('nav.novidades'), shortLabel: t('nav.novidades'), icon: Sparkles },
    ...(user ? [
      {
        id: 'profile',
        label: t('userProfile.title'),
        shortLabel: t('header.profile').split(' ')[0],
        icon: User
      }
    ] : []),
    { id: 'help', label: t('help.title'), shortLabel: t('nav.help'), icon: HelpCircle }
  ];

  /**
   * Checks if scroll buttons should be visible based on scroll position
   *
   * @returns {void}
   *
   * @remarks
   * - Shows left button if scrolled past start
   * - Shows right button if more content available to scroll
   * - Updates canScrollLeft and canScrollRight state
   * - Called on resize, scroll, and component mount
   */
  const checkScrollButtons = () => {
    requestAnimationFrame(() => {
      if (navRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = navRef.current;
        setCanScrollLeft(scrollLeft > 0);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth);
      }
    });
  };

  /**
   * Scrolls the mobile navigation menu horizontally
   *
   * @param {('left'|'right')} direction - Direction to scroll
   * @returns {void}
   *
   * @remarks
   * - Scrolls 200px in the specified direction
   * - Uses smooth scroll animation for better UX
   * - Only affects mobile navigation (horizontal scrolling)
   */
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

  /**
   * Maps navigation item to its corresponding URL path
   *
   * @param {any} item - Navigation item object
   * @returns {string} URL path for the navigation item
   *
   * @remarks
   * - Category items route to `/area/{categoryName}`
   * - Standard items (catalog, databases, admin, profile, help) route to fixed paths
   * - Uses encodeURIComponent for category names to handle special characters
   */
  const getNavUrl = (item: any) => {
    if (item.category) {
      return `/area/${encodeURIComponent(item.category)}`;
    }
    switch (item.id) {
      case 'catalog':
        return '/';
      case 'novidades':
        return '/novidades';
      case 'databases':
        return '/bases-de-dados';
      case 'admin':
        return '/admin';
      case 'profile':
        return '/perfil';
      case 'help':
        return '/ajuda';
      default:
        return '/';
    }
  };

  /**
   * Determines if a navigation item is currently active
   *
   * @param {any} item - Navigation item to check
   * @returns {boolean} True if item corresponds to current page
   *
   * @remarks
   * - For category items: checks if URL starts with `/area/` and contains category name
   * - For standard items: compares URL path exactly
   * - Catalog is also active when currentView is 'catalog'
   * - Used to apply active styling to navigation links
   */
  const isActive = (item: any) => {
    if (item.category) {
      return location.pathname.startsWith('/area/') &&
             decodeURIComponent(location.pathname).includes(item.category);
    }
    const url = getNavUrl(item);
    return location.pathname === url;
  };

  /**
   * Handles navigation item click with permission checks and accessibility
   *
   * @param {any} item - Navigation item that was clicked
   * @param {string} label - Display label of the item
   * @returns {void}
   *
   * @remarks
   * - Checks user permissions for admin panel access
   * - Denies access if user is not ADMIN or LIBRARIAN
   * - Announces navigation to screen readers
   * - Auto-scrolls clicked item into center view on mobile
   * - Uses setTimeout to allow route change before scrolling
   */
  const handleNavigation = (item: any, label: string) => {
    // Check if user has permission for admin area
    const isAdminOrLibrarian = user && (
      user.accountType?.toUpperCase() === 'ADMIN' ||
      user.accountType?.toUpperCase() === 'LIBRARIAN'
    );

    if (item.id === 'admin' && !isAdminOrLibrarian) {
      announce('Acesso negado - apenas administradores e bibliotecários podem aceder a esta área');
      return;
    }

    announce(`Navegando para ${label}`);

    // Scroll the active item into view
    setTimeout(() => {
      const activeItem = document.querySelector(`[data-nav-id="${item.id}"]`);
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
      className="main-nav bg-white dark:bg-dark-bg border-b border-gray-200 dark:border-dark-border shadow-sm sticky top-0 z-40 min-h-[46px] md:min-h-[46px]"
      role="navigation"
      aria-label="Navegação principal"
    >
      <div className="container mx-auto px-4">
        {/* Desktop Navigation */}
        <ul className="hidden md:flex items-center space-x-1 overflow-x-auto h-[46px]">
          {navItems.map((item) => (
            <li key={item.id}>
              {(item as any).isSkeleton ? (
                <div aria-hidden="true" className="px-4 py-3 w-24 h-[46px] flex items-center">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full" />
                </div>
              ) : (
                <Link
                  to={getNavUrl(item)}
                  onClick={() => handleNavigation(item, item.label)}
                  onMouseEnter={item.id === 'databases' ? () => import('../pages/BasesDadosPage') : undefined}
                  data-nav-id={item.id}
                  className={`nav-item flex items-center space-x-2 px-4 py-3 text-sm font-medium rounded-t-lg transition-colors duration-200 ${isActive(item)
                    ? 'bg-isla-primary text-white border-b-2 border-isla-accent shadow-sm'
                    : 'text-gray-700 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary focus:text-isla-primary dark:focus:text-isla-accent focus:bg-gray-50 dark:focus:bg-dark-bg-tertiary'
                    } focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-inset ${item.id === 'admin' ? 'bg-gradient-to-r from-isla-primary to-isla-secondary' : ''
                    }`}
                  aria-current={isActive(item) ? 'page' : undefined}
                  title={item.id === 'admin' ? 'Painel de Administração' : item.label}
                >
                  <item.icon size={18} aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {item.id === 'admin' && (
                    <span className="ml-1 px-1.5 py-0.5 bg-white/20 text-xs rounded-full">
                      Admin
                    </span>
                  )}
                </Link>
              )}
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
            {navItems.map((item) => (
              <li key={item.id} className="flex-shrink-0">
                <Link
                  to={getNavUrl(item)}
                  data-nav-id={item.id}
                  onClick={() => handleNavigation(item, item.label)}
                  onMouseEnter={item.id === 'databases' ? () => import('../pages/BasesDadosPage') : undefined}
                  className={`nav-item flex flex-col items-center justify-center p-3 min-w-[4rem] rounded-lg transition-colors duration-200 relative ${isActive(item)
                    ? 'bg-isla-primary text-white shadow-sm'
                    : 'text-gray-700 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary'
                    } focus:outline-none focus:ring-2 focus:ring-isla-primary ${item.id === 'admin' ? 'bg-gradient-to-br from-isla-primary to-isla-secondary dark:from-isla-secondary dark:via-[#3d1520] dark:to-isla-secondary' : ''
                    }`}
                  aria-current={isActive(item) ? 'page' : undefined}
                  aria-label={item.label}
                  title={item.id === 'admin' ? 'Painel de Administração' : item.label}
                >
                  <item.icon size={20} aria-hidden="true" className="mb-1" />
                  <span className="text-xs font-medium whitespace-nowrap">
                    {item.shortLabel}
                  </span>
                  {item.id === 'admin' && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-isla-accent rounded-full border border-white"></div>
                  )}
                </Link>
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