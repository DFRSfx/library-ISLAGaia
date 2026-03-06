import React, { useState } from 'react';
import { Shield, Eye, Lock, Users, Database, FileText, AlertCircle, CheckCircle, Mail, Phone, ChevronDown, Info } from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';
import { usePublicSettings } from '../hooks/usePublicSettings';

export const PoliticaPrivacidadePage: React.FC = () => {
  const { t, language } = useLanguage();
  const { settings: publicSettings } = usePublicSettings();
  const [expandedSection, setExpandedSection] = useState<number | null>(null);

  const toggleSection = (index: number) => {
    setExpandedSection(expandedSection === index ? null : index);
  };

  const localeMap: Record<string, string> = { pt: 'pt-PT', en: 'en-GB', es: 'es-ES', fr: 'fr-FR' };
  const dateStr = new Date().toLocaleDateString(localeMap[language] || 'pt-PT', { year: 'numeric', month: 'long', day: 'numeric' });

  const sections = [
    {
      id: 1,
      icon: Info,
      title: t('privacyPolicy.s1.title'),
      content: [
        t('privacyPolicy.s1.l1'),
        '',
        t('privacyPolicy.s1.l2')
      ],
      color: 'blue'
    },
    {
      id: 2,
      icon: Users,
      title: t('privacyPolicy.s2.title'),
      content: [
        t('privacyPolicy.s2.l1'),
        t('privacyPolicy.s2.l2'),
        t('privacyPolicy.s2.l3') + (publicSettings.contact_email ? ` ${publicSettings.contact_email}` : ''),
        t('privacyPolicy.s2.l4'),
        '',
        t('privacyPolicy.s2.l5')
      ],
      color: 'purple'
    },
    {
      id: 3,
      icon: Database,
      title: t('privacyPolicy.s3.title'),
      content: [
        t('privacyPolicy.s3.l1'),
        '',
        t('privacyPolicy.s3.l2'),
        t('privacyPolicy.s3.l3'),
        t('privacyPolicy.s3.l4'),
        t('privacyPolicy.s3.l5'),
        t('privacyPolicy.s3.l6'),
        '',
        t('privacyPolicy.s3.l7')
      ],
      color: 'green'
    },
    {
      id: 4,
      icon: FileText,
      title: t('privacyPolicy.s4.title'),
      content: [
        t('privacyPolicy.s4.l1'),
        '',
        t('privacyPolicy.s4.l2'),
        t('privacyPolicy.s4.l3'),
        t('privacyPolicy.s4.l4'),
        t('privacyPolicy.s4.l5'),
        t('privacyPolicy.s4.l6'),
        t('privacyPolicy.s4.l7'),
        t('privacyPolicy.s4.l8')
      ],
      color: 'indigo'
    },
    {
      id: 5,
      icon: Shield,
      title: t('privacyPolicy.s5.title'),
      content: [
        t('privacyPolicy.s5.l1'),
        '',
        t('privacyPolicy.s5.l2'),
        t('privacyPolicy.s5.l3'),
        t('privacyPolicy.s5.l4'),
        t('privacyPolicy.s5.l5')
      ],
      color: 'teal'
    },
    {
      id: 6,
      icon: Users,
      title: t('privacyPolicy.s6.title'),
      content: [
        t('privacyPolicy.s6.l1'),
        '',
        t('privacyPolicy.s6.l2'),
        '',
        t('privacyPolicy.s6.l3'),
        t('privacyPolicy.s6.l4'),
        t('privacyPolicy.s6.l5'),
        '',
        t('privacyPolicy.s6.l6')
      ],
      color: 'orange'
    },
    {
      id: 7,
      icon: Lock,
      title: t('privacyPolicy.s7.title'),
      content: [
        t('privacyPolicy.s7.l1'),
        '',
        t('privacyPolicy.s7.l2'),
        t('privacyPolicy.s7.l3'),
        t('privacyPolicy.s7.l4'),
        t('privacyPolicy.s7.l5'),
        t('privacyPolicy.s7.l6'),
        t('privacyPolicy.s7.l7'),
        '',
        t('privacyPolicy.s7.l8')
      ],
      color: 'red'
    },
    {
      id: 8,
      icon: AlertCircle,
      title: t('privacyPolicy.s8.title'),
      content: [
        t('privacyPolicy.s8.l1'),
        '',
        t('privacyPolicy.s8.l2'),
        t('privacyPolicy.s8.l3'),
        t('privacyPolicy.s8.l4'),
        t('privacyPolicy.s8.l5'),
        '',
        t('privacyPolicy.s8.l6')
      ],
      color: 'yellow'
    },
    {
      id: 9,
      icon: CheckCircle,
      title: t('privacyPolicy.s9.title'),
      content: [
        t('privacyPolicy.s9.l1'),
        '',
        t('privacyPolicy.s9.l2'),
        t('privacyPolicy.s9.l3'),
        t('privacyPolicy.s9.l4'),
        t('privacyPolicy.s9.l5'),
        t('privacyPolicy.s9.l6'),
        t('privacyPolicy.s9.l7'),
        t('privacyPolicy.s9.l8'),
        '',
        t('privacyPolicy.s9.l9') + (publicSettings.contact_email ? ` ${publicSettings.contact_email}` : ''),
        t('privacyPolicy.s9.l10')
      ],
      color: 'green'
    },
    {
      id: 10,
      icon: Eye,
      title: t('privacyPolicy.s10.title'),
      content: [
        t('privacyPolicy.s10.l1'),
        '',
        t('privacyPolicy.s10.l2'),
        t('privacyPolicy.s10.l3'),
        t('privacyPolicy.s10.l4'),
        t('privacyPolicy.s10.l5'),
        '',
        t('privacyPolicy.s10.l6'),
        t('privacyPolicy.s10.l7'),
        t('privacyPolicy.s10.l8'),
        t('privacyPolicy.s10.l9'),
        '',
        t('privacyPolicy.s10.l10')
      ],
      color: 'purple'
    },
    {
      id: 11,
      icon: FileText,
      title: t('privacyPolicy.s11.title'),
      content: [
        t('privacyPolicy.s11.l1'),
        '',
        t('privacyPolicy.s11.l2'),
        t('privacyPolicy.s11.l3'),
        t('privacyPolicy.s11.l4'),
        t('privacyPolicy.s11.l5'),
        '',
        t('privacyPolicy.s11.l6')
      ],
      color: 'blue'
    },
    {
      id: 12,
      icon: Shield,
      title: t('privacyPolicy.s12.title'),
      content: [
        t('privacyPolicy.s12.l1'),
        '',
        t('privacyPolicy.s12.l2'),
        t('privacyPolicy.s12.l3'),
        t('privacyPolicy.s12.l4'),
        t('privacyPolicy.s12.l5'),
        '',
        t('privacyPolicy.s12.l6')
      ],
      color: 'indigo'
    },
    {
      id: 13,
      icon: FileText,
      title: t('privacyPolicy.s13.title'),
      content: [
        t('privacyPolicy.s13.l1'),
        '',
        t('privacyPolicy.s13.l2'),
        t('privacyPolicy.s13.l3'),
        t('privacyPolicy.s13.l4'),
        t('privacyPolicy.s13.l5'),
        t('privacyPolicy.s13.l6'),
        t('privacyPolicy.s13.l7'),
        '',
        t('privacyPolicy.s13.l8')
      ],
      color: 'red'
    }
  ];

  const getColorClasses = (color: string) => {
    const colors: { [key: string]: { bg: string; icon: string; border: string; text: string } } = {
      blue: { bg: 'bg-blue-50 dark:bg-blue-900/10', icon: 'text-blue-600 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800', text: 'text-blue-900 dark:text-blue-100' },
      green: { bg: 'bg-green-50 dark:bg-green-900/10', icon: 'text-green-600 dark:text-green-400', border: 'border-green-200 dark:border-green-800', text: 'text-green-900 dark:text-green-100' },
      purple: { bg: 'bg-purple-50 dark:bg-purple-900/10', icon: 'text-purple-600 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800', text: 'text-purple-900 dark:text-purple-100' },
      red: { bg: 'bg-red-50 dark:bg-red-900/10', icon: 'text-red-600 dark:text-red-400', border: 'border-red-200 dark:border-red-800', text: 'text-red-900 dark:text-red-100' },
      indigo: { bg: 'bg-indigo-50 dark:bg-indigo-900/10', icon: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800', text: 'text-indigo-900 dark:text-indigo-100' },
      yellow: { bg: 'bg-yellow-50 dark:bg-yellow-900/10', icon: 'text-yellow-600 dark:text-yellow-400', border: 'border-yellow-200 dark:border-yellow-800', text: 'text-yellow-900 dark:text-yellow-100' },
      orange: { bg: 'bg-orange-50 dark:bg-orange-900/10', icon: 'text-orange-600 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-800', text: 'text-orange-900 dark:text-orange-100' },
      teal: { bg: 'bg-teal-50 dark:bg-teal-900/10', icon: 'text-teal-600 dark:text-teal-400', border: 'border-teal-200 dark:border-teal-800', text: 'text-teal-900 dark:text-teal-100' }
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-dark-bg dark:via-dark-bg-secondary dark:to-dark-bg py-12">
      <div className="container mx-auto px-4">
        <AppBreadcrumb
          items={[
            { label: t('common.home'), path: '/' },
            { label: t('footer.privacy') }
          ]}
        />

        <div className="max-w-6xl mx-auto">{/* Hero Section */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-2xl shadow-xl mb-6">
              <Shield size={40} className="text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-dark-text mb-4">
              {t('privacyPolicy.pageTitle')}
            </h1>
            <p className="text-xl text-gray-600 dark:text-dark-text-secondary max-w-3xl mx-auto mb-4">
              {t('privacyPolicy.pageSubtitle')}
          </p>
          <div className="inline-flex items-center px-4 py-2 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-full text-sm font-medium text-isla-primary dark:text-isla-primary-light">
            <CheckCircle size={16} className="mr-2" />
            {t('privacyPolicy.lastUpdated')} {dateStr}
          </div>
        </div>

        {/* RGPD Badge */}
        <div className="bg-gradient-to-r from-isla-primary/10 to-blue-50 dark:from-isla-primary/20 dark:to-blue-900/20 rounded-2xl shadow-lg border-2 border-isla-primary/30 dark:border-isla-primary/50 p-6 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-isla-primary rounded-xl flex items-center justify-center flex-shrink-0">
              <Shield size={24} className="text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 dark:text-dark-text mb-2">
                {t('privacyPolicy.rgpdTitle')}
              </h3>
              <p className="text-gray-700 dark:text-dark-text-secondary leading-relaxed">
                {t('privacyPolicy.rgpdText')}
              </p>
            </div>
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-4 mb-12">
          {sections.map((section, index) => {
            const isExpanded = expandedSection === index;
            const Icon = section.icon;
            const colorClasses = getColorClasses(section.color);

            return (
              <div
                key={section.id}
                className={`bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-sm border-2 ${colorClasses.border} overflow-hidden transition-all duration-300 ${
                  isExpanded ? 'shadow-lg' : 'hover:shadow-md'
                }`}
              >
                <button
                  onClick={() => toggleSection(index)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none focus:ring-2 focus:ring-isla-primary focus:ring-inset transition-colors hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary"
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className={`w-12 h-12 ${colorClasses.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <Icon size={24} className={colorClasses.icon} />
                    </div>
                    <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-dark-text">
                      {section.title}
                    </h2>
                  </div>
                  <ChevronDown
                    size={24}
                    className={`text-gray-400 dark:text-dark-text-muted transition-transform duration-300 flex-shrink-0 ml-4 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <div
                  className={`transition-all duration-300 ease-in-out ${
                    isExpanded ? 'max-h-[3000px] opacity-100' : 'max-h-0 opacity-0'
                  } overflow-hidden`}
                >
                  <div className={`px-6 pb-6 pt-2 ${colorClasses.bg} border-t ${colorClasses.border}`}>
                    <div className="prose dark:prose-invert max-w-none">
                      {section.content.map((line, i) => (
                        <p key={i} className={`${line === '' ? 'mb-2' : 'mb-1'} text-gray-700 dark:text-dark-text-secondary leading-relaxed ${
                          line.startsWith('•') ? 'ml-4' : ''
                        }`}>
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Contact Section */}
        <div className="bg-gradient-to-br from-isla-primary to-isla-primary-dark dark:from-isla-primary-dark dark:to-gray-900 rounded-2xl shadow-xl p-8 text-white border border-isla-primary/20 dark:border-gray-700">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">{t('privacyPolicy.contactTitle')}</h2>
            <p className="text-lg text-white/90 dark:text-gray-200">
              {t('privacyPolicy.contactSubtitle')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <a
              href="tel:+351223772980"
              className="flex items-center space-x-4 bg-white/20 dark:bg-white/10 rounded-xl p-5 hover:bg-white/30 dark:hover:bg-white/15 transition-all hover:scale-105 border border-white/20 dark:border-white/10"
            >
              <div className="w-12 h-12 bg-white/20 dark:bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Phone size={24} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-sm text-white/80 dark:text-gray-300 mb-1">{t('privacyPolicy.phoneLabel')}</div>
                <div className="font-semibold text-white">+351 22 377 2980</div>
              </div>
            </a>

            <a
              href={`mailto:${publicSettings.contact_email || 'biblioteca@islagaia.pt'}`}
              className="flex items-center space-x-4 bg-white/20 dark:bg-white/10 rounded-xl p-5 hover:bg-white/30 dark:hover:bg-white/15 transition-all hover:scale-105 border border-white/20 dark:border-white/10"
            >
              <div className="w-12 h-12 bg-white/20 dark:bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Mail size={24} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-sm text-white/80 dark:text-gray-300 mb-1">{t('privacyPolicy.emailLabel')}</div>
                <div className="font-semibold text-white break-all">{publicSettings.contact_email || 'biblioteca@islagaia.pt'}</div>
              </div>
            </a>
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-12 text-center">
          <p className="text-sm text-gray-500 dark:text-dark-text-muted">
            {t('privacyPolicy.copyright', { year: new Date().getFullYear() })}
          </p>
        </div>
        </div>
      </div>
    </div>
  );
};

export default PoliticaPrivacidadePage;
