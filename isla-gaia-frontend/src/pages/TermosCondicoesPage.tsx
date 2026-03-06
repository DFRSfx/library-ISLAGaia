import React, { useState } from 'react';
import { FileText, Shield, Lock, AlertCircle, Scale, RefreshCw, Mail, Phone, ChevronDown, CheckCircle } from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';
import { usePublicSettings } from '../hooks/usePublicSettings';

export const TermosCondicoesPage: React.FC = () => {
  const { t } = useLanguage();
  const { settings: publicSettings } = usePublicSettings();
  const [expandedSection, setExpandedSection] = useState<number | null>(null);

  const toggleSection = (index: number) => {
    setExpandedSection(expandedSection === index ? null : index);
  };

  const sections = [
    {
      id: 1,
      icon: FileText,
      title: '1. Objetivo do Site',
      content: 'O site da Biblioteca do ISLA Gaia tem como objetivo disponibilizar aos seus utilizadores informações sobre o acervo da biblioteca, bem como permitir a visualização e reserva online de livros.',
      color: 'blue'
    },
    {
      id: 2,
      icon: Shield,
      title: '2. Utilização do Site',
      content: [
        'O utilizador compromete-se a:',
        '• Utilizar o site de forma responsável;',
        '• Não praticar qualquer ato que possa danificar, sobrecarregar ou comprometer o funcionamento do site;',
        '• Não tentar aceder a áreas restritas sem autorização;',
        '• Não utilizar o site para fins fraudulentos, ofensivos ou ilegais.',
        '',
        'O acesso ao site e aos seus serviços destina-se a alunos, docentes e colaboradores do ISLA Gaia.'
      ],
      color: 'green'
    },
    {
      id: 3,
      icon: Lock,
      title: '3. Registo e Conta de Utilizador',
      content: [
        'Determinadas funcionalidades, como a reserva de livros online, podem exigir o registo e autenticação do utilizador com as credenciais institucionais do ISLA Gaia.',
        '',
        'O utilizador é responsável por:',
        '• Manter a confidencialidade das suas credenciais de acesso;',
        '• Notificar de imediato a biblioteca em caso de uso indevido da conta.',
        '',
        'A Biblioteca do ISLA Gaia reserva-se o direito de suspender ou eliminar contas que violem estes Termos ou as regras internas da instituição.'
      ],
      color: 'purple'
    },
    {
      id: 4,
      icon: Scale,
      title: '4. Direitos de Autor e Propriedade Intelectual',
      content: [
        'Todos os conteúdos apresentados neste site, incluindo textos, imagens, logótipos, livros, documentos, bases de dados bibliográficas e design gráfico, são propriedade da Biblioteca do ISLA Gaia ou dos seus parceiros, estando protegidos pelas leis de direitos de autor.',
        '',
        'É proibida a reprodução, distribuição, modificação ou utilização comercial de qualquer conteúdo sem autorização prévia e escrita.'
      ],
      color: 'red'
    },
    {
      id: 5,
      icon: Lock,
      title: '5. Privacidade e Proteção de Dados',
      content: [
        'A Biblioteca do ISLA Gaia respeita a privacidade dos utilizadores e compromete-se a proteger os seus dados pessoais, em conformidade com o Regulamento Geral sobre a Proteção de Dados (RGPD).',
        '',
        'Mais detalhes encontram-se na nossa Política de Privacidade.'
      ],
      color: 'indigo'
    },
    {
      id: 6,
      icon: RefreshCw,
      title: '6. Disponibilidade e Atualizações do Serviço',
      content: [
        'A Biblioteca do ISLA Gaia poderá modificar, suspender ou atualizar temporariamente o site ou determinadas funcionalidades por motivos técnicos, académicos ou legais.',
        '',
        'Será feito o possível para informar os utilizadores de alterações significativas com antecedência razoável.'
      ],
      color: 'yellow'
    },
    {
      id: 7,
      icon: AlertCircle,
      title: '7. Limitação de Responsabilidade',
      content: [
        'A Biblioteca do ISLA Gaia não se responsabiliza por:',
        '• Interrupções temporárias de acesso ao site;',
        '• Danos ou perdas resultantes de falhas técnicas, vírus ou uso indevido do serviço;',
        '• Conteúdos externos ou ligações a sites de terceiros.',
        '',
        'O utilizador utiliza o site por sua conta e risco.'
      ],
      color: 'orange'
    },
    {
      id: 8,
      icon: RefreshCw,
      title: '8. Alterações aos Termos e Condições',
      content: [
        'A Biblioteca do ISLA Gaia reserva-se o direito de alterar estes Termos e Condições a qualquer momento.',
        '',
        'As alterações entram em vigor após a sua publicação no site.',
        'O uso continuado do site após essas alterações implica a aceitação das novas condições.'
      ],
      color: 'teal'
    },
    {
      id: 9,
      icon: Scale,
      title: '9. Lei Aplicável e Resolução de Litígios',
      content: [
        'Os presentes Termos e Condições são regidos pela lei portuguesa.',
        '',
        'Em caso de litígio, o mesmo será resolvido através de meios de resolução alternativa de conflitos ou nos tribunais da comarca de Vila Nova de Gaia, sem prejuízo dos direitos do consumidor.'
      ],
      color: 'gray'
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
      teal: { bg: 'bg-teal-50 dark:bg-teal-900/10', icon: 'text-teal-600 dark:text-teal-400', border: 'border-teal-200 dark:border-teal-800', text: 'text-teal-900 dark:text-teal-100' },
      gray: { bg: 'bg-gray-50 dark:bg-gray-900/10', icon: 'text-gray-600 dark:text-gray-400', border: 'border-gray-200 dark:border-gray-800', text: 'text-gray-900 dark:text-gray-100' }
    };
    return colors[color] || colors.gray;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-dark-bg dark:via-dark-bg-secondary dark:to-dark-bg py-12">
      <div className="container mx-auto px-4">
        <AppBreadcrumb
          items={[
            { label: t('common.home'), path: '/' },
            { label: t('footer.terms') }
          ]}
        />

        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-2xl shadow-xl mb-6">
              <FileText size={40} className="text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-dark-text mb-4">
              Termos e Condições de Utilização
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
              Bem-vindo(a) ao site da Biblioteca do ISLA Gaia. Ao aceder e utilizar este site, o utilizador concorda em cumprir os presentes Termos e Condições de Utilização. Caso não concorde com algum dos pontos aqui descritos, deverá abster-se de utilizar o site.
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
                    <div className="prose dark:prose-invert max-w-none">
                      {Array.isArray(section.content) ? (
                        section.content.map((line, i) => (
                          <p key={i} className={`${line === '' ? 'mb-2' : 'mb-1'} text-gray-700 dark:text-dark-text-secondary leading-relaxed ${
                            line.startsWith('•') ? 'ml-4' : ''
                          }`}>
                            {line}
                          </p>
                        ))
                      ) : (
                        <p className="text-gray-700 dark:text-dark-text-secondary leading-relaxed">
                          {section.content}
                        </p>
                      )}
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
            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">10. Contactos</h2>
            <p className="text-lg text-white/90 dark:text-gray-200">
              Para qualquer dúvida relacionada com estes Termos e Condições, contacte-nos através de:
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

export default TermosCondicoesPage;
