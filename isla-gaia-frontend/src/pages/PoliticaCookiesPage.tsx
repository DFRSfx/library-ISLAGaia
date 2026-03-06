import React, { useState } from 'react';
import { Cookie, Settings, Eye, Shield, Info, CheckCircle, XCircle, ChevronDown, Mail, Phone } from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';
import { usePublicSettings } from '../hooks/usePublicSettings';

export const PoliticaCookiesPage: React.FC = () => {
  const { t } = useLanguage();
  const { settings: publicSettings } = usePublicSettings();
  const [expandedSection, setExpandedSection] = useState<number | null>(null);

  const toggleSection = (index: number) => {
    setExpandedSection(expandedSection === index ? null : index);
  };

  const sections = [
    {
      id: 1,
      icon: Info,
      title: '1. O que são Cookies?',
      content: [
        'Cookies são pequenos ficheiros de texto que os websites armazenam no seu dispositivo (computador, tablet ou smartphone) quando os visita. Permitem que o site "recorde" as suas ações e preferências durante um período de tempo.',
        '',
        'Os cookies não contêm vírus nem malware e não podem aceder a informações pessoais armazenadas no seu dispositivo.'
      ],
      color: 'blue'
    },
    {
      id: 2,
      icon: Eye,
      title: '2. Como Utilizamos os Cookies',
      content: [
        'A Biblioteca do ISLA Gaia utiliza cookies para:',
        '',
        '• Manter a sua sessão ativa durante a navegação;',
        '• Guardar as suas preferências de interface (ex: modo escuro);',
        '• Melhorar o desempenho e experiência do site;',
        '• Recolher estatísticas de utilização anónimas;',
        '• Garantir a segurança e funcionamento correto do site.'
      ],
      color: 'purple'
    },
    {
      id: 3,
      icon: Cookie,
      title: '3. Tipos de Cookies que Utilizamos',
      content: [],
      color: 'indigo',
      hasTable: true
    },
    {
      id: 4,
      icon: Settings,
      title: '4. Gestão de Cookies',
      content: [
        'Pode gerir ou eliminar cookies de acordo com as suas preferências. No entanto, se desativar os cookies essenciais, algumas funcionalidades do site poderão não funcionar corretamente.',
        '',
        'Como gerir cookies no seu navegador:',
        '',
        '• Google Chrome: Definições > Privacidade e segurança > Cookies',
        '• Mozilla Firefox: Opções > Privacidade e Segurança > Cookies',
        '• Safari: Preferências > Privacidade > Cookies',
        '• Microsoft Edge: Definições > Privacidade > Cookies',
        '',
        'Para mais informações: www.aboutcookies.org'
      ],
      color: 'green'
    },
    {
      id: 5,
      icon: Shield,
      title: '5. Cookies de Terceiros',
      content: [
        'O nosso site pode utilizar cookies de terceiros para fins analíticos e de melhoria de serviço.',
        '',
        'Atualmente, não utilizamos cookies de publicidade ou rastreamento de terceiros.',
        '',
        'Caso venham a ser implementados no futuro, será solicitado o seu consentimento explícito.'
      ],
      color: 'orange'
    },
    {
      id: 6,
      icon: Shield,
      title: '6. Proteção de Dados',
      content: [
        'O tratamento de dados através de cookies está em conformidade com o RGPD e a legislação portuguesa aplicável.',
        '',
        'Para mais informações sobre como tratamos os seus dados pessoais, consulte a nossa Política de Privacidade.',
        '',
        'Os cookies essenciais não requerem o seu consentimento, mas respeitamos a sua privacidade e oferecemos transparência sobre o seu uso.'
      ],
      color: 'teal'
    },
    {
      id: 7,
      icon: Info,
      title: '7. Alterações a esta Política',
      content: [
        'Reservamo-nos o direito de atualizar esta Política de Cookies periodicamente.',
        '',
        'Alterações significativas serão comunicadas através de aviso no site.',
        '',
        'Recomendamos que consulte regularmente esta página para estar informado sobre como utilizamos os cookies.'
      ],
      color: 'blue'
    }
  ];

  const cookieTypes = [
    {
      type: 'Cookies Essenciais',
      purpose: 'Necessários para o funcionamento básico do site (autenticação, navegação, segurança)',
      duration: 'Sessão / Até 1 ano',
      required: true
    },
    {
      type: 'Cookies de Preferências',
      purpose: 'Guardam as suas escolhas (idioma, modo escuro, configurações de interface)',
      duration: 'Até 1 ano',
      required: false
    },
    {
      type: 'Cookies Analíticos',
      purpose: 'Recolhem estatísticas anónimas de utilização para melhorar o site',
      duration: 'Até 12 meses',
      required: false
    }
  ];

  const getColorClasses = (color: string) => {
    const colors: { [key: string]: { bg: string; icon: string; border: string; text: string } } = {
      blue: { bg: 'bg-blue-50 dark:bg-blue-900/10', icon: 'text-blue-600 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800', text: 'text-blue-900 dark:text-blue-100' },
      green: { bg: 'bg-green-50 dark:bg-green-900/10', icon: 'text-green-600 dark:text-green-400', border: 'border-green-200 dark:border-green-800', text: 'text-green-900 dark:text-green-100' },
      purple: { bg: 'bg-purple-50 dark:bg-purple-900/10', icon: 'text-purple-600 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800', text: 'text-purple-900 dark:text-purple-100' },
      indigo: { bg: 'bg-indigo-50 dark:bg-indigo-900/10', icon: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800', text: 'text-indigo-900 dark:text-indigo-100' },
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
            { label: t('footer.cookies') }
          ]}
        />

        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-2xl shadow-xl mb-6">
              <Cookie size={40} className="text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-dark-text mb-4">
              Política de Cookies
            </h1>
            <p className="text-xl text-gray-600 dark:text-dark-text-secondary max-w-3xl mx-auto mb-4">
              Biblioteca do ISLA Gaia
            </p>
            <div className="inline-flex items-center px-4 py-2 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-full text-sm font-medium text-isla-primary dark:text-isla-primary-light">
              <CheckCircle size={16} className="mr-2" />
              Última atualização: {new Date().toLocaleDateString('pt-PT', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
        </div>

        {/* Introduction */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-lg border border-gray-200 dark:border-dark-border p-8 mb-8">
          <div className="prose prose-lg dark:prose-invert max-w-none">
            <p className="text-lg text-gray-700 dark:text-dark-text-secondary leading-relaxed">
              Este site utiliza cookies para melhorar a sua experiência de navegação e garantir o correto funcionamento das suas funcionalidades. Esta política explica o que são cookies, como os utilizamos e como pode geri-los.
            </p>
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
                    isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
                  } overflow-hidden`}
                >
                  <div className={`px-6 pb-6 pt-2 ${colorClasses.bg} border-t ${colorClasses.border}`}>
                    {section.hasTable ? (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className="border-b-2 border-gray-300 dark:border-gray-600">
                              <th className="text-left py-3 px-4 font-bold text-gray-900 dark:text-dark-text">Tipo de Cookie</th>
                              <th className="text-left py-3 px-4 font-bold text-gray-900 dark:text-dark-text">Finalidade</th>
                              <th className="text-left py-3 px-4 font-bold text-gray-900 dark:text-dark-text">Duração</th>
                              <th className="text-center py-3 px-4 font-bold text-gray-900 dark:text-dark-text">Obrigatório</th>
                            </tr>
                          </thead>
                          <tbody>
                            {cookieTypes.map((cookie, idx) => (
                              <tr key={idx} className="border-b border-gray-200 dark:border-gray-700">
                                <td className="py-3 px-4 font-semibold text-gray-900 dark:text-dark-text">{cookie.type}</td>
                                <td className="py-3 px-4 text-gray-700 dark:text-dark-text-secondary">{cookie.purpose}</td>
                                <td className="py-3 px-4 text-gray-700 dark:text-dark-text-secondary">{cookie.duration}</td>
                                <td className="py-3 px-4 text-center">
                                  {cookie.required ? (
                                    <CheckCircle size={20} className="inline text-green-600 dark:text-green-400" />
                                  ) : (
                                    <XCircle size={20} className="inline text-gray-400 dark:text-gray-600" />
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="prose dark:prose-invert max-w-none">
                        {section.content.map((line, i) => (
                          <p key={i} className={`${line === '' ? 'mb-2' : 'mb-1'} text-gray-700 dark:text-dark-text-secondary leading-relaxed ${
                            line.startsWith('•') ? 'ml-4' : ''
                          }`}>
                            {line}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Contact Section */}
        <div className="bg-gradient-to-br from-isla-primary to-isla-primary-dark dark:from-isla-primary-dark dark:to-gray-900 rounded-2xl shadow-xl p-8 text-white border border-isla-primary/20 dark:border-gray-700">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">8. Contactos</h2>
            <p className="text-lg text-white/90 dark:text-gray-200">
              Para questões relacionadas com a utilização de cookies:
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
                <div className="text-sm text-white/80 dark:text-gray-300 mb-1">Telefone</div>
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
                <div className="text-sm text-white/80 dark:text-gray-300 mb-1">E-mail</div>
                <div className="font-semibold text-white break-all">{publicSettings.contact_email || 'biblioteca@islagaia.pt'}</div>
              </div>
            </a>
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-12 text-center">
          <p className="text-sm text-gray-500 dark:text-dark-text-muted">
            © {new Date().getFullYear()} Biblioteca do ISLA Gaia. Todos os direitos reservados.
          </p>
        </div>
        </div>
      </div>
    </div>
  );
};

export default PoliticaCookiesPage;
