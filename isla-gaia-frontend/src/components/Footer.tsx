import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Facebook, Instagram, Linkedin, Building2, GraduationCap, Award, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { usePublicSettings } from '../hooks/usePublicSettings';
import { ROUTES } from '../routes';

function getDate() {
  const today = new Date();
  return today.getFullYear();
}

// Componente auxiliar para secções colapsáveis em mobile
const FooterSection = ({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-white/10 last:border-0 sm:border-0">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-4 sm:py-0 sm:cursor-default sm:block text-left group"
      >
        <h3 className="text-lg font-bold flex items-center text-white group-hover:text-isla-accent sm:group-hover:text-white transition-colors">
          <Icon size={20} className="mr-2 text-isla-accent" />
          {title}
        </h3>
        {/* Seta só aparece em mobile */}
        <span className="sm:hidden text-isla-accent">
          {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </span>
      </button>
      
      {/* Conteúdo: Escondido em mobile se fechado, sempre visível em desktop */}
      <div className={`overflow-hidden transition-all duration-300 ease-in-out sm:block ${isOpen ? 'max-h-96 opacity-100 mb-4' : 'max-h-0 opacity-0 sm:max-h-full sm:opacity-100 sm:mb-0'}`}>
        <div className="pt-2 sm:pt-4">
          {children}
        </div>
      </div>
    </div>
  );
};

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const { settings: publicSettings } = usePublicSettings();

  return (
    <footer className="footer bg-gradient-to-br from-isla-primary to-isla-secondary dark:from-isla-secondary dark:via-[#3d1520] dark:to-isla-secondary text-white mt-16" role="contentinfo">
      <div className="container mx-auto px-4 py-8 sm:py-12">
        
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0 sm:gap-8 mb-8">
          
          {/* Institution Info - Sempre visível (sem acordeão) */}
          <div className="text-center sm:text-left mb-6 sm:mb-0 border-b border-white/10 sm:border-0 pb-6 sm:pb-0">
            {/* LOGO REPLACEMENT START */}
            <div className="mb-4 flex items-center justify-center sm:justify-start">
              <div className="bg-white p-3 rounded-lg inline-block shadow-lg">
                <img 
                  src="/images/isla-gaia-logo.svg" 
                  alt="ISLA Gaia" 
                  className="h-10 w-auto"
                />
              </div>
            </div>
            {/* LOGO REPLACEMENT END */}

            <p className="text-white/90 text-sm font-medium mb-4 leading-relaxed">
              {t('footer.institution')}
            </p>
            <div className="space-y-3 text-sm">
              <div className="flex items-start justify-center sm:justify-start">
                <MapPin size={16} className="mr-2 mt-0.5 flex-shrink-0 text-isla-accent" aria-hidden="true" />
                <span className="text-white/90">{publicSettings.contact_address || publicSettings.contact_city || 'Vila Nova de Gaia, Portugal'}</span>
              </div>
              <div className="flex items-center justify-center sm:justify-start">
                <Phone size={16} className="mr-2 flex-shrink-0 text-isla-accent" aria-hidden="true" />
                <a href={`tel:${(publicSettings.contact_phone || '').replace(/\s/g, '')}`} className="hover:text-isla-accent transition-colors text-white/90">
                  {publicSettings.contact_phone || '+351 22 377 29 80'}
                </a>
              </div>
              <div className="flex items-center justify-center sm:justify-start">
                <Mail size={16} className="mr-2 flex-shrink-0 text-isla-accent" aria-hidden="true" />
                <a href={`mailto:${publicSettings.contact_email || 'info@islagaia.pt'}`} className="hover:text-isla-accent transition-colors break-all text-white/90">
                  {publicSettings.contact_email || 'info@islagaia.pt'}
                </a>
              </div>
            </div>
          </div>

          {/* Library Services - Accordion on Mobile */}
          <FooterSection title={t('footer.library')} icon={GraduationCap}>
            <nav aria-label="Serviços da biblioteca">
              <ul className="space-y-2.5 text-sm text-center sm:text-left">
                <li>
                  <Link
                    to={ROUTES.CATALOGO}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block"
                  >
                    {t('footer.digitalCatalog')}
                  </Link>
                </li>
                <li><a href="#" className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block">{t('footer.homeLoans')}</a></li>
                <li><a href="#" className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block">{t('footer.electronicResources')}</a></li>
                <li><a href="#" className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block">{t('footer.researchSupport')}</a></li>
                <li><a href="#" className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block">{t('footer.userTraining')}</a></li>
              </ul>
            </nav>
          </FooterSection>

          {/* Institutional - Accordion on Mobile */}
          <FooterSection title={t('footer.institutional')} icon={Building2}>
            <nav aria-label="Links institucionais">
              <ul className="space-y-2.5 text-sm text-center sm:text-left">
                <li><a href="https://www.islagaia.pt" target="_blank" rel="noopener noreferrer" className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block">{t('footer.officialSite')}</a></li>
                <li><a href="https://www.islagaia.pt/pt/instituto" className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block">{t('footer.aboutIsla')}</a></li>
                <li><a href="https://www.islagaia.pt/pt/ensino" className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block">{t('footer.coursesPrograms')}</a></li>
                <li>
                  <Link
                    to="/ajuda#contacto"
                    onClick={() => {
                      setTimeout(() => {
                        const element = document.getElementById('contacto');
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }, 100);
                    }}
                    className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block"
                  >
                    {t('footer.librarySchedule')}
                  </Link>
                </li>
              </ul>
            </nav>
          </FooterSection>

          {/* Support & Social - Accordion on Mobile */}
          <FooterSection title={t('footer.support')} icon={Award}>
            <nav aria-label="Informações de suporte" className="text-center sm:text-left">
              <ul className="space-y-2.5 text-sm mb-6">
                <li>
                  <Link
                    to="/ajuda#faq"
                    onClick={() => {
                      setTimeout(() => {
                        const element = document.getElementById('faq');
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }, 100);
                    }}
                    className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block"
                  >
                    {t('footer.helpFaq')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/ajuda#contacto"
                    onClick={() => {
                      setTimeout(() => {
                        const element = document.getElementById('contacto');
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }, 100);
                    }}
                    className="text-white/90 hover:text-isla-accent hover:underline transition-all inline-block"
                  >
                    {t('footer.contacts')}
                  </Link>
                </li>
              </ul>
            </nav>

            <div className="text-center sm:text-left mt-6 sm:mt-0">
              <h4 className="font-semibold mb-3 text-sm uppercase tracking-wide">{t('footer.followUs')}</h4>
              <div className="flex space-x-3 justify-center sm:justify-start">
                {publicSettings.social_facebook && (
                  <a
                    href={publicSettings.social_facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/90 hover:text-isla-accent hover:scale-110 transition-all p-2 rounded-lg hover:bg-white/10"
                    aria-label="Facebook do ISLA Gaia"
                  >
                    <Facebook size={22} />
                  </a>
                )}
                {publicSettings.social_instagram && (
                  <a
                    href={publicSettings.social_instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/90 hover:text-isla-accent hover:scale-110 transition-all p-2 rounded-lg hover:bg-white/10"
                    aria-label="Instagram do ISLA Gaia"
                  >
                    <Instagram size={22} />
                  </a>
                )}
                {publicSettings.social_linkedin && (
                  <a
                    href={publicSettings.social_linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/90 hover:text-isla-accent hover:scale-110 transition-all p-2 rounded-lg hover:bg-white/10"
                    aria-label="LinkedIn do ISLA Gaia"
                  >
                    <Linkedin size={22} />
                  </a>
                )}
              </div>
            </div>
          </FooterSection>
        </div>

        <hr className="border-white/30 my-8" />

        {/* Bottom Section */}
        <div className="space-y-4">
          {/* Legal Links with Hover/Cursor pointer added */}
          <div className="flex flex-wrap justify-center gap-x-4 sm:gap-x-6 gap-y-2 text-xs sm:text-sm">
            <Link
              to={ROUTES.POLITICA_PRIVACIDADE}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors cursor-pointer"
            >
              {t('footer.privacy')}
            </Link>
            <span className="text-white/40">|</span>
            <Link
              to={ROUTES.TERMOS_CONDICOES}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors cursor-pointer"
            >
              {t('footer.terms')}
            </Link>
            <span className="text-white/40">|</span>
            <Link
              to={ROUTES.POLITICA_COOKIES}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors cursor-pointer"
            >
              {t('footer.cookies')}
            </Link>
            <span className="text-white/40">|</span>
            <a 
              href="https://www.livroreclamacoes.pt/Inicio/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors cursor-pointer"
            >
              {t('footer.complaintsBook')}
            </a>
            <span className="text-white/40">|</span>
            <Link
              to={ROUTES.MAPA_SITE}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors cursor-pointer"
            >
              {t('footer.sitemap')}
            </Link>
          </div>

          {/* Copyright */}
          <div className="text-center">
            <p className="text-sm text-white/70">
              &copy; {getDate()} <span className="font-semibold text-white/90">ISLA Gaia</span> - {t('footer.institution')}
            </p>
            <p className="text-xs text-white/60 mt-1">
              {t('footer.rights')}
            </p>
          </div>

          {/* Institutional Info */}
          <div className="text-center text-xs text-white/60 pt-2 border-t border-white/10">
            <p>{t('footer.systemInfo')}</p>
          </div>
        </div>
      </div>
    </footer>
  );
};