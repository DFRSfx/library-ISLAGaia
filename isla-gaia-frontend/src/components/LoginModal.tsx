import React, { useState } from 'react';
import { X, LogIn, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';

interface LoginModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLogin: (user: any) => void;
    announce: (message: string) => void;
}

interface LoginFormData {
    email: string;
    password: string;
    rememberMe: boolean;
}

interface RegisterFormData {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
    studentNumber?: string;
    course?: string;
    agreeToTerms: boolean;
}

export const LoginModal: React.FC<LoginModalProps> = ({
    isOpen,
    onClose,
    onLogin,
    announce
}) => {
    const [isRegistering, setIsRegistering] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [loginData, setLoginData] = useState<LoginFormData>({
        email: '',
        password: '',
        rememberMe: false
    });

    const [registerData, setRegisterData] = useState<RegisterFormData>({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: '',
        studentNumber: '',
        course: '',
        agreeToTerms: false
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

    // Reset form when modal opens/closes
    React.useEffect(() => {
        if (isOpen) {
            setError('');
            setSuccess('');
            setIsRegistering(false);
            setLoginData({ email: '', password: '', rememberMe: false });
            setRegisterData({
                firstName: '',
                lastName: '',
                email: '',
                password: '',
                confirmPassword: '',
                studentNumber: '',
                course: '',
                agreeToTerms: false
            });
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

            // Store token in localStorage
            localStorage.setItem('authToken', data.token);

            // Store user data
            const userData = {
                id: data.user.id,
                name: `${data.user.firstName} ${data.user.lastName}`,
                type: data.user.accountType === 'student' ? 'Estudante' :
                    data.user.accountType === 'teacher' ? 'Docente' :
                        data.user.accountType === 'researcher' ? 'Investigador' :
                            data.user.accountType === 'staff' ? 'Funcionário' :
                                data.user.accountType === 'admin' ? 'Administrador' : 'Utilizador',
                email: data.user.email,
                accountType: data.user.accountType
            };

            onLogin(userData);
            announce('Login realizado com sucesso');
            onClose();
        } catch (err: any) {
            setError(err.message || 'Erro ao fazer login. Tente novamente.');
            announce('Erro no login');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRegisterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        // Validation
        if (registerData.password !== registerData.confirmPassword) {
            setError('As palavras-passe não coincidem');
            setIsLoading(false);
            return;
        }

        if (registerData.password.length < 6) {
            setError('A palavra-passe deve ter pelo menos 6 caracteres');
            setIsLoading(false);
            return;
        }

        if (!registerData.agreeToTerms) {
            setError('Deve aceitar os termos e condições');
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: registerData.email,
                    password: registerData.password,
                    firstName: registerData.firstName,
                    lastName: registerData.lastName,
                    studentNumber: registerData.studentNumber,
                    course: registerData.course
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Registration failed');
            }

            setSuccess('Conta criada com sucesso! Faça login para continuar.');
            setIsRegistering(false);
            announce('Registo realizado com sucesso');
        } catch (err: any) {
            setError(err.message || 'Erro ao criar conta. Tente novamente.');
            announce('Erro no registo');
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement>,
        formType: 'login' | 'register'
    ) => {
        const { name, value, type, checked } = e.target;
        const inputValue = type === 'checkbox' ? checked : value;

        if (formType === 'login') {
            setLoginData(prev => ({ ...prev, [name]: inputValue }));
        } else {
            setRegisterData(prev => ({ ...prev, [name]: inputValue }));
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div
                className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
                onClick={onClose}
                aria-hidden="true"
            />

            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    className="relative w-full max-w-md bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl border border-gray-200 dark:border-dark-border transform transition-all"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-title"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border">
                        <h2 id="modal-title" className="text-xl font-semibold text-gray-900 dark:text-dark-text">
                            {isRegistering ? 'Criar Conta' : 'Entrar na Biblioteca'}
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            aria-label="Fechar modal"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {/* Error/Success Messages */}
                        {error && (
                            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center">
                                <AlertCircle size={16} className="text-red-600 dark:text-red-400 mr-2 flex-shrink-0" />
                                <span className="text-sm text-red-700 dark:text-red-300">{error}</span>
                            </div>
                        )}

                        {success && (
                            <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-center">
                                <CheckCircle size={16} className="text-green-600 dark:text-green-400 mr-2 flex-shrink-0" />
                                <span className="text-sm text-green-700 dark:text-green-300">{success}</span>
                            </div>
                        )}

                        {/* Login Form */}
                        {!isRegistering && (
                            <form onSubmit={handleLoginSubmit} className="space-y-4">
                                <div>
                                    <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        Email
                                    </label>
                                    <input
                                        id="login-email"
                                        type="email"
                                        name="email"
                                        value={loginData.email}
                                        onChange={(e) => handleInputChange(e, 'login')}
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                        placeholder="seu.email@exemplo.com"
                                        autoComplete="email"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        Palavra-passe
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="login-password"
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={loginData.password}
                                            onChange={(e) => handleInputChange(e, 'login')}
                                            required
                                            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="••••••••"
                                            autoComplete="current-password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                            aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            name="rememberMe"
                                            checked={loginData.rememberMe}
                                            onChange={(e) => handleInputChange(e, 'login')}
                                            className="w-4 h-4 text-isla-primary border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary rounded focus:ring-isla-primary focus:ring-2"
                                        />
                                        <span className="ml-2 text-sm text-gray-600 dark:text-dark-text-secondary">
                                            Lembrar-me
                                        </span>
                                    </label>
                                    <button
                                        type="button"
                                        className="text-sm text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                    >
                                        Esqueceu a palavra-passe?
                                    </button>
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
                                            <LogIn size={16} className="mr-2" />
                                            Entrar
                                        </>
                                    )}
                                </button>
                            </form>
                        )}

                        {/* Register Form */}
                        {isRegistering && (
                            <form onSubmit={handleRegisterSubmit} className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label htmlFor="register-firstName" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            Nome
                                        </label>
                                        <input
                                            id="register-firstName"
                                            type="text"
                                            name="firstName"
                                            value={registerData.firstName}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="João"
                                            autoComplete="given-name"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="register-lastName" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            Apelido
                                        </label>
                                        <input
                                            id="register-lastName"
                                            type="text"
                                            name="lastName"
                                            value={registerData.lastName}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="Silva"
                                            autoComplete="family-name"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="register-email" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        Email
                                    </label>
                                    <input
                                        id="register-email"
                                        type="email"
                                        name="email"
                                        value={registerData.email}
                                        onChange={(e) => handleInputChange(e, 'register')}
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                        placeholder="joao.silva@student.islagaia.pt"
                                        autoComplete="email"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label htmlFor="register-studentNumber" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            Número de Estudante
                                        </label>
                                        <input
                                            id="register-studentNumber"
                                            type="text"
                                            name="studentNumber"
                                            value={registerData.studentNumber}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="2024001"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="register-course" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                            Curso
                                        </label>
                                        <input
                                            id="register-course"
                                            type="text"
                                            name="course"
                                            value={registerData.course}
                                            onChange={(e) => handleInputChange(e, 'register')}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-colors"
                                            placeholder="Gestão de Empresas"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="register-password" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        Palavra-passe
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
                                            aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="register-confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                                        Confirmar Palavra-passe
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
                                            aria-label={showConfirmPassword ? 'Ocultar confirmação' : 'Mostrar confirmação'}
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
                                        Aceito os{' '}
                                        <button
                                            type="button"
                                            className="text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent underline focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                        >
                                            termos e condições
                                        </button>{' '}
                                        e a{' '}
                                        <button
                                            type="button"
                                            className="text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent underline focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                                        >
                                            política de privacidade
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
                                        'Criar Conta'
                                    )}
                                </button>
                            </form>
                        )}

                        {/* Switch between login and register */}
                        <div className="mt-6 text-center">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsRegistering(!isRegistering);
                                    setError('');
                                    setSuccess('');
                                }}
                                className="text-sm text-isla-primary hover:text-isla-secondary dark:hover:text-isla-accent focus:outline-none focus:ring-2 focus:ring-isla-primary rounded"
                            >
                                {isRegistering
                                    ? 'Já tem conta? Faça login'
                                    : 'Não tem conta? Crie uma nova'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};