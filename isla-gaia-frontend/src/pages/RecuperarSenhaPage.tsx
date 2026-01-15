import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, CheckCircle, Lock, ArrowLeft, Shield } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const RecuperarSenhaPage: React.FC = () => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();

    // Obter token da URL
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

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

    const onClose = () => navigate('/');

    // Validar token ao carregar
    useEffect(() => {
        if (!token) {
            setError(t('resetPassword.invalidToken'));
            setIsValidating(false);
            return;
        }

        validateToken();
    }, [token]);

    const validateToken = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/password-reset/validate-token/${token}`);
            const data = await response.json();

            if (response.ok && data.success) {
                setTokenValid(true);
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

    // Calcular força da senha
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

    // Validar requisitos da senha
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

    // Atualizar validação quando a senha muda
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

        // Validações locais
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

            // Fechar após 3 segundos
            setTimeout(() => {
                onClose();
            }, 3000);
        } catch (err: any) {
            setError(err.message || t('resetPassword.errorResetting'));
        } finally {
            setIsLoading(false);
        }
    };

    if (isValidating) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-dark-bg-primary flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-isla-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-dark-text-secondary">{t('resetPassword.validatingToken')}</p>
                </div>
            </div>
        );
    }

    if (!tokenValid) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-dark-bg-primary flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl border border-gray-200 dark:border-dark-border p-8">
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-full mb-4">
                            <AlertCircle size={32} className="text-isla-primary dark:text-isla-primary-light" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-2">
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
            </div>
        );
    }

    if (success) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-dark-bg-primary flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl border border-gray-200 dark:border-dark-border p-8">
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
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-dark-bg-primary flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl border border-gray-200 dark:border-dark-border">
                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-dark-border">
                    <div className="flex items-center justify-center w-12 h-12 bg-isla-primary/10 rounded-full mx-auto mb-4">
                        <Lock size={24} className="text-isla-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-center text-gray-900 dark:text-dark-text">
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
                        {/* Nova Senha */}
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

                            {/* Indicador de Força */}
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

                        {/* Confirmar Senha */}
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

                        {/* Requisitos de Senha */}
                        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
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

                    <div className="mt-6 text-center">
                        <button
                            onClick={onClose}
                            className="text-sm text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded inline-flex items-center"
                        >
                            <ArrowLeft size={14} className="mr-1" />
                            {t('forgotPassword.backToLogin')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RecuperarSenhaPage;
