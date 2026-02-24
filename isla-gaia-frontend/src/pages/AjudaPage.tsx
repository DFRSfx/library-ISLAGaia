import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { usePublicSettings } from '../hooks/usePublicSettings';
import {
    HelpCircle,
    ChevronDown,
    Mail,
    Phone,
    Clock,
    Search,
    Filter,
    BookOpen,
    Database,
    User,
    Monitor,
    Moon,
    Eye,
    Download,
    Check
} from 'lucide-react';

interface TutorialStep {
    icon: JSX.Element;
    titleKey: string;
    descriptionKey: string;
}

interface FAQItem {
    id: string;
    questionKey: string;
    answerKey: string;
}

export const AjudaPage: React.FC = () => {
    const { t } = useLanguage();
    const { settings: publicSettings } = usePublicSettings();
    const [openFAQ, setOpenFAQ] = useState<string | null>(null);

    const tutorialSteps: TutorialStep[] = [
        {
            icon: <Search className="w-5 h-5 text-white" />,
            titleKey: 'help.step1',
            descriptionKey: 'help.step1Description',
        },
        {
            icon: <Filter className="w-5 h-5 text-white" />,
            titleKey: 'help.step2',
            descriptionKey: 'help.step2Description',
        },
        {
            icon: <BookOpen className="w-5 h-5 text-white" />,
            titleKey: 'help.step3',
            descriptionKey: 'help.step3Description',
        },
        {
            icon: <Database className="w-5 h-5 text-white" />,
            titleKey: 'help.step4',
            descriptionKey: 'help.step4Description',
        },
        {
            icon: <User className="w-5 h-5 text-white" />,
            titleKey: 'help.step5',
            descriptionKey: 'help.step5Description',
        },
    ];

    const features = [
        { icon: <Search className="w-4 h-4" />, titleKey: 'help.feature1' },
        { icon: <Moon className="w-4 h-4" />, titleKey: 'help.feature2' },
        { icon: <Monitor className="w-4 h-4" />, titleKey: 'help.feature3' },
        { icon: <Eye className="w-4 h-4" />, titleKey: 'help.feature4' },
        { icon: <Download className="w-4 h-4" />, titleKey: 'help.feature5' },
    ];

    const faqs: FAQItem[] = [
        { id: 'faq-1', questionKey: 'help.faq1Question', answerKey: 'help.faq1Answer' },
        { id: 'faq-2', questionKey: 'help.faq2Question', answerKey: 'help.faq2Answer' },
        { id: 'faq-3', questionKey: 'help.faq3Question', answerKey: 'help.faq3Answer' },
        { id: 'faq-4', questionKey: 'help.faq4Question', answerKey: 'help.faq4Answer' },
        { id: 'faq-5', questionKey: 'help.faq5Question', answerKey: 'help.faq5Answer' },
    ];

    const toggleFAQ = (id: string) => {
        setOpenFAQ(openFAQ === id ? null : id);
    };

    return (
        <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#121212] transition-colors duration-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <AppBreadcrumb currentView="help" />

                {/* HERO SECTION */}
                <div className="relative mt-6 mb-12 rounded-2xl overflow-hidden bg-gradient-to-r from-[#8B1E3F] to-[#5A1228] shadow-lg">
                    {/* Subtle Pattern Overlay */}
                    <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
                    
                    <div className="relative z-10 px-8 py-12 md:px-12 md:py-16 flex flex-col md:flex-row items-center justify-between gap-8">
                        <div className="text-center md:text-left space-y-4 max-w-3xl">
                            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold tracking-wider uppercase border border-white/10">
                                <HelpCircle size={14} />
                                <span>{t('help.supportCenterTitle')}</span>
                            </span>
                            <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight">
                                {t('help.title')}
                            </h1>
                            <p className="text-lg text-white/80 max-w-xl leading-relaxed">
                                {t('help.subtitle')}
                            </p>
                        </div>
                        <div className="hidden md:block opacity-20 transform rotate-12">
                            <HelpCircle size={120} className="text-white" />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                    
                    {/* LEFT COLUMN: Content - 8 Cols */}
                    <div className="lg:col-span-8 space-y-12">
                        
                        {/* TUTORIAL TIMELINE */}
                        <section aria-labelledby="tutorial-heading">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/30 text-isla-primary dark:text-red-400 font-bold text-sm">01</span>
                                <h2 id="tutorial-heading" className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {t('help.tutorialTitle')}
                                </h2>
                            </div>

                            <div className="relative pl-4">
                                <div className="absolute left-[19px] top-4 bottom-8 w-0.5 bg-gray-200 dark:bg-gray-800" aria-hidden="true"></div>

                                {tutorialSteps.map((step, index) => (
                                    <div key={index} className="relative pl-12 pb-10 last:pb-0 group">
                                        <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-isla-primary border-4 border-[#F9FAFB] dark:border-[#121212] flex items-center justify-center shadow-sm z-10 transition-transform group-hover:scale-110">
                                            {step.icon}
                                        </div>

                                        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm hover:border-isla-primary/30 dark:hover:border-isla-primary/30 transition-all duration-200">
                                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                                                {t(step.titleKey)}
                                            </h3>
                                            <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                                                {t(step.descriptionKey)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* FAQ SECTION */}
                        <section aria-labelledby="faq-heading" id="faq" className="scroll-mt-24">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/30 text-isla-primary dark:text-red-400 font-bold text-sm">02</span>
                                <h2 id="faq-heading" className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {t('help.faqTitle')}
                                </h2>
                            </div>

                            <div className="space-y-4">
                                {faqs.map((faq) => {
                                    const isOpen = openFAQ === faq.id;
                                    return (
                                        <div 
                                            key={faq.id}
                                            className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                                                isOpen 
                                                ? 'bg-white dark:bg-[#1E1E1E] border-isla-primary dark:border-isla-primary shadow-md' 
                                                : 'bg-white dark:bg-[#1E1E1E] border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                                            }`}
                                        >
                                            <button
                                                onClick={() => toggleFAQ(faq.id)}
                                                aria-expanded={isOpen}
                                                className="w-full flex items-center justify-between p-5 text-left focus:outline-none"
                                            >
                                                <span className={`font-semibold text-base sm:text-lg pr-6 ${isOpen ? 'text-isla-primary dark:text-red-400' : 'text-gray-900 dark:text-gray-200'}`}>
                                                    {t(faq.questionKey)}
                                                </span>
                                                <ChevronDown 
                                                    className={`w-5 h-5 flex-shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-isla-primary dark:text-red-400' : 'text-gray-400'}`} 
                                                />
                                            </button>
                                            
                                            {isOpen && (
                                                <div className="px-5 pb-6 pt-0 text-gray-600 dark:text-gray-400 leading-relaxed text-sm sm:text-base border-t border-transparent animate-in slide-in-from-top-2 duration-200">
                                                    {t(faq.answerKey)}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </div>

                    {/* RIGHT COLUMN: Sidebar - 4 Columns */}
                    <div className="lg:col-span-4 space-y-8">
                        
                        {/* CONTACT CARD - Dynamic Light/Dark Mode */}
                        <div className="sticky top-6">
                            {/* Background Logic:
                                - Light Mode: bg-white
                                - Dark Mode: bg-[#1E1E1E] (Dark Gray)
                            */}
                            <div className="bg-white dark:bg-[#1E1E1E] rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-gray-800 transition-colors duration-200">
                                {/* Top Red Accent Line */}
                                <div className="h-1.5 w-full bg-gradient-to-r from-[#8B1E3F] to-[#5A1228]"></div>
                                
                                <div className="p-6">
                                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                                        {t('help.needHelpTitle')}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-6 leading-relaxed">
                                        {t('help.needHelpDescription')}
                                    </p>

                                    <div className="space-y-4">
                                        {/* Email Action */}
                                        <a 
                                            href={`mailto:${publicSettings.contact_email || 'biblioteca@islagaia.pt'}`}
                                            className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-[#2D2D2D] hover:bg-gray-100 dark:hover:bg-[#363636] border border-gray-100 dark:border-gray-700 hover:border-isla-primary/50 transition-all group"
                                        >
                                            <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center text-gray-400 group-hover:text-white group-hover:bg-isla-primary transition-colors shadow-sm">
                                                <Mail size={18} />
                                            </div>
                                            <div className="overflow-hidden">
                                                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-500 uppercase tracking-wider">Email</span>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                    {publicSettings.contact_email || 'biblioteca@islagaia.pt'}
                                                </p>
                                            </div>
                                        </a>

                                        {/* Phone Action */}
                                        <a 
                                            href={`tel:${publicSettings.professor_phone || '+351936645760'}`}
                                            className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-[#2D2D2D] hover:bg-gray-100 dark:hover:bg-[#363636] border border-gray-100 dark:border-gray-700 hover:border-isla-primary/50 transition-all group"
                                        >
                                            <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center text-gray-400 group-hover:text-white group-hover:bg-isla-primary transition-colors shadow-sm">
                                                <Phone size={18} />
                                            </div>
                                            <div>
                                                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-500 uppercase tracking-wider">{t('help.telephone')}</span>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                                    {publicSettings.professor_phone || '+351 936 645 760'}
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                                    {publicSettings.professor_name || 'Prof. Alberto Costa'}
                                                </p>
                                            </div>
                                        </a>
                                    </div>

                                    {/* Hours Section */}
                                    <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-800">
                                        <div className="flex items-start gap-3">
                                            <Clock size={18} className="text-gray-400 mt-0.5" />
                                            <div className="space-y-2 w-full">
                                                <p className="text-sm font-bold text-gray-900 dark:text-white">{t('footer.librarySchedule')}</p>
                                                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                                                    <span>Segunda - Sexta</span>
                                                    <span className="font-mono">{publicSettings.hours_weekday || '09:00 - 18:00'}</span>
                                                </div>
                                                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                                                    <span>Sábado</span>
                                                    <span className="font-mono">{publicSettings.hours_saturday || '09:00 - 13:00'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-5 text-center italic">
                                        {t('help.phoneDisclaimer')}
                                    </p>
                                </div>
                            </div>

                            {/* Features List - Minimalist */}
                            <div className="mt-8 bg-white dark:bg-[#1E1E1E] rounded-xl p-6 border border-gray-200 dark:border-gray-800 transition-colors duration-200">
                                <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4 uppercase tracking-wider flex items-center gap-2">
                                    <Check className="w-4 h-4 text-isla-primary" />
                                    {t('help.featuresTitle')}
                                </h4>
                                <ul className="space-y-3">
                                    {features.map((feature, index) => (
                                        <li key={index} className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                                            <div className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700"></div>
                                            <span>{t(feature.titleKey)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default AjudaPage;