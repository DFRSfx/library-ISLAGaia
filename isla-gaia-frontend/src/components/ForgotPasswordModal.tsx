import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Mail, AlertCircle, CheckCircle, ArrowLeft, Clock, Folder, RefreshCw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ForgotPasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    announce: (message: string) => void;
}

/**
 * Modal component for password recovery functionality
 *
 * Provides a user interface for requesting a password reset link via email.
 * Handles form submission, displays success/error states, and provides
 * instructions for completing the password recovery process.
 *
 * @param {boolean} isOpen - Controls modal visibility
 * @param {Function} onClose - Callback function to close the modal
 * @param {Function} announce - Function to announce messages to screen readers for accessibility
 *
 * @returns {JSX.Element|null} Modal dialog for password recovery or null if closed
 *
 * @remarks
 * - Sends password reset request to `/password-reset/forgot-password` API endpoint
 * - Includes user's selected language in request for localized emails
 * - Shows success state with detailed next steps after successful submission
 * - Reset links are valid for 15 minutes
 * - Provides guidance to check spam folder
 * - Uses React Portal to render modal outside normal DOM hierarchy
 * - Fully accessible with ARIA labels and keyboard navigation
 */
export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
    isOpen,
    onClose,
    announce
}) => {
    const { t, language } = useLanguage();
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Handles form submission to request a password reset link
     *
     * @async
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>}
     *
     * @remarks
     * - Sends POST request to backend with email and language
     * - Sets loading state during request
     * - Displays success state with instructions on successful submission
     * - Shows error message if request fails
     * - Announces success/failure to screen readers
     * - Resets email field on success
     *
     * Side effects:
     * - Updates loading, error, and success state
     * - Makes HTTP request to backend API
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccess(false);

        try {
            const response = await fetch(`${API_BASE_URL}/password-reset/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, language })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || t('forgotPassword.errorProcessing') || 'Error processing request');
            }

            setSuccess(true);
            setEmail('');
            announce(t('forgotPassword.emailSent') || 'Recovery email sent successfully');
        } catch (err: any) {
            setError(err.message || t('forgotPassword.errorSending') || 'Error sending recovery email');
            announce(t('forgotPassword.errorSending') || 'Error sending recovery email');
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Closes the modal and resets all form state
     *
     * @returns {void}
     *
     * @remarks
     * - Clears email input field
     * - Resets error and success messages
     * - Stops any loading state
     * - Calls parent onClose callback to actually close modal
     *
     * Side effects:
     * - Resets all component state to initial values
     */
    const handleClose = () => {
        setEmail('');
        setError('');
        setSuccess(false);
        setIsLoading(false);
        onClose();
    };

    if (!isOpen) return null;

    const modalContent = (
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
                onClick={handleClose}
                aria-hidden="true"
            />

            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    className="relative w-full max-w-md bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-strong dark:shadow-dark border border-gray-100 dark:border-dark-border overflow-hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="forgot-password-title"
                >
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                        <button
                            onClick={handleClose}
                            className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 focus:ring-offset-2 dark:focus:ring-offset-dark-bg-secondary flex items-center justify-center"
                            aria-label={t('common.close')}
                        >
                            <X size={20} />
                        </button>

                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                <Mail size={24} className="text-white" />
                            </div>
                            <div className="flex-1 pt-1">
                                <h2 id="forgot-password-title" className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                    {t('forgotPassword.title')}
                                </h2>
                                <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                    {t('forgotPassword.subtitle')}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="px-6 pt-6 pb-8">
                        {!success ? (
                            <>

                                {/* Error Message */}
                                {error && (
                                    <div className="mb-6 p-4 bg-gradient-to-r from-isla-primary/5 to-isla-primary/5 dark:from-isla-primary/10 dark:to-isla-primary/5 border border-isla-primary/20 dark:border-isla-primary/30 rounded-xl flex items-start gap-3">
                                        <div className="flex-shrink-0 w-5 h-5 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-full flex items-center justify-center mt-0.5">
                                            <AlertCircle size={14} className="text-isla-primary dark:text-isla-primary-light" />
                                        </div>
                                        <span className="text-sm text-isla-primary dark:text-isla-primary-light flex-1">{error}</span>
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    <div>
                                        <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                            {t('forgotPassword.emailLabel')}
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                <Mail size={18} className="text-gray-400 dark:text-dark-text-muted" />
                                            </div>
                                            <input
                                                id="forgot-email"
                                                name="email"
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                required
                                                className="w-full pl-11 pr-4 py-3 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 focus:border-isla-primary dark:focus:ring-isla-primary/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                                placeholder={t('forgotPassword.emailPlaceholder')}
                                                autoComplete="email"
                                                disabled={isLoading}
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isLoading}
                                        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-isla-primary to-isla-primary-dark text-white font-medium rounded-xl hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-isla-primary/50 focus:ring-offset-2 dark:focus:ring-offset-dark-bg-secondary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                                    >
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <Mail size={18} />
                                                {t('forgotPassword.sendLink')}
                                            </>
                                        )}
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div>
                                {/* Success Message */}
                                <div className="mb-6 p-5 bg-gradient-to-br from-green-50 to-emerald-50/50 dark:from-green-900/15 dark:to-emerald-900/10 border border-green-200 dark:border-green-700/50 rounded-xl">
                                    <div className="flex items-start gap-4">
                                        <div className="flex-shrink-0 w-10 h-10 bg-green-100 dark:bg-green-800/30 rounded-xl flex items-center justify-center">
                                            <CheckCircle size={22} className="text-green-600 dark:text-green-400" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-base font-semibold text-green-800 dark:text-green-300 mb-1">
                                                {t('forgotPassword.successTitle')}
                                            </h3>
                                            <p className="text-sm text-green-700 dark:text-green-400 leading-relaxed">
                                                {t('forgotPassword.successMessage')}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-gradient-to-br from-blue-50 to-cyan-50/50 dark:from-blue-900/15 dark:to-cyan-900/10 border border-blue-200 dark:border-blue-700/50 rounded-xl p-5 mb-6">
                                    <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-3 flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                                        {t('forgotPassword.nextSteps')}
                                    </h4>
                                    <ul className="space-y-2.5">
                                        {[
                                            { Icon: Mail, text: t('forgotPassword.checkInbox') },
                                            { Icon: Clock, text: t('forgotPassword.validFor15Min') },
                                            { Icon: Folder, text: t('forgotPassword.checkSpam') },
                                            { Icon: RefreshCw, text: t('forgotPassword.didNotReceive') }
                                        ].map((item, index) => (
                                            <li key={index} className="flex items-start gap-3 text-sm text-blue-700 dark:text-blue-400">
                                                <item.Icon size={18} className="flex-shrink-0 mt-0.5 text-blue-600 dark:text-blue-300" />
                                                <span className="flex-1">{item.text}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <button
                                    onClick={handleClose}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-isla-primary/50 focus:ring-offset-2 dark:focus:ring-offset-dark-bg-secondary"
                                >
                                    <ArrowLeft size={18} />
                                    {t('forgotPassword.backToLogin')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};
