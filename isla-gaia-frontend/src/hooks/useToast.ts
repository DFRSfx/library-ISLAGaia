import toast from 'react-hot-toast';
import { CheckCircle, XCircle, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { createElement } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'loading';

interface ToastOptions {
  duration?: number;
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
}

/**
 * Custom toast component for consistent, professional design
 */
const CustomToastContent = ({
  type,
  message,
}: {
  type: 'success' | 'error' | 'warning' | 'info' | 'loading';
  message: string;
}) => {
  const config = {
    success: {
      icon: CheckCircle,
      bgClass: 'bg-green-50 dark:bg-green-900/20',
      borderClass: 'border-green-200 dark:border-green-800',
      iconClass: 'text-green-600 dark:text-green-400',
      textClass: 'text-gray-900 dark:text-gray-100',
    },
    error: {
      icon: XCircle,
      bgClass: 'bg-red-50 dark:bg-red-900/20',
      borderClass: 'border-red-200 dark:border-red-800',
      iconClass: 'text-red-600 dark:text-red-400',
      textClass: 'text-gray-900 dark:text-gray-100',
    },
    warning: {
      icon: AlertTriangle,
      bgClass: 'bg-amber-50 dark:bg-amber-900/20',
      borderClass: 'border-amber-200 dark:border-amber-800',
      iconClass: 'text-amber-600 dark:text-amber-400',
      textClass: 'text-gray-900 dark:text-gray-100',
    },
    info: {
      icon: Info,
      bgClass: 'bg-blue-50 dark:bg-blue-900/20',
      borderClass: 'border-blue-200 dark:border-blue-800',
      iconClass: 'text-blue-600 dark:text-blue-400',
      textClass: 'text-gray-900 dark:text-gray-100',
    },
    loading: {
      icon: Loader2,
      bgClass: 'bg-isla-primary/10 dark:bg-isla-primary/20',
      borderClass: 'border-isla-primary/30 dark:border-isla-primary/50',
      iconClass: 'text-isla-primary dark:text-isla-primary',
      textClass: 'text-gray-900 dark:text-gray-100',
    },
  };

  const { icon: Icon, bgClass, borderClass, iconClass, textClass } = config[type];

  return createElement(
    'div',
    {
      className: `flex items-center gap-3 px-4 py-3 rounded-lg border ${bgClass} ${borderClass} shadow-lg backdrop-blur-sm max-w-md animate-slide-in-right`,
    },
    createElement(Icon, {
      className: `${iconClass} flex-shrink-0 ${type === 'loading' ? 'animate-spin' : ''}`,
      size: 20,
    }),
    createElement(
      'p',
      { className: `text-sm font-medium ${textClass} leading-snug` },
      message
    )
  );
};

export const useToast = () => {
  const showToast = (message: string, type: ToastType = 'info', options?: ToastOptions) => {
    const defaultOptions = {
      duration: type === 'loading' ? Infinity : type === 'error' ? 4500 : 3500,
      position: 'top-right' as const,
      ...options,
    };

    // Use custom component for all toast types
    return toast.custom(
      createElement(CustomToastContent, { type, message }),
      defaultOptions
    );
  };

  const success = (message: string, options?: ToastOptions) => {
    return showToast(message, 'success', options);
  };

  const error = (message: string, options?: ToastOptions) => {
    return showToast(message, 'error', options);
  };

  const info = (message: string, options?: ToastOptions) => {
    return showToast(message, 'info', options);
  };

  const warning = (message: string, options?: ToastOptions) => {
    return showToast(message, 'warning', options);
  };

  const loading = (message: string, options?: ToastOptions) => {
    return showToast(message, 'loading', options);
  };

  const dismiss = (toastId?: string) => {
    if (toastId) {
      toast.dismiss(toastId);
    } else {
      toast.dismiss();
    }
  };

  const promise = <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: any) => string);
    },
    options?: ToastOptions
  ) => {
    return toast.promise(promise, messages, options);
  };

  return {
    showToast,
    success,
    error,
    info,
    warning,
    loading,
    dismiss,
    promise,
  };
};
