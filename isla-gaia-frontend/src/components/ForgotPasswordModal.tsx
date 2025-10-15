import React, { useState } from 'react';
import { X, Mail, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ForgotPasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    announce: (message: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
    isOpen,
    onClose,
    announce
}) => {
    const { t } = useLanguage();
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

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
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Erro ao processar pedido');
            }

            setSuccess(true);
            setEmail('');
            announce('Email de recuperação enviado com sucesso');
        } catch (err: any) {
            setError(err.message || 'Erro ao enviar email de recuperação');
            announce('Erro ao enviar email de recuperação');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setEmail('');
        setError('');
        setSuccess(false);
        setIsLoading(false);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div
                className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
                onClick={handleClose}
                aria-hidden="true"
            />

            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    className="relative w-full max-w-md bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl border border-gray-200 dark:border-dark-border transform transition-all"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="forgot-password-title"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border">
                        <h2 id="forgot-password-title" className="text-xl font-semibold text-gray-900 dark:text-dark-text">
                            Recuperar Palavra-passe
                        </h2>
                        <button
                            onClick={handleClose}
                            className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            aria-label="Fechar"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {!success ? (
                            <>
                                <p className="text-sm text-gray-600 dark:text-dark-text-secondary mb-4">
                                    Introduza o seu endereço de email e enviaremos um link para redefinir a sua palavra-passe.
                                </p>

                                {/* Error Message */}
                                {error && (
                                    <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center">
                                        <AlertCircle size={16} className="text-red-600 dark:text-red-400 mr-2 flex-shrink-0" />
                                        <span className="text-sm text-red-700 dark:text-red-300">{error}</span>
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div>
                                        <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            Email
                                        </label>
                                        <input
                                            id="forgot-email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="seu.email@exemplo.com"
                                            autoComplete="email"
                                            disabled={isLoading}
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isLoading}
                                        className="w-full flex items-center justify-center px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark focus:outline-none focus:ring-2 focus:ring-isla-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <Mail size={16} className="mr-2" />
                                                Enviar Link de Recuperação
                                            </>
                                        )}
                                    </button>
                                </form>
                            </>
                        ) : (
                            <>
                                {/* Success Message */}
                                <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                                    <div className="flex items-start">
                                        <CheckCircle size={20} className="text-green-600 dark:text-green-400 mr-3 flex-shrink-0 mt-0.5" />
                                        <div>
                                            <h3 className="text-sm font-semibold text-green-800 dark:text-green-300 mb-1">
                                                Email Enviado!
                                            </h3>
                                            <p className="text-sm text-green-700 dark:text-green-400">
                                                Se existir uma conta associada a este email, enviaremos um link para redefinir a sua palavra-passe.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                                    <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-2">
                                        Próximos Passos:
                                    </h4>
                                    <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1 list-disc list-inside">
                                        <li>Verifique a sua caixa de entrada</li>
                                        <li>O link é válido por 15 minutos</li>
                                        <li>Verifique também a pasta de spam</li>
                                        <li>Não recebeu? Tente novamente em alguns minutos</li>
                                    </ul>
                                </div>

                                <button
                                    onClick={handleClose}
                                    className="w-full flex items-center justify-center px-4 py-2 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                                >
                                    <ArrowLeft size={16} className="mr-2" />
                                    Voltar ao Login
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
