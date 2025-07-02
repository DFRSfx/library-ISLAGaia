import React, { useState, useEffect } from 'react';
import { ChevronUp } from 'lucide-react';

interface ScrollToTopProps {
    announce: (message: string) => void;
}

export const ScrollToTop: React.FC<ScrollToTopProps> = ({ announce }) => {
    const [isVisible, setIsVisible] = useState(false);

    // Mostrar/ocultar botão baseado na posição de scroll
    useEffect(() => {
        const toggleVisibility = () => {
            if (window.pageYOffset > 300) {
                setIsVisible(true);
            } else {
                setIsVisible(false);
            }
        };

        window.addEventListener('scroll', toggleVisibility);

        return () => {
            window.removeEventListener('scroll', toggleVisibility);
        };
    }, []);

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
            className="scroll-to-top fixed bottom-6 right-6 z-50 w-12 h-12 bg-isla-primary hover:bg-isla-primary-dark text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-offset-2 dark:focus:ring-offset-gray-800"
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