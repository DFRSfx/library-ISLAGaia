import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, GraduationCap, Check, UserCog } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';

interface EditUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    announce: (message: string) => void;
    currentUserRole: string; // Role do utilizador que está a fazer a edição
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

export const EditUserModal: React.FC<EditUserModalProps> = ({ isOpen, onClose, onSuccess, announce, currentUserRole, user }) => {
    const { t } = useLanguage();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        nome: '',
        role: 'STUDENT',
        numero_interno: '',
        phonenumber: '',
        estado: 'activo'
    });

    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

    // Determinar quais roles o utilizador atual pode atribuir
    const getAvailableRoles = () => {
        const normalizedCurrentRole = currentUserRole?.toUpperCase();

        if (normalizedCurrentRole === 'ADMIN') {
            // Admin pode atribuir TODOS os roles
            return ['STUDENT', 'PROFESSOR', 'LIBRARIAN', 'ADMIN'];
        }

        // Bibliotecário pode atribuir LIBRARIAN, PROFESSOR e STUDENT (não pode atribuir ADMIN)
        return ['STUDENT', 'PROFESSOR', 'LIBRARIAN'];
    };

    const availableRoles = getAvailableRoles();

    const getAuthHeaders = () => {
        return {
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        if (user) {
            setFormData({
                email: user.email || '',
                nome: user.nome || '',
                role: user.role || 'STUDENT',
                numero_interno: user.numero_estudante || '',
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
                credentials: 'include',
                body: JSON.stringify({
                    email: formData.email,
                    nome: formData.nome,
                    role: formData.role,
                    numero_interno: formData.numero_interno || undefined,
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
        /* A11Y & UX IMPROVEMENTS:
           1. role="dialog" and aria-modal="true" for screen readers.
           2. bg-black/75 for better focus without blur lag.
           3. z-[60] to ensure it sits on top of everything.
        */
        <div 
            className="fixed inset-0 bg-black/75 flex items-center justify-center z-[60] p-4 transition-opacity duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
        >
            <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col transform transition-all">
                
                {/* Header */}
                <div className="relative px-6 pt-6 pb-6 border-b border-gray-100 dark:border-dark-border flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 text-gray-400 dark:text-dark-text-muted hover:text-gray-600 dark:hover:text-dark-text hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary/50 transition-colors"
                        aria-label={t('common.close')}
                    >
                        <X size={20} />
                    </button>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                            <UserCog size={24} className="text-white" />
                        </div>
                        <div className="flex-1 pt-1">
                            {/* A11Y: Added ID for aria-labelledby */}
                            <h2 id="modal-title" className="text-xl font-bold text-gray-900 dark:text-dark-text mb-1">
                                {t('adminPanel.editUser') || 'Editar Utilizador'}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-dark-text-secondary">
                                {t('adminPanel.updateUserData')}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form Body - Scrollable */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar">
                    <div className="p-8 space-y-8">
                        
                        {/* UX FIX: Neutral Gray Badge instead of Red (Error) */}
                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 flex items-center gap-3">
                            <div className="p-2 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
                                <User size={16} className="text-gray-500 dark:text-gray-300"/>
                            </div>
                            <span className="text-sm text-gray-600 dark:text-gray-300">
                                {t('adminPanel.userId') || 'ID do Utilizador'}: 
                                <strong className="ml-2 text-gray-900 dark:text-white font-mono text-base tracking-wide">
                                    {user.numero_estudante || `#${user.id}`}
                                </strong>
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
                                    <label htmlFor="userName" className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('login.firstName') || 'Nome'} *
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={18} />
                                        <input
                                            id="userName"
                                            name="name"
                                            type="text"
                                            required
                                            value={formData.nome}
                                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all placeholder:text-gray-400"
                                            placeholder={t('adminPanel.userName')}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="userEmail" className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('login.email') || 'Email'} *
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={18} />
                                        <input
                                            id="userEmail"
                                            name="email"
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all placeholder:text-gray-400"
                                            placeholder="email@example.com"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="accountType" className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('adminPanel.accountType') || 'Tipo de Conta'} *
                                    </label>
                                    <div className="relative">
                                        <select
                                            id="accountType"
                                            name="role"
                                            value={formData.role}
                                            onChange={(e) => {
                                                const newRole = e.target.value;
                                                const prefix = newRole === 'PROFESSOR' ? 'p' : newRole === 'STUDENT' ? 'a' : '';
                                                const currentNumber = formData.numero_interno.substring(1);
                                                setFormData({
                                                    ...formData,
                                                    role: newRole,
                                                    numero_interno: currentNumber && prefix ? prefix + currentNumber : formData.numero_interno
                                                });
                                            }}
                                            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all"
                                        >
                                            {availableRoles.includes('STUDENT') && (
                                                <option value="STUDENT">{t('accountType.student') || 'Estudante'}</option>
                                            )}
                                            {availableRoles.includes('PROFESSOR') && (
                                                <option value="PROFESSOR">{t('accountType.professor') || 'Professor'}</option>
                                            )}
                                            {availableRoles.includes('LIBRARIAN') && (
                                                <option value="LIBRARIAN">{t('accountType.librarian') || 'Bibliotecário'}</option>
                                            )}
                                            {availableRoles.includes('ADMIN') && (
                                                <option value="ADMIN">{t('accountType.admin') || 'Administrador'}</option>
                                            )}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="accountStatus" className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('common.status') || 'Estado'} *
                                    </label>
                                    <select
                                        id="accountStatus"
                                        name="status"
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
                                        <label htmlFor="internalNumber" className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                            {formData.role === 'PROFESSOR'
                                                ? (t('adminPanel.professorNumber') || 'Número de Professor')
                                                : (t('adminPanel.studentNumber') || 'Número de Estudante')
                                            }
                                        </label>
                                        <div className="relative">
                                            <GraduationCap className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={18} />
                                            <div className="absolute left-11 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium select-none">
                                                {formData.role === 'PROFESSOR' ? 'p' : 'a'}
                                            </div>
                                            <input
                                                id="internalNumber"
                                                name="internalNumber"
                                                type="text"
                                                value={formData.numero_interno.substring(1)}
                                                onChange={(e) => {
                                                    const prefix = formData.role === 'PROFESSOR' ? 'p' : 'a';
                                                    const value = e.target.value.replace(/[^0-9]/g, '');
                                                    setFormData({ ...formData, numero_interno: prefix + value });
                                                }}
                                                placeholder="123456"
                                                className="w-full pl-16 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all placeholder:text-gray-400"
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
                                    <label htmlFor="phoneNumber" className="block text-sm font-semibold text-gray-700 dark:text-dark-text mb-2">
                                        {t('adminPanel.phone') || 'Telefone'}
                                    </label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={18} />
                                        <input
                                            id="phoneNumber"
                                            name="phone"
                                            type="tel"
                                            value={formData.phonenumber}
                                            onChange={(e) => setFormData({ ...formData, phonenumber: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text rounded-xl focus:outline-none focus:ring-2 focus:ring-isla-primary focus:border-transparent transition-all placeholder:text-gray-400"
                                            placeholder="+351 912 345 678"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Actions - Sticky */}
                    <div className="sticky bottom-0 bg-white dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-dark-border px-8 py-6 flex justify-end space-x-4 z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 bg-gray-100 dark:bg-dark-bg-tertiary text-gray-700 dark:text-dark-text rounded-xl hover:bg-gray-200 dark:hover:bg-dark-bg font-medium transition-colors focus:ring-2 focus:ring-gray-300 outline-none"
                            disabled={isSubmitting}
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-8 py-3 bg-isla-primary dark:bg-isla-primary text-white dark:text-white rounded-xl hover:bg-isla-primary-dark dark:hover:bg-isla-primary-dark hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all flex items-center space-x-2 focus:ring-2 focus:ring-offset-2 focus:ring-isla-primary outline-none"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>{t('common.saving')}</span>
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