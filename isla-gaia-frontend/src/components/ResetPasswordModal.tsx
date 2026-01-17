import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Eye, EyeOff, AlertCircle, CheckCircle, Lock, ArrowLeft, Shield, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ResetPasswordModalProps {
    isOpen: boolean;
    token: string;
    onClose: () => void;
}

/**
 * Modal component for resetting user password via email token
 *
 * Features:
 * - Validates reset token on mount
 * - Real-time password strength indicator
 * - Security requirements checklist
 * - Success confirmation before redirect
 * - Full dark mode support
 * - Accessible with ARIA labels and keyboard navigation
 *
 * @param isOpen - Controls modal visibility
 * @param token - Password reset token from URL
 * @param onClose - Callback when modal closes
 */
export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({
    isOpen,
    token,
    onClose
}) => {
    const { t, language } = useLanguage();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isValidating, setIsValidating] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [tokenValid, setTokenValid] = useState(false);
    const [passwordStrength, setPasswordStrength] = useState(0);
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    // Validate token on mount
    useEffect(() => {
        if (!token || !isOpen) {
            setIsValidating(false);
            return;
        }

        validateToken();
    }, [token, isOpen]);

    const validateToken = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/password-reset/validate-token/${token}`);
            const data = await response.json();

            if (response.ok && data.success) {
                setTokenValid(true);
                setError('');
            } else {
                setError(data.message || t('resetPassword.invalidLinkMessage'));
                setTokenValid(false);
            }
        } catch (err) {
            setError(t('resetPassword.errorValidating'));
            setTokenValid(false);
        } finally {
            setIsValidating(false);
        }
    };

    // Calculate password strength
    const calculatePasswordStrength = (password: string): number => {
        let strength = 0;

        if (password.length >= 8) strength += 20;
        if (password.length >= 12) strength += 10;
        if (password.length >= 16) strength += 10;
        if (/[a-z]/.test(password)) strength += 15;
        if (/[A-Z]/.test(password)) strength += 15;
        if (/\d/.test(password)) strength += 15;
        if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 15;

        return Math.min(strength, 100);
    };

    // Validate password requirements
    const validatePasswordRequirements = (password: string): string[] => {
        const errors: string[] = [];

        if (password.length < 8) {
            errors.push(t('resetPassword.min8Chars'));
        }
        if (!/[A-Z]/.test(password)) {
            errors.push(t('resetPassword.oneUppercase'));
        }
        if (!/[a-z]/.test(password)) {
            errors.push(t('resetPassword.oneLowercase'));
        }
        if (!/\d/.test(password)) {
            errors.push(t('resetPassword.oneNumber'));
        }
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
            errors.push(t('resetPassword.oneSpecialChar'));
        }

        return errors;
    };

    // Update validation when password changes
    useEffect(() => {
        if (newPassword) {
            const strength = calculatePasswordStrength(newPassword);
            setPasswordStrength(strength);

            const errors = validatePasswordRequirements(newPassword);
            setValidationErrors(errors);
        } else {
            setPasswordStrength(0);
            setValidationErrors([]);
        }
    }, [newPassword]);

    const getStrengthColor = () => {
        if (passwordStrength < 40) return 'bg-red-500';
        if (passwordStrength < 70) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    const getStrengthText = () => {
        if (passwordStrength < 40) return t('resetPassword.weak');
        if (passwordStrength < 70) return t('resetPassword.medium');
        return t('resetPassword.strong');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        // Local validations
        if (newPassword !== confirmPassword) {
            setError(t('resetPassword.passwordsNoMatch'));
            setIsLoading(false);
            return;
        }

        if (validationErrors.length > 0) {
            setError(t('resetPassword.passwordNotSecure'));
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/password-reset/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    token,
                    newPassword,
                    confirmPassword,
                    language
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || t('resetPassword.errorResetting'));
            }

            setSuccess(true);

            // Close after 3 seconds
            setTimeout(() => {
                onClose();
            }, 3000);
        } catch (err: any) {
            setError(err.message || t('resetPassword.errorResetting'));
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    const modalContent = (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    className="relative bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl w-full max-w-md border border-gray-200 dark:border-dark-border"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="reset-password-title"
                >
                    {/* Close button */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                        aria-label={t('common.close')}
                    >
                        <X size={20} />
                    </button>

                    {/* Loading state */}
                    {isValidating && (
                        <div className="p-8 text-center">
                            <div className="w-12 h-12 border-4 border-isla-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                            <p className="text-gray-600 dark:text-dark-text-secondary">{t('resetPassword.validatingToken')}</p>
                        </div>
                    )}

                    {/* Invalid token state */}
                    {!isValidating && !tokenValid && (
                        <div className="p-8">
                            <div className="text-center mb-6">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-full mb-4">
                                    <AlertCircle size={32} className="text-isla-primary dark:text-isla-primary-light" />
                                </div>
                                <h1 id="reset-password-title" className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-2">
                                    {t('resetPassword.invalidLink')}
                                </h1>
                                <p className="text-gray-600 dark:text-dark-text-secondary">
                                    {error || t('resetPassword.invalidLinkMessage')}
                                </p>
                            </div>

                            <button
                                onClick={onClose}
                                className="w-full flex items-center justify-center px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                            >
                                <ArrowLeft size={16} className="mr-2" />
                                {t('resetPassword.backToHome')}
                            </button>
                        </div>
                    )}

                    {/* Success state */}
                    {!isValidating && success && (
                        <div className="p-8">
                            <div className="text-center">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-800/30 rounded-full mb-4">
                                    <CheckCircle size={32} className="text-green-600 dark:text-green-400" />
                                </div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-2">
                                    {t('resetPassword.successTitle')}
                                </h1>
                                <p className="text-gray-600 dark:text-dark-text-secondary mb-6">
                                    {t('resetPassword.successMessage')}
                                </p>

                                <button
                                    onClick={onClose}
                                    className="w-full flex items-center justify-center px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                                >
                                    {t('resetPassword.goToLogin')}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Form state */}
                    {!isValidating && tokenValid && !success && (
                        <div>
                            {/* Header */}
                            <div className="p-6 border-b border-gray-200 dark:border-dark-border">
                                <div className="flex items-center justify-center w-12 h-12 bg-isla-primary/10 rounded-full mx-auto mb-4">
                                    <Lock size={24} className="text-isla-primary" />
                                </div>
                                <h1 id="reset-password-title" className="text-2xl font-bold text-center text-gray-900 dark:text-dark-text">
                                    {t('resetPassword.title')}
                                </h1>
                                <p className="text-sm text-center text-gray-600 dark:text-dark-text-secondary mt-2">
                                    {t('resetPassword.subtitle')}
                                </p>
                            </div>

                            {/* Content */}
                            <div className="p-6">
                                {/* Error Message */}
                                {error && (
                                    <div className="mb-4 p-3 bg-isla-primary/5 dark:bg-isla-primary/10 border border-isla-primary/20 dark:border-isla-primary/30 rounded-lg flex items-center">
                                        <AlertCircle size={16} className="text-isla-primary dark:text-isla-primary-light mr-2 flex-shrink-0" />
                                        <span className="text-sm text-isla-primary dark:text-isla-primary-light">{error}</span>
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {/* New Password */}
                                    <div>
                                        <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            {t('resetPassword.newPassword')}
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="new-password"
                                                type={showNewPassword ? 'text' : 'password'}
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                required
                                                className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                                placeholder="••••••••"
                                                autoComplete="new-password"
                                                disabled={isLoading}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowNewPassword(!showNewPassword)}
                                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text focus:outline-none"
                                                aria-label={showNewPassword ? t('resetPassword.hidePassword') : t('resetPassword.showPassword')}
                                            >
                                                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>

                                        {/* Strength Indicator */}
                                        {newPassword && (
                                            <div className="mt-2">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-xs text-gray-600 dark:text-dark-text-secondary">
                                                        {t('resetPassword.passwordStrength')}
                                                    </span>
                                                    <span className={`text-xs font-semibold ${passwordStrength < 40 ? 'text-red-600 dark:text-red-400' :
                                                        passwordStrength < 70 ? 'text-yellow-600 dark:text-yellow-400' :
                                                            'text-green-600 dark:text-green-400'
                                                        }`}>
                                                        {getStrengthText()}
                                                    </span>
                                                </div>
                                                <div className="w-full bg-gray-200 dark:bg-dark-bg-tertiary rounded-full h-2">
                                                    <div
                                                        className={`h-2 rounded-full transition-all duration-300 ${getStrengthColor()}`}
                                                        style={{ width: `${passwordStrength}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Confirm Password */}
                                    <div>
                                        <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            {t('resetPassword.confirmPassword')}
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="confirm-password"
                                                type={showConfirmPassword ? 'text' : 'password'}
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                required
                                                className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                                placeholder="••••••••"
                                                autoComplete="new-password"
                                                disabled={isLoading}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text focus:outline-none"
                                                aria-label={showConfirmPassword ? t('resetPassword.hidePassword') : t('resetPassword.showPassword')}
                                            >
                                                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Password Requirements */}
                                    <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700/50 rounded-lg p-4">
                                        <div className="flex items-start mb-2">
                                            <Shield size={16} className="text-blue-600 dark:text-blue-400 mr-2 flex-shrink-0 mt-0.5" />
                                            <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                                                {t('resetPassword.securityRequirements')}
                                            </h4>
                                        </div>
                                        <ul className="space-y-1 ml-6">
                                            {[
                                                { text: t('resetPassword.min8Chars'), valid: newPassword.length >= 8 },
                                                { text: t('resetPassword.oneUppercase'), valid: /[A-Z]/.test(newPassword) },
                                                { text: t('resetPassword.oneLowercase'), valid: /[a-z]/.test(newPassword) },
                                                { text: t('resetPassword.oneNumber'), valid: /\d/.test(newPassword) },
                                                { text: t('resetPassword.oneSpecialChar'), valid: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword) }
                                            ].map((req, index) => (
                                                <li
                                                    key={index}
                                                    className={`text-xs flex items-center ${req.valid && newPassword
                                                        ? 'text-green-600 dark:text-green-400'
                                                        : 'text-blue-700 dark:text-blue-400'
                                                        }`}
                                                >
                                                    <span className="mr-2">{req.valid && newPassword ? '✓' : '•'}</span>
                                                    {req.text}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isLoading || validationErrors.length > 0}
                                        className="w-full flex items-center justify-center px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark focus:outline-none focus:ring-2 focus:ring-isla-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <Lock size={16} className="mr-2" />
                                                {t('resetPassword.submit')}
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};
