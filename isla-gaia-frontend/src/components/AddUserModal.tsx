import React, { useState } from 'react';
import { X, User, Mail, Phone, Building, GraduationCap } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import toast from 'react-hot-toast';

interface AddUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
}

export const AddUserModal: React.FC<AddUserModalProps> = ({ isOpen, onClose, onSuccess, announce }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        firstName: '',
        accountType: 'student',
        studentNumber: '',
        employeeNumber: '',
        phone: '',
        department: '',
        course: '',
        isActive: true
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    const getAuthHeaders = () => {
        const token = localStorage.getItem('authToken');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_BASE_URL}/admin/users`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password,
                    first_name: formData.firstName,
                    account_type: formData.accountType,
                    student_number: formData.studentNumber || undefined,
                    employee_number: formData.employeeNumber || undefined,
                    phonenumber: formData.phone || undefined,
                    department: formData.department || undefined,
                    course: formData.course || undefined,
                    is_active: formData.isActive
                })
            });

            if (response.ok) {
                toast.success(t('adminPanel.userCreatedSuccess') || 'Utilizador criado com sucesso!');
                announce(t('adminPanel.userCreatedSuccess') || 'Utilizador criado com sucesso!');
                onSuccess();
                resetForm();
            } else {
                const error = await response.json();
                toast.error(error.error || t('adminPanel.errorCreatingUser') || 'Erro ao criar utilizador');
                announce(t('adminPanel.errorCreatingUser') || 'Erro ao criar utilizador');
            }
        } catch (error) {
            console.error('Error creating user:', error);
            toast.error(t('adminPanel.errorCreatingUser') || 'Erro ao criar utilizador');
            announce(t('adminPanel.errorCreatingUser') || 'Erro ao criar utilizador');
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({
            email: '',
            password: '',
            firstName: '',
            accountType: 'student',
            studentNumber: '',
            employeeNumber: '',
            phone: '',
            department: '',
            course: '',
            isActive: true
        });
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border sticky top-0 bg-white dark:bg-dark-bg-secondary z-10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text">
                        {t('adminPanel.createUser') || 'Criar Utilizador'}
                    </h2>
                    <button
                        onClick={handleClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        aria-label={t('common.close')}
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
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
                                    value={formData.firstName}
                                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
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
                                {t('login.password') || 'Palavra-passe'} *
                            </label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                placeholder={t('adminPanel.passwordPlaceholder') || 'Mínimo 6 caracteres'}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                {t('adminPanel.accountType') || 'Tipo de Conta'} *
                            </label>
                            <select
                                value={formData.accountType}
                                onChange={(e) => {
                                    const newAccountType = e.target.value;
                                    const prefix = newAccountType === 'professor' ? 'p' : newAccountType === 'student' ? 'a' : '';
                                    // Update student number with new prefix if there's an existing number
                                    const currentNumber = formData.studentNumber.substring(1); // Remove old prefix
                                    setFormData({
                                        ...formData,
                                        accountType: newAccountType,
                                        studentNumber: currentNumber && prefix ? prefix + currentNumber : ''
                                    });
                                }}
                                className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                            >
                                <option value="student">{t('accountType.student') || 'Estudante'}</option>
                                <option value="professor">{t('accountType.professor') || 'Professor'}</option>
                                <option value="librarian">{t('accountType.librarian') || 'Bibliotecário'}</option>
                                <option value="admin">{t('accountType.admin') || 'Administrador'}</option>
                            </select>
                        </div>
                    </div>

                    {/* Additional Information */}
                    <div className="space-y-4 border-t border-gray-200 dark:border-dark-border pt-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                            {t('adminPanel.additionalInformation') || 'Informações Adicionais'}
                        </h3>

                        {/* Student/Professor Number */}
                        {(formData.accountType === 'student' || formData.accountType === 'professor') && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {formData.accountType === 'professor'
                                            ? (t('adminPanel.professorNumber') || 'Número de Professor')
                                            : (t('adminPanel.studentNumber') || 'Número de Estudante')
                                        }
                                    </label>
                                    <div className="relative">
                                        <GraduationCap className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                        <div className="absolute left-10 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                                            {formData.accountType === 'professor' ? 'p' : 'a'}
                                        </div>
                                        <input
                                            type="text"
                                            value={formData.studentNumber.substring(1)}
                                            onChange={(e) => {
                                                const prefix = formData.accountType === 'professor' ? 'p' : 'a';
                                                const value = e.target.value.replace(/[^0-9]/g, ''); // Only numbers
                                                setFormData({ ...formData, studentNumber: prefix + value });
                                            }}
                                            placeholder="123456"
                                            className="w-full pl-14 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                        />
                                    </div>
                                    <p className="mt-1 text-xs text-gray-500 dark:text-dark-text-muted">
                                        {formData.accountType === 'professor'
                                            ? (t('adminPanel.professorNumberHint') || 'Começa com "p" para professor')
                                            : (t('adminPanel.studentNumberHint') || 'Começa com "a" para aluno')
                                        }
                                    </p>
                                </div>

                                {formData.accountType === 'student' && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                            {t('adminPanel.course') || 'Curso'}
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.course}
                                            onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {(formData.accountType === 'librarian' || formData.accountType === 'admin') && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('adminPanel.employeeNumber') || 'Número de Funcionário'}
                                    </label>
                                    <div className="relative">
                                        <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                        <input
                                            type="text"
                                            value={formData.employeeNumber}
                                            onChange={(e) => setFormData({ ...formData, employeeNumber: e.target.value })}
                                            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                                        {t('adminPanel.department') || 'Departamento'}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.department}
                                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                    />
                                </div>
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
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Options */}
                    <div className="space-y-4 border-t border-gray-200 dark:border-dark-border pt-4">
                        <div className="flex items-center space-x-3">
                            <input
                                type="checkbox"
                                id="isActive"
                                checked={formData.isActive}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                className="w-4 h-4 text-isla-primary border-gray-300 rounded focus:ring-isla-primary"
                            />
                            <label htmlFor="isActive" className="text-sm text-gray-700 dark:text-dark-text-secondary">
                                {t('adminPanel.activeAccount') || 'Conta Ativa'}
                            </label>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end space-x-3 border-t border-gray-200 dark:border-dark-border pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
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
                                    <span>{t('common.creating') || 'A criar...'}</span>
                                </>
                            ) : (
                                <span>{t('adminPanel.createUser') || 'Criar Utilizador'}</span>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
