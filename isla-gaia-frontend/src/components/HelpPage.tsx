import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { AppBreadcrumb } from './AppBreadcrumb';

interface TutorialStep {
  icon: JSX.Element;
  titleKey: string;
  descriptionKey: string;
}

interface FAQItem {
  questionKey: string;
  answerKey: string;
}

export const HelpPage: React.FC = () => {
  const { t, language } = useLanguage();
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  const tutorialSteps: TutorialStep[] = [
    {
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      ),
      titleKey: 'help.step1',
      descriptionKey: 'help.step1Description',
    },
    {
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
      ),
      titleKey: 'help.step2',
      descriptionKey: 'help.step2Description',
    },
    {
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      titleKey: 'help.step3',
      descriptionKey: 'help.step3Description',
    },
    {
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
        </svg>
      ),
      titleKey: 'help.step4',
      descriptionKey: 'help.step4Description',
    },
    {
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      titleKey: 'help.step5',
      descriptionKey: 'help.step5Description',
    },
  ];

  const features = [
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      ),
      titleKey: 'help.feature1',
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      ),
      titleKey: 'help.feature2',
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      ),
      titleKey: 'help.feature3',
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      ),
      titleKey: 'help.feature4',
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
      ),
      titleKey: 'help.feature5',
    },
  ];

  const faqs: FAQItem[] = [
    { questionKey: 'help.faq1Question', answerKey: 'help.faq1Answer' },
    { questionKey: 'help.faq2Question', answerKey: 'help.faq2Answer' },
    { questionKey: 'help.faq3Question', answerKey: 'help.faq3Answer' },
    { questionKey: 'help.faq4Question', answerKey: 'help.faq4Answer' },
    { questionKey: 'help.faq5Question', answerKey: 'help.faq5Answer' },
  ];

  const toggleFAQ = (index: number) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg py-8">
      <div className="max-w-6xl mx-auto px-4">
        <AppBreadcrumb currentView="help" />

        {/* Hero Section */}
        <div className="bg-gradient-to-r from-isla-primary to-isla-primary-dark rounded-xl shadow-lg p-8 md:p-12 mb-8 text-white">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold mb-3">{t('help.title')}</h1>
              <p className="text-xl opacity-90">{t('help.subtitle')}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Tutorial Steps */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-6 flex items-center">
            <svg className="w-7 h-7 mr-3 text-isla-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            {t('help.tutorialTitle')}
          </h2>

          <div className="space-y-6">
            {tutorialSteps.map((step, index) => (
              <div
                key={index}
                className="flex items-start gap-4 p-5 rounded-lg bg-gray-50 dark:bg-dark-bg-tertiary border border-gray-100 dark:border-dark-border hover:border-isla-primary dark:hover:border-isla-primary transition-all group"
              >
                <div className="flex-shrink-0 w-12 h-12 bg-isla-primary/10 group-hover:bg-isla-primary group-hover:text-white text-isla-primary rounded-lg flex items-center justify-center transition-all">
                  {step.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-isla-primary text-white text-sm font-bold rounded-full">
                      {index + 1}
                    </span>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                      {t(step.titleKey)}
                    </h3>
                  </div>
                  <p className="text-gray-600 dark:text-dark-text-secondary">
                    {t(step.descriptionKey) || t(step.titleKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Features Grid */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-6 flex items-center">
            <svg className="w-7 h-7 mr-3 text-isla-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            {t('help.featuresTitle')}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-4 rounded-lg bg-gradient-to-br from-isla-primary/5 to-isla-primary/10 dark:from-isla-primary/10 dark:to-isla-primary/20 border border-isla-primary/20 hover:border-isla-primary/40 transition-all"
              >
                <div className="flex-shrink-0 text-isla-primary">
                  {feature.icon}
                </div>
                <span className="text-gray-900 dark:text-dark-text font-medium">
                  {t(feature.titleKey)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-sm border border-gray-200 dark:border-dark-border p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-6 flex items-center">
            <svg className="w-7 h-7 mr-3 text-isla-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {t('help.faqTitle')}
          </h2>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="border border-gray-200 dark:border-dark-border rounded-lg overflow-hidden"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full flex items-center justify-between p-5 text-left bg-gray-50 dark:bg-dark-bg-tertiary hover:bg-gray-100 dark:hover:bg-dark-bg transition-colors"
                  aria-expanded={openFAQ === index}
                >
                  <span className="font-semibold text-gray-900 dark:text-dark-text pr-4">
                    {t(faq.questionKey) || faq.questionKey}
                  </span>
                  <svg
                    className={`w-5 h-5 text-isla-primary flex-shrink-0 transition-transform ${
                      openFAQ === index ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {openFAQ === index && (
                  <div className="p-5 bg-white dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-dark-border">
                    <p className="text-gray-600 dark:text-dark-text-secondary leading-relaxed">
                      {t(faq.answerKey) || faq.answerKey}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Contact Section */}
        <div id="contact-section" className="bg-gradient-to-br from-isla-primary/10 to-isla-accent/10 dark:from-isla-primary/20 dark:to-isla-accent/20 rounded-lg border-2 border-isla-primary/30 p-8">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-dark-text mb-3 flex items-center">
            <svg className="w-7 h-7 mr-3 text-isla-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            {t('help.needHelpTitle')}
          </h3>
          <p className="text-gray-700 dark:text-dark-text-secondary mb-6 text-lg">
            {t('help.needHelpDescription')}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Email Contact Card */}
            <div className="bg-white dark:bg-dark-bg-secondary p-6 rounded-lg border border-gray-200 dark:border-dark-border shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-isla-primary/10 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-isla-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <span className="text-sm text-gray-500 dark:text-dark-text-muted">{t('help.email')}</span>
                  <p className="text-isla-primary font-semibold">{t('help.emailContact')}</p>
                </div>
              </div>
              <a
                href={`mailto:${t('help.emailContact')}`}
                className="inline-flex items-center justify-center w-full px-4 py-3 border-2 border-isla-primary text-isla-primary hover:bg-isla-primary hover:text-white rounded-lg transition-colors font-medium"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                {t('help.sendEmail')}
              </a>
            </div>

            {/* Phone Contact Card */}
            <div className="bg-white dark:bg-dark-bg-secondary p-6 rounded-lg border border-gray-200 dark:border-dark-border shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-isla-primary/10 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-isla-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
                <div>
                  <span className="text-sm text-gray-500 dark:text-dark-text-muted">{t('help.telephone')}</span>
                  <p className="text-isla-primary font-semibold">+351 227 155 853</p>
                </div>
              </div>
              <a
                href="tel:+351227155853"
                className="inline-flex items-center justify-center w-full px-4 py-3 border-2 border-isla-primary text-isla-primary hover:bg-isla-primary hover:text-white rounded-lg transition-colors font-medium"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                {t('help.callNow')}
              </a>
              <p className="text-xs text-gray-500 dark:text-dark-text-muted italic mt-3 text-center">
                {t('help.phoneDisclaimer')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpPage;
