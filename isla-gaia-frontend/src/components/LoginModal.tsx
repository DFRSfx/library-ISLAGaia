import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, LogIn, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { ForgotPasswordModal } from './ForgotPasswordModal';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';

interface LoginModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLoginSuccess: (token: string, refreshToken: string) => void;
    announce: (message: string) => void;
}

interface LoginFormData {
    email: string;
    password: string;
}

/**
 * Login modal component with email/password authentication
 *
 * Provides a secure login interface with email and password fields, password visibility toggle,
 * forgot password link, and form validation. Uses React Portal for modal rendering and includes
 * focus trap and body scroll lock for improved UX.
 *
 * @param {boolean} isOpen - Controls modal visibility
 * @param {Function} onClose - Callback function to close the modal
 * @param {Function} onLoginSuccess - Callback with auth tokens on successful login
 * @param {Function} announce - Function to announce messages to screen readers
 *
 * @returns {JSX.Element|null} Login modal with form or null if closed
 *
 * @remarks
 * - Uses focus trap to keep keyboard navigation within modal
 * - Locks body scroll when modal is open
 * - Supports password visibility toggle for accessibility
 * - Includes forgot password flow with separate modal
 * - Displays error messages for failed login attempts
 * - Automatically resets form when modal opens/closes
 * - Handles Escape key to close modal
 * - Posts to `/auth/login` API endpoint
 * - Returns JWT token and refresh token on success
 */
export const LoginModal: React.FC<LoginModalProps> = ({
    isOpen,
    onClose,
    onLoginSuccess,
    announce
}) => {
    const { t } = useLanguage();
    const modalRef = useFocusTrap(isOpen);
    useLockBodyScroll(isOpen);
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showForgotPassword, setShowForgotPassword] = useState(false);

    const [loginData, setLoginData] = useState<LoginFormData>({
        email: '',
        password: ''
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Effect to handle Escape key press for closing modal
     *
     * @remarks
     * - Adds event listener when modal is open
     * - Removes listener on cleanup
     * - Only triggers if modal is currently open
     */
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose]);

    /**
     * Effect to reset form state when modal opens or closes
     *
     * @remarks
     * Clears error messages and form inputs to ensure clean state
     */
    useEffect(() => {
        if (isOpen) {
            setError('');
            setLoginData({ email: '', password: '' });
        }
    }, [isOpen]);

    /**
     * Handles login form submission
     *
     * @async
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>}
     *
     * @remarks
     * - Prevents default form submission
     * - Sets loading state during authentication
     * - Sends POST request to `/auth/login` with email and password
     * - Calls onLoginSuccess callback with tokens on success
     * - Displays error message on failure
     * - Announces login result to screen readers
     * - Closes modal automatically on successful login
     */
    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                credentials: 'include', // Include cookies for HTTP-only cookie support
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    identifier: loginData.email,
                    password: loginData.password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            // Call onLoginSuccess with token and refreshToken
            // Note: Tokens are now in HTTP-only cookies set by backend, not in the response body
            onLoginSuccess(data.token || '', data.refreshToken || '');
            announce(t('login.success'));
            onClose();
        } catch (err: any) {
            setError(err.message || t('login.error'));
            announce(t('login.error'));
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Handles changes to form input fields
     *
     * @param {React.ChangeEvent<HTMLInputElement>} e - Input change event
     * @returns {void}
     *
     * @remarks
     * Updates loginData state with new input values.
     * Handles both text inputs and checkboxes appropriately.
     */
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        const inputValue = type === 'checkbox' ? checked : value;
        setLoginData(prev => ({ ...prev, [name]: inputValue }));
    };

    if (!isOpen) {
        return (
            <>
                <ForgotPasswordModal
                    isOpen={showForgotPassword}
                    onClose={() => setShowForgotPassword(false)}
                    announce={announce}
                />
            </>
        );
    }

    const modalContent = (
        <>
            <div
                className="fixed inset-0 overflow-y-auto"
                style={{
                    zIndex: 9999,
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0
                }}
            >
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-md"
                onClick={onClose}
                aria-hidden="true"
            />

            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    ref={modalRef}
                    className="relative w-full max-w-md bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-strong dark:shadow-dark border border-gray-100 dark:border-dark-border overflow-hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-title"
                >
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 focus:ring-offset-2 dark:focus:ring-offset-dark-bg-secondary flex items-center justify-center"
                            aria-label={t('common.close')}
                        >
                            <X size={20} />
                        </button>

                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                <LogIn size={24} className="text-white" />
                            </div>
                            <div className="flex-1 pt-1">
                                <h2 id="modal-title" className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                    {t('login.title')}
                                </h2>
                                <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                    {t('login.subtitle')}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="px-6 pt-6 pb-8">
                        {/* Error Messages */}
                        {error && (
                            <div className="mb-6 p-4 bg-gradient-to-r from-isla-primary/5 to-isla-primary/5 dark:from-isla-primary/10 dark:to-isla-primary/5 border border-isla-primary/20 dark:border-isla-primary/30 rounded-xl flex items-start gap-3">
                                <div className="flex-shrink-0 w-5 h-5 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-full flex items-center justify-center mt-0.5">
                                    <AlertCircle size={14} className="text-isla-primary dark:text-isla-primary-light" />
                                </div>
                                <span className="text-sm text-isla-primary dark:text-isla-primary-light flex-1">{error}</span>
                            </div>
                        )}

                        {/* Login Form */}
                        <form onSubmit={handleLoginSubmit} className="space-y-5">
                                <div>
                                    <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        {t('login.email')}
                                    </label>
                                    <input
                                        id="login-email"
                                        type="email"
                                        name="email"
                                        value={loginData.email}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                        placeholder={t('login.emailPlaceholder')}
                                        autoComplete="email"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        {t('login.password')}
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="login-password"
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={loginData.password}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="••••••••"
                                            autoComplete="current-password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-[1%] sm:top-[30%] flex items-center justify-center h-5 w-5 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text focus:outline-none focus:ring-2 focus:ring-isla-primary rounded transition-none"
                                            aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>


                                    </div>
                                </div>

                                <div className="flex items-center justify-end -mt-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            setShowForgotPassword(true);
                                        }}
                                        className="text-sm text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary/50 rounded px-1"
                                    >
                                        {t('login.forgotPassword')}
                                    </button>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-isla-primary to-isla-primary-dark text-white font-medium rounded-xl hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-isla-primary/50 focus:ring-offset-2 dark:focus:ring-offset-dark-bg-secondary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
                                >
                                    {isLoading ? (
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <LogIn size={18} />
                                            <span>{t('login.submit')}</span>
                                        </>
                                    )}
                                </button>
                            </form>
                    </div>
                </div>
            </div>
        </div>

        <ForgotPasswordModal
            isOpen={showForgotPassword}
            onClose={() => setShowForgotPassword(false)}
            announce={announce}
        />
        </>
    );

    return createPortal(modalContent, document.body);
};