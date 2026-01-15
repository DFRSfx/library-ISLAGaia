import React, { useState } from 'react';
import { Shield, Eye, Lock, Users, Database, FileText, AlertCircle, CheckCircle, Mail, Phone, ChevronDown, Info } from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';

export const PoliticaPrivacidadePage: React.FC = () => {
  const { t } = useLanguage();
  const [expandedSection, setExpandedSection] = useState<number | null>(null);

  const toggleSection = (index: number) => {
    setExpandedSection(expandedSection === index ? null : index);
  };

  const sections = [
    {
      id: 1,
      icon: Info,
      title: '1. Introdução',
      content: [
        'A Biblioteca do ISLA Gaia compromete-se a proteger a privacidade e os dados pessoais dos seus utilizadores, em conformidade com o Regulamento Geral sobre a Proteção de Dados (RGPD) - Regulamento (UE) 2016/679.',
        '',
        'Esta Política de Privacidade explica como recolhemos, utilizamos, armazenamos e protegemos os seus dados pessoais quando utiliza o nosso site e serviços.'
      ],
      color: 'blue'
    },
    {
      id: 2,
      icon: Users,
      title: '2. Responsável pelo Tratamento de Dados',
      content: [
        'Entidade: ISLA Gaia - Instituto Politécnico de Gestão e Tecnologia',
        'Morada: Vila Nova de Gaia, Portugal',
        'Email: biblioteca@islagaia.pt',
        'Telefone: +351 22 377 2980',
        '',
        'Para questões relacionadas com a proteção de dados pessoais, contacte-nos através dos meios indicados acima.'
      ],
      color: 'purple'
    },
    {
      id: 3,
      icon: Database,
      title: '3. Dados Pessoais Recolhidos',
      content: [
        'Recolhemos e tratamos os seguintes tipos de dados pessoais:',
        '',
        '• Dados de Identificação: nome, número de estudante/professor/funcionário, email institucional;',
        '• Dados de Contacto: email, número de telefone (opcional);',
        '• Dados de Conta: credenciais de acesso, histórico de empréstimos e reservas;',
        '• Dados de Navegação: endereço IP, tipo de navegador, páginas visitadas, data e hora de acesso;',
        '• Dados Académicos: curso, departamento (quando aplicável).',
        '',
        'Não recolhemos dados sensíveis (origem racial ou étnica, opiniões políticas, crenças religiosas, dados de saúde, etc.).'
      ],
      color: 'green'
    },
    {
      id: 4,
      icon: FileText,
      title: '4. Finalidade do Tratamento de Dados',
      content: [
        'Os seus dados pessoais são tratados para as seguintes finalidades:',
        '',
        '• Gestão de contas de utilizador e autenticação;',
        '• Processamento de empréstimos e reservas de livros;',
        '• Comunicação relacionada com os serviços da biblioteca;',
        '• Gestão de devoluções, renovações e multas;',
        '• Estatísticas de utilização dos serviços (dados anonimizados);',
        '• Cumprimento de obrigações legais e regulamentares;',
        '• Melhoria dos nossos serviços e experiência do utilizador.'
      ],
      color: 'indigo'
    },
    {
      id: 5,
      icon: Shield,
      title: '5. Base Legal do Tratamento',
      content: [
        'O tratamento dos seus dados pessoais fundamenta-se nas seguintes bases legais:',
        '',
        '• Execução de Contrato: gestão da sua conta e prestação dos serviços solicitados;',
        '• Obrigação Legal: cumprimento de requisitos legais e regulamentares;',
        '• Interesse Legítimo: segurança do sistema, prevenção de fraudes, melhoria dos serviços;',
        '• Consentimento: quando expressamente solicitado para finalidades específicas (ex: newsletters).'
      ],
      color: 'teal'
    },
    {
      id: 6,
      icon: Users,
      title: '6. Partilha de Dados',
      content: [
        'Os seus dados pessoais não serão vendidos, alugados ou partilhados com terceiros para fins comerciais.',
        '',
        'Podemos partilhar dados apenas nas seguintes situações:',
        '',
        '• Com prestadores de serviços técnicos (hosting, manutenção) sob acordos de confidencialidade;',
        '• Quando legalmente obrigados (autoridades judiciais, fiscais ou reguladoras);',
        '• Com o seu consentimento expresso para finalidades específicas.',
        '',
        'Todos os terceiros que acedem aos seus dados estão contratualmente obrigados a garantir a sua proteção.'
      ],
      color: 'orange'
    },
    {
      id: 7,
      icon: Lock,
      title: '7. Segurança dos Dados',
      content: [
        'Implementamos medidas técnicas e organizativas adequadas para proteger os seus dados pessoais contra acesso não autorizado, perda, destruição ou alteração:',
        '',
        '• Encriptação de dados em trânsito (HTTPS/SSL);',
        '• Controlo de acessos e autenticação segura;',
        '• Backups regulares e seguros;',
        '• Monitorização de segurança e deteção de ameaças;',
        '• Formação contínua da equipa em proteção de dados;',
        '• Revisão regular de políticas e procedimentos de segurança.',
        '',
        'Apesar das medidas implementadas, nenhum sistema é 100% seguro. Recomendamos que mantenha as suas credenciais confidenciais.'
      ],
      color: 'red'
    },
    {
      id: 8,
      icon: AlertCircle,
      title: '8. Prazo de Conservação',
      content: [
        'Os seus dados pessoais são conservados apenas pelo tempo necessário para as finalidades para as quais foram recolhidos:',
        '',
        '• Dados de conta ativa: durante o período de vinculação ao ISLA Gaia;',
        '• Histórico de empréstimos: 5 anos após a última atividade (fins estatísticos e auditoria);',
        '• Dados de navegação: até 12 meses;',
        '• Dados para cumprimento legal: conforme exigido por lei.',
        '',
        'Após os prazos estabelecidos, os dados são eliminados ou anonimizados de forma segura.'
      ],
      color: 'yellow'
    },
    {
      id: 9,
      icon: CheckCircle,
      title: '9. Os Seus Direitos',
      content: [
        'Nos termos do RGPD, tem os seguintes direitos sobre os seus dados pessoais:',
        '',
        '• Direito de Acesso: obter confirmação sobre o tratamento dos seus dados e aceder aos mesmos;',
        '• Direito de Retificação: corrigir dados inexatos ou incompletos;',
        '• Direito ao Apagamento: solicitar a eliminação dos seus dados ("direito a ser esquecido");',
        '• Direito à Limitação: restringir o tratamento em determinadas circunstâncias;',
        '• Direito à Portabilidade: receber os seus dados em formato estruturado e legível por máquina;',
        '• Direito de Oposição: opor-se ao tratamento dos seus dados;',
        '• Direito de Retirar Consentimento: quando o tratamento se baseia no seu consentimento.',
        '',
        'Para exercer os seus direitos, contacte-nos através de biblioteca@islagaia.pt.',
        'Responderemos ao seu pedido no prazo máximo de 30 dias.'
      ],
      color: 'green'
    },
    {
      id: 10,
      icon: Eye,
      title: '10. Cookies e Tecnologias Similares',
      content: [
        'O nosso site utiliza cookies e tecnologias similares para:',
        '',
        '• Garantir o funcionamento correto do site;',
        '• Manter a sessão do utilizador ativa;',
        '• Melhorar a experiência de navegação;',
        '• Recolher estatísticas de utilização (dados anonimizados).',
        '',
        'Tipos de cookies utilizados:',
        '• Cookies Essenciais: necessários para o funcionamento do site (não requerem consentimento);',
        '• Cookies de Preferências: guardam as suas escolhas (ex: modo escuro);',
        '• Cookies Analíticos: estatísticas de uso do site (anonimizados).',
        '',
        'Pode gerir as suas preferências de cookies nas definições do seu navegador.'
      ],
      color: 'purple'
    },
    {
      id: 11,
      icon: FileText,
      title: '11. Transferências Internacionais',
      content: [
        'Os seus dados pessoais são armazenados e processados dentro da União Europeia.',
        '',
        'Caso seja necessário transferir dados para fora da UE, garantiremos que:',
        '• Existem decisões de adequação da Comissão Europeia; ou',
        '• São aplicadas salvaguardas apropriadas (Cláusulas Contratuais-Tipo); ou',
        '• Obtemos o seu consentimento explícito.',
        '',
        'Atualmente, não realizamos transferências internacionais de dados.'
      ],
      color: 'blue'
    },
    {
      id: 12,
      icon: Shield,
      title: '12. Alterações à Política de Privacidade',
      content: [
        'Reservamo-nos o direito de atualizar esta Política de Privacidade periodicamente.',
        '',
        'Alterações significativas serão comunicadas através de:',
        '• Aviso no site com antecedência;',
        '• Email para os utilizadores registados;',
        '• Atualização da data no topo desta política.',
        '',
        'Recomendamos que consulte regularmente esta página.'
      ],
      color: 'indigo'
    },
    {
      id: 13,
      icon: FileText,
      title: '13. Reclamações',
      content: [
        'Se considerar que os seus direitos de proteção de dados foram violados, pode apresentar reclamação junto da Comissão Nacional de Proteção de Dados (CNPD):',
        '',
        'Comissão Nacional de Proteção de Dados',
        'Av. D. Carlos I, 134 - 1º',
        '1200-651 Lisboa',
        'Tel: +351 213 928 400',
        'Email: geral@cnpd.pt',
        'Website: www.cnpd.pt',
        '',
        'No entanto, encorajamos-o a contactar-nos primeiro para resolvermos a sua preocupação.'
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
              Política de Privacidade
            </h1>
            <p className="text-xl text-gray-600 dark:text-dark-text-secondary max-w-3xl mx-auto mb-4">
              Biblioteca do ISLA Gaia
          </p>
          <div className="inline-flex items-center px-4 py-2 bg-isla-primary/10 dark:bg-isla-primary/20 rounded-full text-sm font-medium text-isla-primary dark:text-isla-primary-light">
            <CheckCircle size={16} className="mr-2" />
            Última atualização: {new Date().toLocaleDateString('pt-PT', { year: 'numeric', month: 'long', day: 'numeric' })}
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
                Conformidade com o RGPD
              </h3>
              <p className="text-gray-700 dark:text-dark-text-secondary leading-relaxed">
                Esta Política de Privacidade está em conformidade com o Regulamento Geral sobre a Proteção de Dados (RGPD) - Regulamento (UE) 2016/679 do Parlamento Europeu e do Conselho, de 27 de abril de 2016.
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
            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">14. Contactos</h2>
            <p className="text-lg text-white/90 dark:text-gray-200">
              Para questões relacionadas com a proteção de dados pessoais ou para exercer os seus direitos:
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <a
              href="tel:+351223772980"
              className="flex items-center space-x-4 bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-xl p-5 hover:bg-white/20 dark:hover:bg-white/10 transition-all hover:scale-105 border border-white/20 dark:border-white/10"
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
              href="mailto:biblioteca@islagaia.pt"
              className="flex items-center space-x-4 bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-xl p-5 hover:bg-white/20 dark:hover:bg-white/10 transition-all hover:scale-105 border border-white/20 dark:border-white/10"
            >
              <div className="w-12 h-12 bg-white/20 dark:bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Mail size={24} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-sm text-white/80 dark:text-gray-300 mb-1">E-mail</div>
                <div className="font-semibold text-white break-all">biblioteca@islagaia.pt</div>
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

export default PoliticaPrivacidadePage;
