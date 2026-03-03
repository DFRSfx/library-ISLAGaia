import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronUp } from 'lucide-react';

interface ScrollToTopProps {
    announce: (message: string) => void;
}

/**
 * Floating button component that scrolls page to top when clicked
 *
 * Automatically appears when user scrolls down more than 300px and provides
 * quick navigation back to page top with smooth scroll animation.
 *
 * @param {Function} announce - Function to announce scroll action to screen readers
 *
 * @returns {JSX.Element|null} Scroll-to-top button or null if not visible
 *
 * @remarks
 * - Only visible after scrolling past 300px threshold
 * - Fixed position in bottom-right corner
 * - Smooth scroll animation to top
 * - Accessible with ARIA labels and keyboard support
 * - Includes hover animation for visual feedback
 */
export const ScrollToTop: React.FC<ScrollToTopProps> = ({ announce }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isNearBottom, setIsNearBottom] = useState(false);
    const location = useLocation();

    /**
     * Effect to automatically scroll to top when route changes
     *
     * @remarks
     * - Triggers on pathname change
     * - Scrolls instantly to top of page
     */
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    /**
     * Effect to show/hide button based on scroll position
     *
     * @remarks
     * - Adds scroll event listener on mount
     * - Shows button when scrolled past 300px
     * - Hides button when at top of page
     * - Cleans up event listener on unmount
     */
    useEffect(() => {
        const toggleVisibility = () => {
            const scrolled = window.pageYOffset;
            setIsVisible(scrolled > 300);

            const distanceFromBottom =
                document.documentElement.scrollHeight - scrolled - window.innerHeight;
            setIsNearBottom(distanceFromBottom < 160);
        };

        window.addEventListener('scroll', toggleVisibility);

        return () => {
            window.removeEventListener('scroll', toggleVisibility);
        };
    }, []);

    /**
     * Scrolls the window to the top of the page with smooth animation
     *
     * @returns {void}
     *
     * @remarks
     * - Uses smooth scroll behavior for better UX
     * - Announces scroll action to screen readers
     */
    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
        announce('Voltando para o topo da página');
    };

    if (!isVisible) {
        return null;
    }

    return (
        <button
            onClick={scrollToTop}
            className={`scroll-to-top fixed right-4 md:bottom-6 md:right-6 z-50 w-12 h-12 bg-isla-primary hover:bg-isla-primary-dark text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-2 dark:focus:ring-offset-gray-800 ${isNearBottom ? 'bottom-28' : 'bottom-4'}`}
            aria-label="Voltar para o topo da página"
            title="Voltar para o topo"
        >
            <ChevronUp
                size={20}
                className="transform group-hover:-translate-y-0.5 transition-transform duration-200"
                aria-hidden="true"
            />
        </button>
    );
};