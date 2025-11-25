import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, GraduationCap, Check, UserCog } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';

interface EditUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
    user: {
        id: number;
        email: string;
        nome: string;
        role: string;
        numero_estudante?: string;
        departamento_id?: number;
        phonenumber?: string;
        estado: string;
    } | null;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({ isOpen, onClose, onSuccess, announce, user }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        nome: '',
        role: 'STUDENT',
        numero_estudante: '',
        phonenumber: '',
        estado: 'activo'
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Constructs authentication headers for API requests.
     * Retrieves the auth token from localStorage and formats it as a Bearer token.
     *
     * @returns {Object} Headers object with Authorization and Content-Type
     * @returns {string} return.Authorization - Bearer token for authentication
     * @returns {string} return.Content-Type - Set to 'application/json'
     */
    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        if (user) {
            setFormData({
                email: user.email || '',
                nome: user.nome || '',
                role: user.role || 'STUDENT',
                numero_estudante: user.numero_estudante || '',
                phonenumber: user.phonenumber?.toString() || '',
                estado: user.estado || 'activo'
            });
        }
    }, [user]);

    /**
     * Handles form submission to update user information.
     * Validates data, converts phonenumber to integer, and sends a PUT request.
     * Displays success/error toast notifications and calls onSuccess on completion.
     *
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>}
     *
     * @sideEffects
     * - Prevents default form submission
     * - Sets isSubmitting state during request
     * - Makes authenticated PUT request to /admin/users/{userIdentifier}
     * - Displays toast notifications for success/error
     * - Announces success/error to screen readers
     * - Calls onSuccess callback on successful update
     * - Converts phonenumber string to integer
     *
     * @remarks
     * Uses either numero_estudante or user ID as the identifier in the API endpoint
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setIsSubmitting(true);

        try {
            const userIdentifier = user.numero_estudante || user.id;
            
            const response = await fetch(`${API_BASE_URL}/admin/users/${userIdentifier}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    email: formData.email,
                    nome: formData.nome,
                    role: formData.role,
                    numero_estudante: formData.numero_estudante || undefined,
                    phonenumber: formData.phonenumber ? parseInt(formData.phonenumber) : undefined,
                    estado: formData.estado
                })
            });

            if (response.ok) {
                toast.success(t('adminPanel.userUpdatedSuccess') || 'Utilizador atualizado com sucesso!');
                announce(t('adminPanel.userUpdatedSuccess') || 'Utilizador atualizado com sucesso!');
                onSuccess();
            } else {
                const error = await response.json();
                const errorMsg = error.error || error.details || t('adminPanel.errorUpdatingUser') || 'Erro ao atualizar utilizador';
                toast.error(errorMsg);
                announce(errorMsg);
            }
        } catch (error) {
            console.error('Error updating user:', error);
            toast.error(t('adminPanel.errorUpdatingUser') || 'Erro ao atualizar utilizador');
            announce(t('adminPanel.errorUpdatingUser') || 'Erro ao atualizar utilizador');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen || !user) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 transition-colors"
                        aria-label="Fechar"
                    >
                        <X size={20} />
                    </button>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                            <UserCog size={24} className="text-white" />
                        </div>
                        <div className="flex-1 pt-1">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                {t('adminPanel.editUser') || 'Editar Utilizador'}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                Atualize os dados do utilizador
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                    <div className="p-8 space-y-8">
                        {/* User ID Badge */}
                        <div className="bg-gradient-to-r from-isla-primary/10 to-isla-primary-dark/10 dark:from-isla-primary/20 dark:to-isla-primary-dark/20 rounded-xl p-4 border border-isla-primary/20 dark:border-isla-primary/30">
                            <span className="text-sm text-gray-700 dark:text-dark-text-secondary">
                                {t('adminPanel.userId') || 'ID do Utilizador'}: <strong className="text-isla-primary dark:text-isla-primary-light font-bold text-base">{user.numero_estudante || `#${user.id}`}</strong>
                            </span>
                        </div>

                        {/* Section 1: Basic Information */}
                        <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                <div className="w-8 h-8 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-sm font-bold">1</div>
                                {t('adminPanel.basicInformation') || 'Informações Básicas'}
                            </h3>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('login.firstName') || 'Nome'} *
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                        <input
                                            type="text"
                                            required
                                            value={formData.nome}
                                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="Nome do utilizador"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('login.email') || 'Email'} *
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="email@example.com"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('adminPanel.accountType') || 'Tipo de Conta'} *
                                    </label>
                                    <select
                                        value={formData.role}
                                        onChange={(e) => {
                                            const newRole = e.target.value;
                                            const prefix = newRole === 'PROFESSOR' ? 'p' : newRole === 'STUDENT' ? 'a' : '';
                                            const currentNumber = formData.numero_estudante.substring(1);
                                            setFormData({
                                                ...formData,
                                                role: newRole,
                                                numero_estudante: currentNumber && prefix ? prefix + currentNumber : formData.numero_estudante
                                            });
                                        }}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                    >
                                        <option value="STUDENT">{t('accountType.student') || 'Estudante'}</option>
                                        <option value="PROFESSOR">{t('accountType.professor') || 'Professor'}</option>
                                        <option value="LIBRARIAN">{t('accountType.librarian') || 'Bibliotecário'}</option>
                                        <option value="ADMIN">{t('accountType.admin') || 'Administrador'}</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('common.status') || 'Estado'} *
                                    </label>
                                    <select
                                        value={formData.estado}
                                        onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                    >
                                        <option value="activo">{t('adminPanel.active') || 'Ativo'}</option>
                                        <option value="suspenso">{t('adminPanel.suspended') || 'Suspenso'}</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Section 2: Additional Information */}
                        <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-xl p-6 border border-gray-200 dark:border-dark-border">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text mb-4 flex items-center">
                                <div className="w-8 h-8 bg-isla-primary text-white rounded-full flex items-center justify-center mr-3 text-sm font-bold">2</div>
                                {t('adminPanel.additionalInformation') || 'Informações Adicionais'}
                            </h3>

                            <div className="space-y-6">
                                {/* Student/Professor Number */}
                                {(formData.role === 'STUDENT' || formData.role === 'PROFESSOR') && (
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {formData.role === 'PROFESSOR'
                                                ? (t('adminPanel.professorNumber') || 'Número de Professor')
                                                : (t('adminPanel.studentNumber') || 'Número de Estudante')
                                            }
                                        </label>
                                        <div className="relative">
                                            <GraduationCap className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <div className="absolute left-11 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                                                {formData.role === 'PROFESSOR' ? 'p' : 'a'}
                                            </div>
                                            <input
                                                type="text"
                                                value={formData.numero_estudante.substring(1)}
                                                onChange={(e) => {
                                                    const prefix = formData.role === 'PROFESSOR' ? 'p' : 'a';
                                                    const value = e.target.value.replace(/[^0-9]/g, '');
                                                    setFormData({ ...formData, numero_estudante: prefix + value });
                                                }}
                                                placeholder="123456"
                                                className="w-full pl-16 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            />
                                        </div>
                                        <p className="mt-2 text-xs text-gray-500 dark:text-dark-text-muted">
                                            {formData.role === 'PROFESSOR'
                                                ? (t('adminPanel.professorNumberHint') || 'Começa com "p" para professor')
                                                : (t('adminPanel.studentNumberHint') || 'Começa com "a" para aluno')
                                            }
                                        </p>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('adminPanel.phone') || 'Telefone'}
                                    </label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                        <input
                                            type="tel"
                                            value={formData.phonenumber}
                                            onChange={(e) => setFormData({ ...formData, phonenumber: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="+351 912 345 678"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="sticky bottom-0 bg-white dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-dark-border px-8 py-6 flex justify-end space-x-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors"
                            disabled={isSubmitting}
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-8 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all flex items-center space-x-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>A Guardar...</span>
                                </>
                            ) : (
                                <>
                                    <Check size={20} />
                                    <span>{t('adminPanel.update') || 'Guardar Alterações'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
