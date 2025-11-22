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

    // Handle Escape key to close modal
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose]);

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            setError('');
            setLoginData({ email: '', password: '' });
        }
    }, [isOpen]);

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: loginData.email,
                    password: loginData.password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            // Call onLoginSuccess with token and refreshToken
            onLoginSuccess(data.token, data.refreshToken);
            announce(t('login.success'));
            onClose();
        } catch (err: any) {
            setError(err.message || t('login.error'));
            announce(t('login.error'));
        } finally {
            setIsLoading(false);
        }
    };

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
                        {(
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
                        )}

                        {/* Register Form - Removed, only admins can create accounts */}
                        {false && (
                            <form className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label htmlFor="register-firstName" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            {t('login.firstName')}
                                        </label>
                                        <input
                                            id="register-firstName"
                                            type="text"
                                            name="firstName"
                                            value={registerData.firstName}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder={t('login.firstNamePlaceholder')}
                                            autoComplete="given-name"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="register-lastName" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            {t('login.lastName')}
                                        </label>
                                        <input
                                            id="register-lastName"
                                            type="text"
                                            name="lastName"
                                            value={registerData.lastName}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder={t('login.lastNamePlaceholder')}
                                            autoComplete="family-name"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="register-email" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        {t('login.email')}
                                    </label>
                                    <input
                                        id="register-email"
                                        type="email"
                                        name="email"
                                        value={registerData.email}
                                        onChange={(e) => handleInputChange(e, 'register')}
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                        placeholder={t('login.emailStudentPlaceholder')}
                                        autoComplete="email"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label htmlFor="register-studentNumber" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            {t('login.studentNumber')}
                                        </label>
                                        <input
                                            id="register-studentNumber"
                                            type="text"
                                            name="studentNumber"
                                            value={registerData.studentNumber}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder={t('login.studentNumberPlaceholder')}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="register-course" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            {t('login.course')}
                                        </label>
                                        <input
                                            id="register-course"
                                            type="text"
                                            name="course"
                                            value={registerData.course}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder={t('login.coursePlaceholder')}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="register-password" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        {t('login.password')}
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="register-password"
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={registerData.password}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            required
                                            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="••••••••"
                                            autoComplete="new-password"
                                            minLength={6}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                            aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="register-confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        {t('login.confirmPassword')}
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="register-confirmPassword"
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            name="confirmPassword"
                                            value={registerData.confirmPassword}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            required
                                            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="••••••••"
                                            autoComplete="new-password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                            aria-label={showConfirmPassword ? t('login.hideConfirmPassword') : t('login.showConfirmPassword')}
                                        >
                                            {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-start">
                                    <input
                                        id="register-terms"
                                        type="checkbox"
                                        name="agreeToTerms"
                                        checked={registerData.agreeToTerms}
                                        onChange={(e) => handleInputChange(e, 'register')}
                                        required
                                        className="w-4 h-4 mt-1 text-isla-primary border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary rounded focus:ring-isla-primary focus:ring-2"
                                    />
                                    <label htmlFor="register-terms" className="ml-2 text-sm text-gray-600 dark:text-dark-text-secondary">
                                        {t('login.agreeToTerms')}{' '}
                                        <button
                                            type="button"
                                            className="text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent underline focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                        >
                                            {t('login.terms')}
                                        </button>{' '}
                                        {t('login.and')}{' '}
                                        <button
                                            type="button"
                                            className="text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent underline focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                        >
                                            {t('login.privacy')}
                                        </button>
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full flex items-center justify-center px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark focus:outline-none focus:ring-2 focus:ring-isla-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isLoading ? (
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        t('login.createAccount')
                                    )}
                                </button>
                            </form>
                        )}

                        {/* Removed register option - only admins can create accounts */}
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