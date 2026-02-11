import { Toaster, toast } from 'react-hot-toast';
import { useEffect } from 'react';

interface ToastConfigProps {
  darkMode: boolean;
}

/**
 * Global toast notification configuration component
 *
 * Professional, institutional design with:
 * - Clean, minimal styling
 * - Lucide icons for consistency (rendered via useToast hook)
 * - Subtle colors appropriate for library/academic context
 * - Click-to-dismiss functionality
 * - Smooth animations
 */
export const ToastConfig: React.FC<ToastConfigProps> = ({ darkMode }) => {
  // Add click listener to dismiss toasts on mobile and desktop
  useEffect(() => {
    const handleToastClick = (e: Event) => {
      const target = e.target as HTMLElement;
      const toastElement = target.closest('[role="status"]');

      if (toastElement) {
        const toastBar = toastElement.querySelector('[id]');
        if (toastBar) {
          const toastId = toastBar.getAttribute('id');
          if (toastId) {
            toast.dismiss(toastId);
          }
        } else {
          toast.dismiss();
        }
      }
    };

    document.addEventListener('click', handleToastClick, true);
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
      containerStyle={{
        top: '80px',
      }}
      toastOptions={{
        duration: 4000,
        style: {
          background: 'transparent',
          boxShadow: 'none',
          padding: 0,
          cursor: 'pointer',
        },
        success: {
          duration: 3500,
          // Custom rendering is done via useToast hook
        },
        error: {
          duration: 4500,
        },
        loading: {
          duration: Infinity,
        },
      }}
    />
  );
};
