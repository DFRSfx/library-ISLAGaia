import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, GraduationCap } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border sticky top-0 bg-white dark:bg-dark-bg-secondary z-10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.editUser') || 'Editar Utilizador'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        aria-label={t('common.close')}
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* User ID Badge */}
                    <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg p-3">
                        <span className="text-sm text-gray-600 dark:text-dark-text-secondary">
                            {t('adminPanel.userId') || 'ID'}: <strong className="text-gray-900 dark:text-dark-text">{user.numero_estudante || `#${user.id}`}</strong>
                        </span>
                    </div>

                    {/* Basic Information */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.basicInformation') || 'Informações Básicas'}
                        </h3>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('login.firstName') || 'Nome'} *
                            </label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    type="text"
                                    required
                                    value={formData.nome}
                                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('login.email') || 'Email'} *
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('adminPanel.accountType') || 'Tipo de Conta'} *
                            </label>
                            <select
                                value={formData.role}
                                onChange={(e) => {
                                    const newRole = e.target.value;
                                    const prefix = newRole === 'PROFESSOR' ? 'p' : newRole === 'STUDENT' ? 'a' : '';
                                    // Update student number with new prefix if there's an existing number
                                    const currentNumber = formData.numero_estudante.substring(1); // Remove old prefix
                                    setFormData({
                                        ...formData,
                                        role: newRole,
                                        numero_estudante: currentNumber && prefix ? prefix + currentNumber : formData.numero_estudante
                                    });
                                }}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            >
                                <option value="STUDENT">{t('accountType.student') || 'Estudante'}</option>
                                <option value="PROFESSOR">{t('accountType.professor') || 'Professor'}</option>
                                <option value="LIBRARIAN">{t('accountType.librarian') || 'Bibliotecário'}</option>
                                <option value="ADMIN">{t('accountType.admin') || 'Administrador'}</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('common.status') || 'Estado'} *
                            </label>
                            <select
                                value={formData.estado}
                                onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            >
                                <option value="activo">{t('adminPanel.active') || 'Ativo'}</option>
                                <option value="suspenso">{t('adminPanel.suspended') || 'Suspenso'}</option>
                            </select>
                        </div>
                    </div>

                    {/* Additional Information */}
                    <div className="space-y-4 border-t border-gray-200 dark:border-dark-border pt-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.additionalInformation') || 'Informações Adicionais'}
                        </h3>

                        {/* Student/Professor Number */}
                        {(formData.role === 'STUDENT' || formData.role === 'PROFESSOR') && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                    {formData.role === 'PROFESSOR'
                                        ? (t('adminPanel.professorNumber') || 'Número de Professor')
                                        : (t('adminPanel.studentNumber') || 'Número de Estudante')
                                    }
                                </label>
                                <div className="relative">
                                    <GraduationCap className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                    <div className="absolute left-10 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                                        {formData.role === 'PROFESSOR' ? 'p' : 'a'}
                                    </div>
                                    <input
                                        type="text"
                                        value={formData.numero_estudante.substring(1)}
                                        onChange={(e) => {
                                            const prefix = formData.role === 'PROFESSOR' ? 'p' : 'a';
                                            const value = e.target.value.replace(/[^0-9]/g, ''); // Only numbers
                                            setFormData({ ...formData, numero_estudante: prefix + value });
                                        }}
                                        placeholder="123456"
                                        className="w-full pl-14 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>
                                <p className="mt-1 text-xs text-gray-500 dark:text-dark-text-muted">
                                    {formData.role === 'PROFESSOR'
                                        ? (t('adminPanel.professorNumberHint') || 'Começa com "p" para professor')
                                        : (t('adminPanel.studentNumberHint') || 'Começa com "a" para aluno')
                                    }
                                </p>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('adminPanel.phone') || 'Telefone'}
                            </label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    type="tel"
                                    value={formData.phonenumber}
                                    onChange={(e) => setFormData({ ...formData, phonenumber: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end space-x-3 border-t border-gray-200 dark:border-dark-border pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 dark:text-dark-text bg-gray-100 dark:bg-dark-bg-tertiary rounded-lg hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
                            disabled={isSubmitting}
                        >
                            {t('common.cancel') || 'Cancelar'}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 bg-isla-primary text-white rounded-lg hover:bg-isla-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>{t('common.saving') || 'A guardar...'}</span>
                                </>
                            ) : (
                                <span>{t('adminPanel.update') || 'Guardar'}</span>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
