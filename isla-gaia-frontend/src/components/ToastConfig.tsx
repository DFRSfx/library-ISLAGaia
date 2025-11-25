import { Toaster, toast } from 'react-hot-toast';
import { useEffect } from 'react';

interface ToastConfigProps {
  darkMode: boolean;
}

/**
 * Global toast notification configuration component
 *
 * Configures react-hot-toast with custom styling for success, error, and loading
 * notifications. Adapts colors based on dark/light mode and enables click-to-dismiss
 * functionality for improved mobile UX.
 *
 * @param {boolean} darkMode - Current dark mode state for adaptive styling
 *
 * @returns {JSX.Element} Configured Toaster component
 *
 * @remarks
 * - Positions toasts at top-center of viewport
 * - Different styles for success (green), error (red), and loading (blue) states
 * - Click or touch anywhere on toast to dismiss
 * - 4-second duration for success/error, infinite for loading
 * - Adapts colors automatically for dark mode
 * - Maximum width of 500px for optimal readability
 */
export const ToastConfig: React.FC<ToastConfigProps> = ({ darkMode }) => {
  // Add click listener to dismiss toasts on mobile and desktop
  useEffect(() => {
    const handleToastClick = (e: Event) => {
      const target = e.target as HTMLElement;
      // react-hot-toast wraps toasts in divs with role="status"
      const toastElement = target.closest('[role="status"]');

      if (toastElement) {
        // Find the toast bar div which has the id attribute
        const toastBar = toastElement.querySelector('[id]');
        if (toastBar) {
          const toastId = toastBar.getAttribute('id');
          if (toastId) {
            toast.dismiss(toastId);
          }
        } else {
          // Fallback: dismiss all if we can't find specific ID
          toast.dismiss();
        }
      }
    };

    // Add both click and touch events for better mobile support
    document.addEventListener('click', handleToastClick, true); // Use capture phase
    document.addEventListener('touchend', handleToastClick, true);

    return () => {
      document.removeEventListener('click', handleToastClick, true);
      document.removeEventListener('touchend', handleToastClick, true);
    };
  }, []);

  return (
    <Toaster
      position="top-center"
      reverseOrder={false}
      gutter={8}
      containerClassName=""
      containerStyle={{
        top: '15%',
      }}
      toastOptions={{
        // Define default options
        className: '',
        duration: 4000,
        style: {
          background: darkMode ? '#1f2937' : '#fff',
          color: darkMode ? '#f3f4f6' : '#1f2937',
          border: darkMode ? '1px solid #374151' : '1px solid #e5e7eb',
          padding: '16px',
          borderRadius: '8px',
          fontSize: '14px',
          maxWidth: '500px',
          boxShadow: darkMode
            ? '0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.2)'
            : '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          cursor: 'pointer',
        },

        // Success
        success: {
          duration: 4000,
          style: {
            background: darkMode ? '#065f46' : '#d1fae5',
            color: darkMode ? '#d1fae5' : '#065f46',
            border: darkMode ? '1px solid #10b981' : '1px solid #10b981',
          },
          iconTheme: {
            primary: '#10b981',
            secondary: darkMode ? '#065f46' : '#d1fae5',
          },
        },

        // Error
        error: {
          duration: 5000,
          style: {
            background: darkMode ? '#7f1d1d' : '#fee2e2',
            color: darkMode ? '#fecaca' : '#7f1d1d',
            border: darkMode ? '1px solid #ef4444' : '1px solid #ef4444',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: darkMode ? '#7f1d1d' : '#fee2e2',
          },
        },

        // Loading
        loading: {
          duration: Infinity,
          style: {
            background: darkMode ? '#1e3a8a' : '#dbeafe',
            color: darkMode ? '#bfdbfe' : '#1e3a8a',
            border: darkMode ? '1px solid #3b82f6' : '1px solid #3b82f6',
          },
          iconTheme: {
            primary: '#3b82f6',
            secondary: darkMode ? '#1e3a8a' : '#dbeafe',
          },
        },
      }}
    />
  );
};
