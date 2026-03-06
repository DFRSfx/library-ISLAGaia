import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Map, Home, BookOpen, HelpCircle, User, Shield, Settings } from 'lucide-react';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { useLanguage } from '../contexts/LanguageContext';
import { usePublicSettings } from '../hooks/usePublicSettings';
import { ROUTES } from '../routes';

interface OutletContext {
  user: any;
}

interface SiteLink {
  label: string;
  path: string;
  description: string;
  params?: string;
}

interface SiteSection {
  title: string;
  icon: any;
  color: string;
  links: SiteLink[];
}

export const MapaSitePage: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useOutletContext<OutletContext>();
  const { settings: publicSettings } = usePublicSettings();

  // Check if user is admin or librarian
  const isAdminOrLibrarian = user && (
    user.accountType?.toUpperCase() === 'ADMIN' ||
    user.accountType?.toUpperCase() === 'LIBRARIAN'
  );

  const siteStructure: SiteSection[] = [
    {
      title: 'Páginas Principais',
      icon: Home,
      color: 'blue',
      links: [
        { label: 'Início / Catálogo', path: ROUTES.CATALOGO, description: 'Catálogo digital de livros e recursos' },
        { label: 'Áreas Científicas', path: '/area', description: 'Browse por áreas do conhecimento', params: '/:area' },
        { label: 'Bases de Dados', path: ROUTES.BASES_DADOS, description: 'Acesso a bases de dados académicas' },
        { label: 'Ajuda', path: ROUTES.AJUDA, description: 'Central de ajuda e FAQ' }
      ]
    },
    {
      title: 'Recursos',
      icon: BookOpen,
      color: 'purple',
      links: [
        { label: 'Detalhes do Livro', path: '/livro', description: 'Página de informações detalhadas', params: '/:id' }
      ]
    },
    ...(user ? [{
      title: 'Utilizador',
      icon: User,
      color: 'green',
      links: [
        { label: 'Perfil', path: ROUTES.PERFIL, description: 'Gerir perfil e empréstimos' }
      ]
    }] : []),
    ...(isAdminOrLibrarian ? [{
      title: 'Administração',
      icon: Settings,
      color: 'orange',
      links: [
        { label: 'Painel de Administração', path: ROUTES.ADMIN, description: 'Gestão de utilizadores e livros (Admin/Bibliotecário)' }
      ]
    }] : []),
    {
      title: 'Informações Legais',
      icon: Shield,
      color: 'indigo',
      links: [
        { label: 'Termos e Condições', path: ROUTES.TERMOS_CONDICOES, description: 'Termos de utilização do site' },
        { label: 'Política de Privacidade', path: ROUTES.POLITICA_PRIVACIDADE, description: 'Como tratamos os seus dados pessoais' },
        { label: 'Política de Cookies', path: ROUTES.POLITICA_COOKIES, description: 'Informações sobre cookies utilizados' }
      ]
    }
  ];

  const getColorClasses = (color: string) => {
    const colors: { [key: string]: { bg: string; icon: string; border: string; hover: string } } = {
      blue: { bg: 'bg-blue-50 dark:bg-blue-900/10', icon: 'text-blue-600 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800', hover: 'hover:border-blue-400 dark:hover:border-blue-600' },
      green: { bg: 'bg-green-50 dark:bg-green-900/10', icon: 'text-green-600 dark:text-green-400', border: 'border-green-200 dark:border-green-800', hover: 'hover:border-green-400 dark:hover:border-green-600' },
      purple: { bg: 'bg-purple-50 dark:bg-purple-900/10', icon: 'text-purple-600 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800', hover: 'hover:border-purple-400 dark:hover:border-purple-600' },
      indigo: { bg: 'bg-indigo-50 dark:bg-indigo-900/10', icon: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800', hover: 'hover:border-indigo-400 dark:hover:border-indigo-600' },
      orange: { bg: 'bg-orange-50 dark:bg-orange-900/10', icon: 'text-orange-600 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-800', hover: 'hover:border-orange-400 dark:hover:border-orange-600' }
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-dark-bg dark:via-dark-bg-secondary dark:to-dark-bg py-12">
      <div className="container mx-auto px-4">
        <AppBreadcrumb
          items={[
            { label: t('common.home'), path: '/' },
            { label: t('footer.sitemap') }
          ]}
        />

        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-isla-primary to-isla-primary-dark rounded-2xl shadow-xl mb-6">
              <Map size={40} className="text-white" />
            </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-dark-text mb-4">
            Mapa do Site
          </h1>
          <p className="text-xl text-gray-600 dark:text-dark-text-secondary max-w-3xl mx-auto">
            Navegação completa de todas as páginas da Biblioteca do ISLA Gaia
          </p>
        </div>

        {/* Introduction */}
        <div className="bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-lg border border-gray-200 dark:border-dark-border p-8 mb-8">
          <div className="prose prose-lg dark:prose-invert max-w-none">
            <p className="text-lg text-gray-700 dark:text-dark-text-secondary leading-relaxed">
              Este mapa fornece uma visão geral de todas as páginas e funcionalidades disponíveis no site da Biblioteca do ISLA Gaia. Utilize-o para navegar rapidamente para a secção desejada.
            </p>
          </div>
        </div>

        {/* Site Structure */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {siteStructure.map((section, index) => {
            const Icon = section.icon;
            const colorClasses = getColorClasses(section.color);

            return (
              <div
                key={index}
                className={`bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-sm border-2 ${colorClasses.border} overflow-hidden hover:shadow-lg transition-all duration-300`}
              >
                {/* Section Header */}
                <div className={`${colorClasses.bg} border-b-2 ${colorClasses.border} px-6 py-4`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 ${colorClasses.bg} rounded-lg flex items-center justify-center border ${colorClasses.border}`}>
                      <Icon size={22} className={colorClasses.icon} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-dark-text">
                      {section.title}
                    </h2>
                  </div>
                </div>

                {/* Links */}
                <div className="p-6">
                  <ul className="space-y-4">
                    {section.links.map((link, linkIndex) => (
                      <li key={linkIndex}>
                        <Link
                          to={link.path}
                          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                          className={`block p-4 rounded-xl border-2 ${colorClasses.border} ${colorClasses.hover} bg-white dark:bg-dark-bg-tertiary transition-all duration-200 group`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="font-semibold text-gray-900 dark:text-dark-text group-hover:text-isla-primary dark:group-hover:text-isla-primary-light transition-colors mb-1">
                                {link.label}
                                {link.params !== undefined && (
                                  <span className="text-xs text-gray-500 dark:text-dark-text-muted ml-2 font-mono">
                                    {link.params}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                                {link.description}
                              </p>
                            </div>
                            <div className="ml-3 text-gray-400 dark:text-dark-text-muted group-hover:text-isla-primary dark:group-hover:text-isla-primary-light transition-colors">
                              →
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        {/* Additional Info */}
        <div className="bg-gradient-to-br from-isla-primary to-isla-primary-dark dark:from-isla-primary-dark dark:to-gray-900 rounded-2xl shadow-xl p-8 text-white border border-isla-primary/20 dark:border-gray-700">
          <div className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-4 text-white">Precisa de Ajuda?</h2>
            <p className="text-lg text-white/90 dark:text-gray-200 mb-6">
              Se não encontrou o que procura, visite a nossa página de ajuda ou contacte-nos diretamente.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                to={ROUTES.AJUDA}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center px-6 py-3 bg-white/30 dark:bg-white/15 rounded-xl hover:bg-white/40 dark:hover:bg-white/25 transition-all hover:scale-105 border border-white/20 dark:border-white/10 font-semibold"
              >
                <HelpCircle size={20} className="mr-2" />
                Central de Ajuda
              </Link>
              <a
                href={`mailto:${publicSettings.contact_email || 'biblioteca@islagaia.pt'}`}
                className="inline-flex items-center px-6 py-3 bg-white/30 dark:bg-white/15 rounded-xl hover:bg-white/40 dark:hover:bg-white/25 transition-all hover:scale-105 border border-white/20 dark:border-white/10 font-semibold"
              >
                <User size={20} className="mr-2" />
                Contactar Suporte
              </a>
            </div>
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

export default MapaSitePage;
