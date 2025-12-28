import React, { useState, useEffect } from 'react';
import {
    Save,
    RotateCcw,
    AlertCircle,
    CheckCircle,
    Mail,
    Phone,
    MapPin,
    Clock,
    Share2,
    Sliders
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';

interface Setting {
    setting_key: string;
    setting_value: string;
    setting_type: 'text' | 'email' | 'phone' | 'textarea' | 'url' | 'number';
    category: 'general' | 'contact' | 'hours' | 'social' | 'service';
    description: string;
    is_public: boolean;
    updated_at: string;
    updated_by: number | null;
}

interface GlobalSettingsTabProps {
    user: any;
    announce: (message: string) => void;
}

const categoryIcons: Record<string, React.ComponentType<any>> = {
    general: Sliders,
    contact: MapPin,
    hours: Clock,
    social: Share2,
    service: AlertCircle
};

const categoryLabels: Record<string, string> = {
    general: 'General Settings',
    contact: 'Contact Information',
    hours: 'Operating Hours',
    social: 'Social Media',
    service: 'Service Parameters'
};

export const GlobalSettingsTab: React.FC<GlobalSettingsTabProps> = ({ user, announce }) => {
    const { t } = useLanguage();
    const [settings, setSettings] = useState<Setting[]>([]);
    const [editedValues, setEditedValues] = useState<Record<string, { value: string; updated_at: string }>>({});
    const [loading, setLoading] = useState(true);
    const [savingKeys, setSavingKeys] = useState<Set<string>>(new Set());

    // Fetch settings from admin endpoint
    const fetchSettings = async () => {
        try {
            const response = await fetch('/api/settings/admin/settings', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch settings: ${response.status}`);
            }

            const data = await response.json();
            setSettings(data);
            setEditedValues({});
        } catch (error) {
            console.error('Error fetching settings:', error);
            toast.error(t('adminPanel.errorLoadingSettings') || 'Erro ao carregar configurações');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    // Handle save for individual setting
    const handleSave = async (key: string) => {
        const setting = settings.find(s => s.setting_key === key);
        if (!setting) return;

        const edited = editedValues[key];
        if (!edited) return;

        setSavingKeys(prev => new Set(prev).add(key));

        try {
            const response = await fetch(`/api/settings/admin/settings/${key}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    value: edited.value,
                    updated_at: setting.updated_at
                })
            });

            if (response.status === 409) {
                // Conflict: another admin changed this setting
                toast.error(t('adminPanel.settingConflict') || 'Esta configuração foi alterada por outro administrador. Recarregando...');
                await fetchSettings();
                return;
            }

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to save setting');
            }

            const updatedSetting = await response.json();

            // Update settings list
            setSettings(prev =>
                prev.map(s =>
                    s.setting_key === key ? updatedSetting.setting : s
                )
            );

            // Clear edited value
            setEditedValues(prev => {
                const newValues = { ...prev };
                delete newValues[key];
                return newValues;
            });

            toast.success(t('adminPanel.settingSavedSuccess') || 'Configuração atualizada com sucesso!');
            announce(`Configuração ${key} atualizada`);
        } catch (error: any) {
            console.error('Error saving setting:', error);
            toast.error(error.message || t('adminPanel.errorSavingSetting') || 'Erro ao atualizar configuração');
        } finally {
            setSavingKeys(prev => {
                const newSet = new Set(prev);
                newSet.delete(key);
                return newSet;
            });
        }
    };

    // Handle input change
    const handleInputChange = (key: string, value: string) => {
        const setting = settings.find(s => s.setting_key === key);
        if (!setting) return;

        setEditedValues(prev => ({
            ...prev,
            [key]: {
                value,
                updated_at: setting.updated_at
            }
        }));
    };

    // Render appropriate input based on setting type
    const renderInput = (setting: Setting) => {
        const edited = editedValues[setting.setting_key];
        const currentValue = edited?.value ?? setting.setting_value;
        const hasChanges = edited !== undefined;
        const isSaving = savingKeys.has(setting.setting_key);

        const baseInputClasses = "w-full px-3 py-2 border border-gray-300 dark:border-dark-border rounded-md bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text text-sm focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors";
        const disabledClasses = isSaving ? "opacity-50 cursor-not-allowed" : "";

        const commonInputProps = {
            value: currentValue,
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                handleInputChange(setting.setting_key, e.target.value),
            disabled: isSaving,
            className: `${baseInputClasses} ${disabledClasses}`
        };

        switch (setting.setting_type) {
            case 'email':
                return <input type="email" {...commonInputProps} />;
            case 'phone':
                return <input type="tel" {...commonInputProps} />;
            case 'url':
                return <input type="url" {...commonInputProps} />;
            case 'number':
                return <input type="number" {...commonInputProps} />;
            case 'textarea':
                return (
                    <textarea
                        {...commonInputProps}
                        rows={4}
                        className={`${baseInputClasses} ${disabledClasses} resize-none`}
                    />
                );
            case 'text':
            default:
                return <input type="text" {...commonInputProps} />;
        }
    };

    // Group settings by category
    const groupedSettings = settings.reduce((acc, setting) => {
        if (!acc[setting.category]) {
            acc[setting.category] = [];
        }
        acc[setting.category].push(setting);
        return acc;
    }, {} as Record<string, Setting[]>);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-spin">
                    <RotateCcw className="h-8 w-8 text-isla-primary" />
                </div>
                <span className="ml-3 text-gray-600 dark:text-dark-text-secondary">
                    {t('adminPanel.loading') || 'Carregando...'}
                </span>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Info Banner */}
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div>
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                        {t('adminPanel.settingsInfo') || 'Dica: As alterações às configurações públicas serão visíveis imediatamente no website.'}
                    </p>
                </div>
            </div>

            {/* Settings Groups */}
            {Object.entries(groupedSettings).map(([category, categorySettings]) => {
                const IconComponent = categoryIcons[category] || Sliders;

                return (
                    <div
                        key={category}
                        className="bg-white dark:bg-dark-bg-secondary rounded-lg border border-gray-200 dark:border-dark-border overflow-hidden"
                    >
                        {/* Category Header */}
                        <div className="bg-gray-50 dark:bg-dark-bg-tertiary px-6 py-4 border-b border-gray-200 dark:border-dark-border flex items-center space-x-3">
                            <IconComponent className="h-5 w-5 text-isla-primary" />
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                                    {categoryLabels[category] || category}
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                                    {categorySettings.length} configurações
                                </p>
                            </div>
                        </div>

                        {/* Settings List */}
                        <div className="divide-y divide-gray-200 dark:divide-dark-border">
                            {categorySettings.map(setting => {
                                const edited = editedValues[setting.setting_key];
                                const hasChanges = edited !== undefined;
                                const isSaving = savingKeys.has(setting.setting_key);

                                return (
                                    <div key={setting.setting_key} className="px-6 py-5 hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary/50 transition-colors">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1 min-w-0">
                                                {/* Label */}
                                                <div className="flex items-center space-x-2 mb-2">
                                                    <label className="text-sm font-medium text-gray-900 dark:text-dark-text">
                                                        {setting.description}
                                                    </label>
                                                    {setting.is_public && (
                                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                                                            {t('adminPanel.public') || 'Público'}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Settings Key (help text) */}
                                                <p className="text-xs text-gray-500 dark:text-dark-text-secondary mb-3">
                                                    {setting.setting_key}
                                                </p>

                                                {/* Input */}
                                                <div className="mb-3">
                                                    {renderInput(setting)}
                                                </div>

                                                {/* Status and Meta */}
                                                <div className="flex items-center space-x-2">
                                                    {hasChanges && (
                                                        <div className="flex items-center space-x-1 text-sm text-isla-primary">
                                                            <AlertCircle size={14} />
                                                            <span>{t('adminPanel.unsavedChanges') || 'Alterações não guardadas'}</span>
                                                        </div>
                                                    )}
                                                    {!hasChanges && (
                                                        <p className="text-xs text-gray-500 dark:text-dark-text-secondary">
                                                            {setting.updated_at && `Atualizado: ${new Date(setting.updated_at).toLocaleDateString('pt-PT')}`}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Save Button */}
                                            <button
                                                onClick={() => handleSave(setting.setting_key)}
                                                disabled={!hasChanges || isSaving}
                                                className={`ml-4 flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors flex-shrink-0 ${
                                                    hasChanges && !isSaving
                                                        ? 'bg-isla-primary text-white hover:bg-isla-primary/90 cursor-pointer'
                                                        : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-400 dark:text-dark-text-secondary cursor-not-allowed'
                                                }`}
                                            >
                                                {isSaving ? (
                                                    <>
                                                        <RotateCcw size={14} className="animate-spin" />
                                                        <span>{t('adminPanel.saving') || 'Guardando...'}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Save size={14} />
                                                        <span>{t('adminPanel.save') || 'Guardar'}</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}

            {/* Empty State */}
            {settings.length === 0 && (
                <div className="text-center py-12">
                    <AlertCircle className="mx-auto h-12 w-12 text-gray-400 dark:text-dark-text-secondary mb-4" />
                    <p className="text-gray-600 dark:text-dark-text-secondary">
                        {t('adminPanel.noSettingsFound') || 'Nenhuma configuração encontrada'}
                    </p>
                </div>
            )}
        </div>
    );
};
