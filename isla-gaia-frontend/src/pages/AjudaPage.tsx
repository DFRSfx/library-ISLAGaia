import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { usePublicSettings } from '../hooks/usePublicSettings';

interface TutorialStep {
  icon: JSX.Element;
  titleKey: string;
  descriptionKey: string;
}

interface FAQItem {
  questionKey: string;
  answerKey: string;
}

export const AjudaPage: React.FC = () => {
  const { t } = useLanguage();
  const { settings: publicSettings } = usePublicSettings();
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
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg py-4 sm:py-8">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <AppBreadcrumb currentView="help" />

        {/* Hero Section - More institutional */}
        <div className="bg-gradient-to-br from-isla-primary via-isla-primary-dark to-[#1a4d7a] dark:from-isla-secondary dark:via-[#3d1520] dark:to-isla-secondary rounded-xl sm:rounded-2xl shadow-2xl dark:shadow-isla-primary/20 overflow-hidden mb-6 sm:mb-8 ring-1 ring-white/10 dark:ring-isla-accent/20">
          <div className="relative px-6 sm:px-8 md:px-12 py-8 sm:py-10 md:py-14">
            {/* Decorative Background Pattern */}
            <div className="absolute inset-0 opacity-10 dark:opacity-5">
              <div className="absolute top-0 left-0 w-64 h-64 bg-white dark:bg-isla-accent rounded-full -translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 right-0 w-96 h-96 bg-white dark:bg-isla-accent rounded-full translate-x-1/3 translate-y-1/3"></div>
            </div>

            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8">
              <div className="flex-1 text-center md:text-left">
                <div className="inline-block px-4 py-1.5 bg-white/20 dark:bg-isla-accent/20 backdrop-blur-sm rounded-full text-xs sm:text-sm font-medium text-white mb-4 shadow-lg">
                  Centro de Ajuda Institucional
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4 text-white leading-tight drop-shadow-lg">
                  {t('help.title')}
                </h1>
                <p className="text-base sm:text-lg md:text-xl text-white/90 dark:text-white/95 leading-relaxed max-w-2xl drop-shadow-md">
                  {t('help.subtitle')}
                </p>
              </div>
              <div className="flex-shrink-0">
                <div className="bg-white/15 dark:bg-isla-accent/15 backdrop-blur-md rounded-2xl p-6 sm:p-8 border-2 border-white/20 dark:border-isla-accent/30 shadow-xl ring-1 ring-white/10 dark:ring-isla-accent/20">
                  <svg className="w-16 h-16 sm:w-20 sm:h-20 text-white drop-shadow-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tutorial Steps - More institutional design */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-lg dark:shadow-isla-primary/10 border border-gray-200 dark:border-dark-border overflow-hidden mb-6 sm:mb-8">
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-dark-bg dark:to-dark-bg-tertiary border-b-2 border-gray-200 dark:border-isla-primary/20 px-6 sm:px-8 py-5 sm:py-6">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-dark-text flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-lg flex items-center justify-center shadow-sm dark:shadow-md dark:shadow-isla-primary/30">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-isla-primary dark:text-isla-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <span>{t('help.tutorialTitle')}</span>
            </h2>
          </div>

          <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-5">
            {tutorialSteps.map((step, index) => (
              <div
                key={index}
                className="flex flex-col sm:flex-row items-start gap-4 p-4 sm:p-6 rounded-xl bg-gradient-to-br from-gray-50 to-white dark:from-dark-bg-tertiary dark:to-dark-bg border-2 border-gray-100 dark:border-dark-border hover:border-isla-primary dark:hover:border-isla-primary hover:shadow-md dark:hover:shadow-isla-primary/20 transition-all duration-300 group"
              >
                <div className="flex items-start gap-4 w-full sm:w-auto">
                  <div className="flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-isla-primary/10 to-isla-primary/5 dark:from-isla-primary/20 dark:to-isla-primary/30 group-hover:from-isla-primary group-hover:to-isla-primary-dark group-hover:text-white text-isla-primary dark:text-isla-accent rounded-xl flex items-center justify-center transition-all duration-300 shadow-sm dark:shadow-lg dark:shadow-isla-primary/30">
                    {step.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                      <div className="flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 bg-gradient-to-br from-isla-primary to-isla-primary-dark dark:from-isla-primary dark:to-isla-accent rounded-full shadow-md dark:shadow-lg dark:shadow-isla-primary/50 ring-2 ring-white/50 dark:ring-isla-primary/30 grid place-items-center">
                        <span className="text-white text-xs sm:text-sm font-bold leading-none -translate-y-px">
                          {index + 1}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 dark:text-dark-text leading-tight">
                        {t(step.titleKey)}
                      </h3>
                    </div>
                    <p className="text-sm sm:text-base text-gray-600 dark:text-dark-text-secondary leading-relaxed">
                      {t(step.descriptionKey) || t(step.titleKey)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Features Grid - More institutional */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-lg dark:shadow-isla-primary/10 border border-gray-200 dark:border-dark-border overflow-hidden mb-6 sm:mb-8">
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-dark-bg dark:to-dark-bg-tertiary border-b-2 border-gray-200 dark:border-isla-primary/20 px-6 sm:px-8 py-5 sm:py-6">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-dark-text flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-lg flex items-center justify-center shadow-sm dark:shadow-md dark:shadow-isla-primary/30">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-isla-primary dark:text-isla-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <span>{t('help.featuresTitle')}</span>
            </h2>
          </div>

          <div className="p-4 sm:p-6 md:p-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 rounded-xl bg-gradient-to-br from-isla-primary/5 via-isla-primary/10 to-isla-accent/5 dark:from-isla-primary/15 dark:via-isla-primary/20 dark:to-isla-accent/15 border-2 border-isla-primary/20 dark:border-isla-primary/30 hover:border-isla-primary dark:hover:border-isla-accent hover:shadow-lg dark:hover:shadow-xl dark:hover:shadow-isla-accent/40 hover:scale-105 dark:hover:bg-gradient-to-br dark:hover:from-isla-primary/25 dark:hover:via-isla-accent/30 dark:hover:to-isla-primary/25 transition-all duration-300 group cursor-pointer"
                >
                  <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-white dark:bg-dark-bg-tertiary rounded-lg flex items-center justify-center text-isla-primary dark:text-isla-accent group-hover:bg-isla-primary dark:group-hover:bg-isla-accent group-hover:text-white transition-all duration-300 shadow-sm dark:shadow-md dark:shadow-isla-primary/20 dark:group-hover:shadow-lg dark:group-hover:shadow-isla-accent/50 ring-1 ring-isla-primary/10 dark:ring-isla-primary/30 dark:group-hover:ring-isla-accent/40 group-hover:scale-110">
                    {feature.icon}
                  </div>
                  <span className="text-sm sm:text-base text-gray-900 dark:text-dark-text group-hover:text-isla-primary dark:group-hover:text-isla-accent font-semibold leading-tight transition-colors duration-300">
                    {t(feature.titleKey)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* FAQ Section - More institutional */}
        <div id="faq" className="bg-white dark:bg-dark-bg-secondary rounded-xl shadow-lg dark:shadow-isla-primary/10 border border-gray-200 dark:border-dark-border overflow-hidden mb-6 sm:mb-8 scroll-mt-20">
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-dark-bg dark:to-dark-bg-tertiary border-b-2 border-gray-200 dark:border-isla-primary/20 px-6 sm:px-8 py-5 sm:py-6">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-dark-text flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-lg flex items-center justify-center shadow-sm dark:shadow-md dark:shadow-isla-primary/30">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-isla-primary dark:text-isla-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span>{t('help.faqTitle')}</span>
            </h2>
          </div>

          <div className="p-4 sm:p-6 md:p-8 space-y-3 sm:space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="border-2 border-gray-200 dark:border-dark-border rounded-xl overflow-hidden hover:border-isla-primary/30 dark:hover:border-isla-primary/50 transition-all duration-300 shadow-sm dark:shadow-md dark:shadow-isla-primary/10"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full flex items-center justify-between p-4 sm:p-5 md:p-6 text-left bg-gradient-to-r from-gray-50 to-white dark:from-dark-bg-tertiary dark:to-dark-bg hover:from-gray-100 hover:to-gray-50 dark:hover:from-dark-bg/80 dark:hover:to-dark-bg-tertiary/80 transition-all duration-300 group"
                  aria-expanded={openFAQ === index}
                >
                  <span className="font-bold text-sm sm:text-base md:text-lg text-gray-900 dark:text-dark-text pr-4 leading-tight group-hover:text-isla-primary dark:group-hover:text-isla-accent transition-colors">
                    {t(faq.questionKey) || faq.questionKey}
                  </span>
                  <div className={`flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm dark:shadow-md ${
                    openFAQ === index
                      ? 'bg-isla-primary dark:bg-isla-accent rotate-180 shadow-md dark:shadow-lg dark:shadow-isla-primary/40'
                      : 'bg-isla-primary/10 dark:bg-isla-primary/20 group-hover:bg-isla-primary/20 dark:group-hover:bg-isla-primary/30 dark:shadow-isla-primary/20'
                  }`}>
                    <svg
                      className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors ${
                        openFAQ === index ? 'text-white' : 'text-isla-primary dark:text-isla-accent'
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>
                {openFAQ === index && (
                  <div className="px-4 sm:px-5 md:px-6 py-4 sm:py-5 bg-white dark:bg-dark-bg-secondary border-t-2 border-gray-200 dark:border-dark-border">
                    <p className="text-sm sm:text-base text-gray-700 dark:text-dark-text-secondary leading-relaxed">
                      {t(faq.answerKey) || faq.answerKey}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Contact Section - More institutional and detailed */}
        <div id="contacto" className="bg-gradient-to-br from-isla-primary/10 via-isla-accent/5 to-isla-primary/10 dark:from-isla-primary/20 dark:via-isla-accent/10 dark:to-isla-primary/20 rounded-xl sm:rounded-2xl border-2 border-isla-primary/30 dark:border-isla-primary/40 overflow-hidden shadow-xl dark:shadow-isla-primary/20 scroll-mt-20">
          <div className="bg-gradient-to-r from-isla-primary/5 to-isla-accent/5 dark:from-isla-primary/15 dark:to-isla-accent/15 border-b-2 border-isla-primary/20 dark:border-isla-primary/30 px-6 sm:px-8 py-5 sm:py-6">
            <h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-dark-text flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-isla-primary/20 dark:bg-isla-primary/30 rounded-lg flex items-center justify-center shadow-sm dark:shadow-md dark:shadow-isla-primary/30">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-isla-primary dark:text-isla-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <span>{t('help.needHelpTitle')}</span>
            </h3>
            <p className="text-sm sm:text-base md:text-lg text-gray-700 dark:text-dark-text-secondary mt-3 leading-relaxed">
              {t('help.needHelpDescription')}
            </p>
          </div>

          <div className="p-4 sm:p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {/* Email Contact Card */}
              <div className="group bg-white dark:bg-dark-bg-secondary p-5 sm:p-6 md:p-7 rounded-xl border-2 border-gray-200 dark:border-dark-border shadow-md dark:shadow-lg dark:shadow-isla-primary/10 hover:shadow-xl dark:hover:shadow-2xl dark:hover:shadow-isla-accent/30 hover:border-isla-primary dark:hover:border-isla-accent dark:hover:bg-dark-bg-tertiary hover:scale-[1.02] transition-all duration-300">
                <div className="flex items-start gap-4 mb-5">
                  <div className="flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-isla-primary/10 to-isla-primary/20 dark:from-isla-primary/20 dark:to-isla-primary/30 group-hover:from-isla-primary group-hover:to-isla-primary-dark dark:group-hover:from-isla-accent dark:group-hover:to-isla-primary rounded-xl flex items-center justify-center transition-all duration-300 shadow-sm dark:shadow-md dark:shadow-isla-primary/30 dark:group-hover:shadow-xl dark:group-hover:shadow-isla-accent/50 ring-1 ring-isla-primary/10 dark:ring-isla-primary/20 dark:group-hover:ring-2 dark:group-hover:ring-isla-accent/50 group-hover:scale-105">
                    <svg className="w-7 h-7 sm:w-8 sm:h-8 text-isla-primary dark:text-isla-accent group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-dark-text-muted font-medium uppercase tracking-wide group-hover:text-gray-700 dark:group-hover:text-dark-text transition-colors">{t('help.email')}</span>
                    <p className="text-base sm:text-lg text-isla-primary dark:text-isla-accent font-bold mt-1 break-all group-hover:text-isla-primary-dark dark:group-hover:text-white transition-colors">{publicSettings.contact_email || t('help.emailContact')}</p>
                  </div>
                </div>
                <a
                  href={`mailto:${publicSettings.contact_email || t('help.emailContact')}`}
                  className="group/btn inline-flex items-center justify-center w-full px-4 sm:px-5 py-3 sm:py-3.5 border-2 border-isla-primary dark:border-isla-accent text-isla-primary dark:text-isla-accent hover:bg-isla-primary dark:hover:bg-isla-accent hover:text-white dark:hover:text-white rounded-xl transition-all duration-300 font-bold text-sm sm:text-base shadow-sm hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-isla-primary/40"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className="group-hover/btn:text-white">{t('help.sendEmail')}</span>
                </a>
              </div>

              {/* Phone Contact Card */}
              <div className="group bg-white dark:bg-dark-bg-secondary p-5 sm:p-6 md:p-7 rounded-xl border-2 border-gray-200 dark:border-dark-border shadow-md dark:shadow-lg dark:shadow-isla-primary/10 hover:shadow-xl dark:hover:shadow-2xl dark:hover:shadow-isla-accent/30 hover:border-isla-primary dark:hover:border-isla-accent dark:hover:bg-dark-bg-tertiary hover:scale-[1.02] transition-all duration-300">
                <div className="flex items-start gap-4 mb-5">
                  <div className="flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-isla-primary/10 to-isla-primary/20 dark:from-isla-primary/20 dark:to-isla-primary/30 group-hover:from-isla-primary group-hover:to-isla-primary-dark dark:group-hover:from-isla-accent dark:group-hover:to-isla-primary rounded-xl flex items-center justify-center transition-all duration-300 shadow-sm dark:shadow-md dark:shadow-isla-primary/30 dark:group-hover:shadow-xl dark:group-hover:shadow-isla-accent/50 ring-1 ring-isla-primary/10 dark:ring-isla-primary/20 dark:group-hover:ring-2 dark:group-hover:ring-isla-accent/50 group-hover:scale-105">
                    <svg className="w-7 h-7 sm:w-8 sm:h-8 text-isla-primary dark:text-isla-accent group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-dark-text-muted font-medium uppercase tracking-wide group-hover:text-gray-700 dark:group-hover:text-dark-text transition-colors">{t('help.telephone')}</span>
                    <p className="text-base sm:text-lg text-isla-primary dark:text-isla-accent font-bold mt-1 group-hover:text-isla-primary-dark dark:group-hover:text-white transition-colors">{publicSettings.professor_phone || '+351 936 645 760'}</p>
                    <span>{publicSettings.professor_name || 'Prof.Alberto Costa'}</span>
                  </div>
                </div>
                <a
                  href={`tel:${(publicSettings.professor_phone || '+351936645760').replace(/\s/g, '')}`}
                  className="group/btn inline-flex items-center justify-center w-full px-4 sm:px-5 py-3 sm:py-3.5 border-2 border-isla-primary dark:border-isla-accent text-isla-primary dark:text-isla-accent hover:bg-isla-primary dark:hover:bg-isla-accent hover:text-white dark:hover:text-white rounded-xl transition-all duration-300 font-bold text-sm sm:text-base shadow-sm hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-isla-primary/40"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span className="group-hover/btn:text-white">{t('help.callNow')}</span>
                </a>
                <p className="text-xs text-gray-500 dark:text-dark-text-muted italic mt-4 text-center leading-tight">
                  {t('help.phoneDisclaimer')}
                </p>
              </div>
            </div>

            {/* Additional Institutional Information */}
            <div className="mt-6 sm:mt-8 p-5 sm:p-6 bg-white/50 dark:bg-dark-bg-tertiary/80 rounded-xl border-2 border-gray-200 dark:border-isla-primary/20 shadow-sm dark:shadow-md dark:shadow-isla-primary/10">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 sm:w-7 sm:h-7 text-isla-primary dark:text-isla-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-base sm:text-lg font-bold text-gray-900 dark:text-dark-text mb-3">Horário de Funcionamento</h4>
                  <div className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-dark-text-secondary">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-isla-primary dark:bg-isla-accent"></div>
                      <p className="font-semibold">{publicSettings.hours_weekday || 'Segunda a Sexta-feira: 9h30 - 21h30'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-600"></div>
                      <p className="font-semibold">{publicSettings.hours_saturday || 'Sábado: 09h00 - 13h00'}</p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-isla-primary/20">
                      <p className="text-xs text-gray-500 dark:text-dark-text-muted italic flex items-start gap-2">
                        <svg className="w-3 h-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <span>Respostas a emails podem demorar até 48 horas úteis</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AjudaPage;