import toast from 'react-hot-toast';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'loading';

interface ToastOptions {
  duration?: number;
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
}

export const useToast = () => {
  const showToast = (message: string, type: ToastType = 'info', options?: ToastOptions) => {
    const defaultOptions = {
      duration: 4000,
      position: 'top-right' as const,
      ...options,
    };

    switch (type) {
      case 'success':
        return toast.success(message, defaultOptions);
      case 'error':
        return toast.error(message, defaultOptions);
      case 'warning':
        return toast(message, {
          ...defaultOptions,
          icon: '⚠️',
          style: {
            background: '#f59e0b',
            color: '#fff',
          },
        });
      case 'loading':
        return toast.loading(message, defaultOptions);
      case 'info':
      default:
        return toast(message, {
          ...defaultOptions,
          icon: 'ℹ️',
        });
    }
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
