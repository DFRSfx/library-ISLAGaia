import React, { useState, useRef } from 'react';
import { X, Lock, User, Camera, Info, Upload, Trash2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';
import toast from 'react-hot-toast';

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  announce: (message: string) => void;
  user: any;
  onUpdateUser: (user: any) => void;
  onOpenChangePassword: () => void;
}

/**
 * Modal for managing user account settings.
 * Provides two tabs: Profile Photo and Password Change.
 *
 * Features:
 * - Upload/remove profile photo with validation (type and 5MB size limit)
 * - Navigate to password reset flow via forgot password modal
 * - Responsive design with dark mode support
 * - Accessibility features (ARIA labels, keyboard navigation, screen reader announcements)
 * - Real-time sync with user profile data
 *
 * @param props - Component props
 * @param props.isOpen - Controls modal visibility
 * @param props.onClose - Callback when modal is closed
 * @param props.announce - Function to announce messages to screen readers
 * @param props.user - Current user object containing profile data
 * @param props.onUpdateUser - Callback to update user data in parent component
 * @param props.onOpenChangePassword - Callback to open change password modal
 *
 * @returns Modal component with tabbed interface for account settings
 */
export const AccountSettingsModal: React.FC<AccountSettingsModalProps> = ({
  isOpen,
  onClose,
  announce,
  user,
  onUpdateUser,
  onOpenChangePassword
}) => {
  const { t } = useLanguage();
  useLockBodyScroll(isOpen);
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  /**
   * Validates that onUpdateUser prop is a function.
   * Logs warning to console if validation fails.
   * Helps catch integration errors during development.
   */
  React.useEffect(() => {
    if (typeof onUpdateUser !== 'function') {
      console.warn('AccountSettingsModal: onUpdateUser is not a function');
    }
  }, [onUpdateUser]);

  // Profile state
  const [profileImage, setProfileImage] = useState<string | null>(user?.profile_img || null);
  const [isUploading, setIsUploading] = useState(false);

  /**
   * Synchronizes local profileImage state with user prop changes.
   * Ensures UI updates when parent component updates user data.
   * Runs whenever user.profile_img changes.
   */
  React.useEffect(() => {
    if (user?.profile_img !== undefined) {
      setProfileImage(user.profile_img);
    }
  }, [user?.profile_img]);

  /**
   * Closes the account settings modal and resets to profile tab.
   * Ensures modal always opens on profile tab for consistent UX.
   */
  const handleClose = () => {
    setActiveTab('profile');
    onClose();
  };

  /**
   * Navigates user to password change flow.
   * Closes current modal and triggers change password modal.
   * Used when user wants to change their password via email link.
   */
  const handleGoToPasswordChange = () => {
    handleClose();
    // Open the change password modal
    onOpenChangePassword();
  };

  /**
   * Handles profile photo upload with validation.
   * Converts image file to base64 and sends to backend for WebP conversion and optimization.
   * Backend saves image to /uploads/profiles/{userid}/profile.webp
   * Updates local state and parent user object on success.
   *
   * @param event - React change event from file input
   *
   * Side effects:
   * - Validates file type (must be image)
   * - Converts image to base64 string using FileReader
   * - Makes POST request to /users/profile-image with JSON body
   * - Updates profileImage state with image URL from server
   * - Calls onUpdateUser with updated user object
   * - Shows toast notifications for success/error
   * - Announces result to screen readers
   */
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      toast.error(t('validation.invalidImageType'));
      return;
    }

    // Validar tamanho (máximo 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error(t('validation.imageTooLarge'));
      return;
    }

    setIsUploading(true);

    try {
      // Converter para base64 usando FileReader (same approach as AddBookModal)
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Image = e.target?.result as string;

        try {
          // Upload para o servidor (backend faz a otimização com sharp)
          const response = await fetch(`${API_BASE_URL}/users/profile-image`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ image: base64Image })
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Erro ao fazer upload');
          }

          const data = await response.json();
          // Add timestamp to force browser cache invalidation
          const imageUrlWithCache = `${data.profile_img}?t=${Date.now()}`;
          setProfileImage(imageUrlWithCache);
          if (typeof onUpdateUser === 'function') {
            onUpdateUser({ ...user, profile_img: imageUrlWithCache });
          }
          toast.success(t('accountSettings.photoUploadSuccess'));
          announce(t('accountSettings.photoUploadSuccess'));
        } catch (error) {
          console.error('Erro ao fazer upload:', error);
          toast.error(t('accountSettings.photoUploadError'));
        } finally {
          setIsUploading(false);
        }
      };

      reader.onerror = () => {
        toast.error(t('accountSettings.photoUploadError'));
        setIsUploading(false);
      };

      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Erro ao processar imagem:', error);
      toast.error(t('accountSettings.photoUploadError'));
      setIsUploading(false);
    }
  };

  /**
   * Removes the user's profile photo from their account.
   * Makes DELETE request to backend and updates UI on success.
   * Does nothing if no profile image exists.
   *
   * Side effects:
   * - Makes DELETE request to /users/profile-image
   * - Sets profileImage state to null
   * - Calls onUpdateUser with user object containing null profile_img
   * - Shows toast notifications for success/error
   * - Announces result to screen readers
   * - Sets uploading state during API call
   */
  const handleRemoveImage = async () => {
    if (!profileImage) return;

    setIsUploading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/users/profile-image`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Erro ao remover imagem');
      }

      setProfileImage(null);
      if (typeof onUpdateUser === 'function') {
        onUpdateUser({ ...user, profile_img: null });
      }
      toast.success(t('accountSettings.photoRemoveSuccess'));
      announce(t('accountSettings.photoRemoveSuccess'));
    } catch (error) {
      console.error('Erro ao remover imagem:', error);
      toast.error(t('accountSettings.photoRemoveError'));
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="relative bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl w-full max-w-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-settings-title"
        >
          {/* Header */}
          <div className="border-b border-gray-200 dark:border-dark-border px-6 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-isla-primary rounded-lg flex items-center justify-center">
                <User size={20} className="text-white" />
              </div>
              <h2 id="account-settings-title" className="text-xl font-semibold text-gray-900 dark:text-dark-text">
                {t('userProfile.accountSettings')}
              </h2>
            </div>
            <button
              onClick={handleClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors focus:outline-none focus:ring-2 focus:ring-isla-primary"
              aria-label={t('common.close')}
            >
              <X size={24} />
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 dark:border-dark-border px-6">
            <nav className="flex space-x-4" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('profile')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'profile'
                    ? 'border-isla-primary text-isla-primary'
                    : 'border-transparent text-gray-500 dark:text-dark-text-secondary hover:text-gray-700 dark:hover:text-dark-text hover:border-gray-300 dark:hover:border-dark-border'
                }`}
                aria-current={activeTab === 'profile' ? 'page' : undefined}
              >
                <div className="flex items-center space-x-2">
                  <Camera size={16} />
                  <span>{t('accountSettings.profilePhoto')}</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab('password')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'password'
                    ? 'border-isla-primary text-isla-primary'
                    : 'border-transparent text-gray-500 dark:text-dark-text-secondary hover:text-gray-700 dark:hover:text-dark-text hover:border-gray-300 dark:hover:border-dark-border'
                }`}
                aria-current={activeTab === 'password' ? 'page' : undefined}
              >
                <div className="flex items-center space-x-2">
                  <Lock size={16} />
                  <span>{t('accountSettings.changePassword')}</span>
                </div>
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className="px-6 py-6">
            {/* Profile Photo Tab */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="flex flex-col items-center">
                  {/* Current Photo */}
                  <div className="relative mb-4">
                    <div className="w-32 h-32 rounded-full bg-isla-primary flex items-center justify-center overflow-hidden">
                      {profileImage ? (
                        <img
                          src={profileImage}
                          alt={t('accountSettings.profilePhoto')}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={48} className="text-white" />
                      )}
                    </div>
                    {profileImage && (
                      <button
                        onClick={handleRemoveImage}
                        disabled={isUploading}
                        className="absolute bottom-0 right-0 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500"
                        aria-label={t('accountSettings.removePhoto')}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  {/* Upload Button */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="profile-photo-upload"
                    name="profile-photo"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    aria-label={t('accountSettings.uploadPhoto')}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="px-6 py-2 bg-isla-primary text-white rounded-md hover:bg-isla-primary-dark transition-colors font-medium flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-isla-primary"
                  >
                    <Upload size={18} />
                    <span>{isUploading ? t('common.uploading') : t('accountSettings.uploadPhoto')}</span>
                  </button>

                  {/* Info Message */}
                  <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-md p-4 w-full max-w-md mt-4">
                    <div className="flex items-start space-x-3">
                      <Info size={20} className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-blue-800 dark:text-blue-200">
                          {t('accountSettings.photoRequirements')}
                        </p>
                        <ul className="text-xs text-blue-600 dark:text-blue-300 mt-2 list-disc list-inside">
                          <li>{t('accountSettings.photoFormat')}</li>
                          <li>{t('accountSettings.photoSize')}</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Password Tab */}
            {activeTab === 'password' && (
              <div className="space-y-6">
                <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-md p-4">
                  <div className="flex items-start space-x-3">
                    <Info size={20} className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
                        {t('accountSettings.passwordChangeTitle')}
                      </h3>
                      <p className="text-sm text-blue-800 dark:text-blue-200 mb-4">
                        {t('accountSettings.passwordChangeInfo')}
                      </p>
                      <button
                        onClick={handleGoToPasswordChange}
                        className="px-4 py-2 bg-isla-primary text-white rounded-md hover:bg-isla-primary-dark transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-isla-primary"
                      >
                        {t('changePassword.title') || 'Alterar Palavra-passe'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Steps Info */}
                <div className="bg-gray-50 dark:bg-dark-bg-tertiary rounded-md p-4">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-dark-text mb-3">
                    {t('accountSettings.passwordSteps')}
                  </h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 dark:text-dark-text-secondary">
                    <li>{t('accountSettings.step1')}</li>
                    <li>{t('accountSettings.step2')}</li>
                    <li>{t('accountSettings.step3')}</li>
                    <li>{t('accountSettings.step4')}</li>
                  </ol>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
