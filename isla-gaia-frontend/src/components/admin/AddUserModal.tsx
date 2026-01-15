import React, { useState } from 'react';
import { X, User, Mail, Phone, Building, GraduationCap, Check, UserPlus } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';

interface AddUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
}

/**
 * Modal component for creating new user accounts by administrators.
 * Provides a comprehensive form for creating students, professors, librarians, and admins.
 * 
 * Features:
 * - Two-section form: Basic Information and Additional Information
 * - Dynamic fields based on account type (student/professor numbers, employee numbers)
 * - Automatic prefix handling for student (a) and professor (p) numbers
 * - Password field with minimum 6 characters validation
 * - Active/inactive account toggle
 * - Dark mode support with responsive design
 * 
 * @param {AddUserModalProps} props - Component props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSuccess - Callback executed on successful user creation
 * @param {Function} props.announce - Function to announce messages to screen readers
 * 
 * @returns {JSX.Element | null} Modal for creating users or null if not open
 */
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
        course: '',
        isActive: true
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    /**
     * Generates headers for API requests.
     * NOTE: Authentication is handled via HTTP-only cookies.
     * No need to manually add Authorization header - use credentials: 'include' instead.
     *
     * @returns {Object} HTTP headers object with Content-Type
     */
    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    /**
     * Handles form submission to create a new user account.
     * Transforms form data to match API requirements and submits.
     * 
     * Logic:
     * - Maps form field names to API expected names (camelCase to snake_case)
     * - Sends only defined optional fields to avoid null values
     * - Shows toast notifications for success/error states
     * 
     * Side effects:
     * - Sets isSubmitting to true during API call
     * - Calls onSuccess callback on successful creation
     * - Calls resetForm to clear the form
     * - Shows toast messages for user feedback
     * - Calls announce function for screen readers
     * - Resets isSubmitting state in finally block
     * 
     * @param {React.FormEvent} e - Form submission event
     * @returns {Promise<void>} Promise that resolves when submission completes
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Build request body with only defined fields
            const requestBody: any = {
                email: formData.email,
                password: formData.password,
                first_name: formData.firstName,
                account_type: formData.accountType,
                is_active: formData.isActive
            };

            // Add optional fields only if they have values
            if (formData.studentNumber) requestBody.student_number = formData.studentNumber;
            if (formData.employeeNumber) requestBody.employee_number = formData.employeeNumber;
            if (formData.phone) requestBody.phonenumber = formData.phone;
            if (formData.course) requestBody.course = formData.course;

            const response = await fetch(`${API_BASE_URL}/admin/users`, {
                method: 'POST',
                headers: getAuthHeaders(),
                credentials: 'include',
                body: JSON.stringify(requestBody)
            });

            if (response.ok) {
                toast.success(t('adminPanel.userCreatedSuccess') || 'Utilizador criado com sucesso!');
                announce(t('adminPanel.userCreatedSuccess') || 'Utilizador criado com sucesso!');
                onSuccess();
                resetForm();
            } else {
                const errorData = await response.json();
                const errorMessage = errorData.error || errorData.errors?.[0]?.msg || t('adminPanel.errorCreatingUser') || 'Erro ao criar utilizador';
                console.error('Error response:', errorData);
                toast.error(errorMessage);
                announce(errorMessage);
            }
        } catch (error) {
            console.error('Error creating user:', error);
            const errorMessage = error instanceof Error ? error.message : t('adminPanel.errorCreatingUser') || 'Erro ao criar utilizador';
            toast.error(errorMessage);
            announce(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    /**
     * Resets all form fields to their initial default values.
     * Clears all user input and restores default account type and active status.
     * 
     * Side effects:
     * - Resets formData to initial state
     * - Sets accountType to 'student' (default)
     * - Sets isActive to true (default)
     * - Clears all text fields
     * 
     * @returns {void}
     */
    const resetForm = () => {
        setFormData({
            email: '',
            password: '',
            firstName: '',
            accountType: 'student',
            studentNumber: '',
            employeeNumber: '',
            phone: '',
            course: '',
            isActive: true
        });
    };

    /**
     * Closes the modal and resets the form.
     * Combines form reset with modal closure callback.
     * 
     * Side effects:
     * - Calls resetForm to clear all fields
     * - Calls onClose callback to hide modal
     * 
     * @returns {void}
     */
    const handleClose = () => {
        resetForm();
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border">
                    <button
                        onClick={handleClose}
                        className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 transition-colors"
                        aria-label="Fechar"
                    >
                        <X size={20} />
                    </button>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                            <UserPlus size={24} className="text-white" />
                        </div>
                        <div className="flex-1 pt-1">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                {t('adminPanel.createUser') || 'Criar Utilizador'}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                Preencha os dados do novo utilizador
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                    <div className="p-8 space-y-8">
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
                                            id="user-firstName"
                                            name="firstName"
                                            required
                                            value={formData.firstName}
                                            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                            placeholder="Digite o nome do utilizador"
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
                                            id="user-email"
                                            name="email"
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
                                        {t('login.password') || 'Palavra-passe'} *
                                    </label>
                                    <input
                                        type="password"
                                        id="user-password"
                                        name="password"
                                        required
                                        minLength={6}
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        placeholder={t('adminPanel.passwordPlaceholder') || 'Mínimo 6 caracteres'}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('adminPanel.accountType') || 'Tipo de Conta'} *
                                    </label>
                                    <select
                                        id="user-accountType"
                                        name="accountType"
                                        value={formData.accountType}
                                        onChange={(e) => {
                                            const newAccountType = e.target.value;
                                            const prefix = newAccountType === 'professor' ? 'p' : newAccountType === 'student' ? 'a' : '';
                                            const currentNumber = formData.studentNumber.substring(1);
                                            setFormData({
                                                ...formData,
                                                accountType: newAccountType,
                                                studentNumber: currentNumber && prefix ? prefix + currentNumber : ''
                                            });
                                        }}
                                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                    >
                                        <option value="student">{t('accountType.student') || 'Estudante'}</option>
                                        <option value="professor">{t('accountType.professor') || 'Professor'}</option>
                                        <option value="librarian">{t('accountType.librarian') || 'Bibliotecário'}</option>
                                        <option value="admin">{t('accountType.admin') || 'Administrador'}</option>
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
                                {(formData.accountType === 'student' || formData.accountType === 'professor') && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                                {formData.accountType === 'professor'
                                                    ? (t('adminPanel.professorNumber') || 'Número de Professor')
                                                    : (t('adminPanel.studentNumber') || 'Número de Estudante')
                                                }
                                            </label>
                                            <div className="relative">
                                                <GraduationCap className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                                <input
                                                    type="text"
                                                    id="user-studentNumber"
                                                    name="studentNumber"
                                                    value={formData.studentNumber}
                                                    onChange={(e) => {
                                                        const prefix = formData.accountType === 'professor' ? 'p' : 'a';
                                                        const inputValue = e.target.value;
                                                        // Allow input with or without prefix, but store with prefix
                                                        const numericValue = inputValue.replace(/[^0-9pPaA]/g, '').replace(/^[pPaA]/, '');
                                                        setFormData({ ...formData, studentNumber: prefix + numericValue });
                                                    }}
                                                    placeholder={formData.accountType === 'professor' ? 'p123456' : 'a123456'}
                                                    className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                                />
                                            </div>
                                            <p className="mt-2 text-xs text-gray-500 dark:text-dark-text-muted">
                                                {formData.accountType === 'professor'
                                                    ? (t('adminPanel.professorNumberHint') || 'Começa com "p" para professor')
                                                    : (t('adminPanel.studentNumberHint') || 'Começa com "a" para aluno')
                                                }
                                            </p>
                                        </div>

                                        {formData.accountType === 'student' && (
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                                    {t('adminPanel.course') || 'Curso'}
                                                </label>
                                                <input
                                                    type="text"
                                                    id="user-course"
                                                    name="course"
                                                    value={formData.course}
                                                    onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                                                    className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                                    placeholder="Nome do curso"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}

                                {(formData.accountType === 'librarian' || formData.accountType === 'admin') && (
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('adminPanel.employeeNumber') || 'Número de Funcionário'}
                                        </label>
                                        <div className="relative">
                                            <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                id="user-employeeNumber"
                                                name="employeeNumber"
                                                value={formData.employeeNumber}
                                                onChange={(e) => setFormData({ ...formData, employeeNumber: e.target.value })}
                                                className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                                placeholder="Número"
                                            />
                                        </div>
                                    </div>
                                )}

                                {formData.accountType === 'student' && (
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {t('adminPanel.phone') || 'Telefone'}
                                        </label>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="tel"
                                                id="user-phone"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                                placeholder="+351 912 345 678"
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center space-x-3 pt-2">
                                    <input
                                        type="checkbox"
                                        id="isActive"
                                        name="isActive"
                                        checked={formData.isActive}
                                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                        className="w-5 h-5 rounded border-2 border-gray-300 text-isla-primary focus:ring-isla-primary focus:ring-2"
                                    />
                                    <label htmlFor="isActive" className="text-sm font-medium text-gray-700 dark:text-dark-text">
                                        {t('adminPanel.activeAccount') || 'Conta Ativa'}
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="sticky bottom-0 bg-white dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-dark-border px-8 py-6 flex justify-end space-x-4">
                        <button
                            type="button"
                            onClick={handleClose}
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
                                    <span>A Criar...</span>
                                </>
                            ) : (
                                <>
                                    <Check size={20} />
                                    <span>{t('adminPanel.createUser') || 'Criar Utilizador'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
