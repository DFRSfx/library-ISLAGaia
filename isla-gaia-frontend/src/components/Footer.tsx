import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Facebook, Instagram, Linkedin, Building2, GraduationCap, Award, ChevronDown } from 'lucide-react';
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
        className="w-full flex items-center justify-between py-4 sm:py-0 sm:cursor-default sm:block text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-lg px-1 sm:px-0"
        aria-expanded={isOpen}
      >
        <h3 className="text-lg font-bold flex items-center text-white group-hover:text-white/90 transition-colors">
          <Icon size={20} className="mr-2 text-white/80" />
          {title}
        </h3>
        {/* Seta com animação de rotação suave */}
        <span className={`sm:hidden text-white/70 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDown size={20} />
        </span>
      </button>
      
      {/* Conteúdo: Escondido em mobile se fechado, sempre visível em desktop */}
      <div 
        className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out sm:block 
        ${isOpen ? 'max-h-96 opacity-100 mb-4' : 'max-h-0 opacity-0 sm:max-h-full sm:opacity-100 sm:mb-0'}`}
      >
        <div className="pt-2 sm:pt-4 pl-1 sm:pl-0">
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
    <footer 
      className="footer bg-gradient-to-br from-[#c7072c] to-[#5c202f] dark:from-[#5A1228] dark:to-[#2a0810] text-white mt-16 transition-colors duration-300" 
      role="contentinfo"
    >
      <div className="container mx-auto px-4 py-8 sm:py-12">
        
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0 sm:gap-8 mb-8">
          
          {/* Institution Info - Sempre visível */}
          <div className="text-center sm:text-left mb-8 sm:mb-0 border-b border-white/10 sm:border-0 pb-6 sm:pb-0">
            {/* LOGO BRANCO */}
            <div className="mb-5 flex items-center justify-center sm:justify-start">
                <img
                  src="/images/isla-gaia-logo-dark.svg"
                  alt="ISLA Gaia"
                  className="h-12 w-auto opacity-95 hover:opacity-100 transition-opacity"
                  width="107"
                  height="48"
                />
            </div>

            <p className="text-white/80 text-sm font-medium mb-6 leading-relaxed max-w-xs mx-auto sm:mx-0">
              {t('footer.institution')}
            </p>
            
            <div className="space-y-3 text-sm">
              <div className="flex items-start justify-center sm:justify-start group">
                <MapPin size={18} className="mr-3 mt-0.5 flex-shrink-0 text-white/70 group-hover:text-white transition-colors" aria-hidden="true" />
                <span className="text-white/90">{publicSettings.contact_address || publicSettings.contact_city || 'Vila Nova de Gaia, Portugal'}</span>
              </div>
              <div className="flex items-center justify-center sm:justify-start group">
                <Phone size={18} className="mr-3 flex-shrink-0 text-white/70 group-hover:text-white transition-colors" aria-hidden="true" />
                <a href={`tel:${(publicSettings.contact_phone || '').replace(/\s/g, '')}`} className="hover:text-white hover:underline transition-colors text-white/90">
                  {publicSettings.contact_phone || '+351 22 377 29 80'}
                </a>
              </div>
              <div className="flex items-center justify-center sm:justify-start group">
                <Mail size={18} className="mr-3 flex-shrink-0 text-white/70 group-hover:text-white transition-colors" aria-hidden="true" />
                <a href={`mailto:${publicSettings.contact_email || 'info@islagaia.pt'}`} className="hover:text-white hover:underline transition-colors break-all text-white/90">
                  {publicSettings.contact_email || 'info@islagaia.pt'}
                </a>
              </div>
            </div>
          </div>

          {/* Library Services */}
          <FooterSection title={t('footer.library')} icon={GraduationCap}>
            <nav aria-label="Serviços da biblioteca">
              <ul className="space-y-3 text-sm text-center sm:text-left">
                <li>
                  <Link
                    to={ROUTES.CATALOGO}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline"
                  >
                    {t('footer.digitalCatalog')}
                  </Link>
                </li>
                <li><a href="#" className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline">{t('footer.homeLoans')}</a></li>
                <li><a href="#" className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline">{t('footer.electronicResources')}</a></li>
                <li><a href="#" className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline">{t('footer.researchSupport')}</a></li>
                <li><a href="#" className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline">{t('footer.userTraining')}</a></li>
              </ul>
            </nav>
          </FooterSection>

          {/* Institutional */}
          <FooterSection title={t('footer.institutional')} icon={Building2}>
            <nav aria-label="Links institucionais">
              <ul className="space-y-3 text-sm text-center sm:text-left">
                <li><a href="https://www.islagaia.pt" target="_blank" rel="noopener noreferrer" className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline">{t('footer.officialSite')}</a></li>
                <li><a href="https://www.islagaia.pt/pt/instituto" className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline">{t('footer.aboutIsla')}</a></li>
                <li><a href="https://www.islagaia.pt/pt/ensino" className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline">{t('footer.coursesPrograms')}</a></li>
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
                    className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline"
                  >
                    {t('footer.librarySchedule')}
                  </Link>
                </li>
              </ul>
            </nav>
          </FooterSection>

          {/* Support & Social */}
          <FooterSection title={t('footer.support')} icon={Award}>
            <nav aria-label="Informações de suporte" className="text-center sm:text-left">
              <ul className="space-y-3 text-sm mb-8">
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
                    className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline"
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
                    className="text-white/80 hover:text-white hover:translate-x-1 transition-all inline-block focus:outline-none focus:underline"
                  >
                    {t('footer.contacts')}
                  </Link>
                </li>
              </ul>
            </nav>

            <div className="text-center sm:text-left mt-6 sm:mt-0 pt-4 sm:pt-0 border-t border-white/10 sm:border-0">
              <h4 className="font-bold mb-4 text-xs uppercase tracking-wider text-white/70">{t('footer.followUs')}</h4>
              <div className="flex space-x-3 justify-center sm:justify-start">
                {publicSettings.social_facebook && (
                  <a
                    href={publicSettings.social_facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white/10 hover:bg-white text-white hover:text-[#5c202f] transition-all p-2.5 rounded-full hover:shadow-lg hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-white"
                    aria-label="Facebook do ISLA Gaia"
                  >
                    <Facebook size={20} />
                  </a>
                )}
                {publicSettings.social_instagram && (
                  <a
                    href={publicSettings.social_instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white/10 hover:bg-white text-white hover:text-[#5c202f] transition-all p-2.5 rounded-full hover:shadow-lg hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-white"
                    aria-label="Instagram do ISLA Gaia"
                  >
                    <Instagram size={20} />
                  </a>
                )}
                {publicSettings.social_linkedin && (
                  <a
                    href={publicSettings.social_linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white/10 hover:bg-white text-white hover:text-[#5c202f] transition-all p-2.5 rounded-full hover:shadow-lg hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-white"
                    aria-label="LinkedIn do ISLA Gaia"
                  >
                    <Linkedin size={20} />
                  </a>
                )}
              </div>
            </div>
          </FooterSection>
        </div>

        <hr className="border-white/20 my-8" />

        {/* Bottom Section */}
        <div className="space-y-6">
          {/* Legal Links */}
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs sm:text-sm">
            <Link
              to={ROUTES.POLITICA_PRIVACIDADE}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-white transition-colors cursor-pointer font-medium focus:outline-none focus:underline"
            >
              {t('footer.privacy')}
            </Link>
            <span className="text-white/40">|</span>
            <Link
              to={ROUTES.TERMOS_CONDICOES}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-white transition-colors cursor-pointer font-medium focus:outline-none focus:underline"
            >
              {t('footer.terms')}
            </Link>
            <span className="text-white/40">|</span>
            <Link
              to={ROUTES.POLITICA_COOKIES}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-white transition-colors cursor-pointer font-medium focus:outline-none focus:underline"
            >
              {t('footer.cookies')}
            </Link>
            <span className="text-white/40">|</span>
            <a 
              href="https://www.livroreclamacoes.pt/Inicio/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white/80 hover:text-white transition-colors cursor-pointer font-medium focus:outline-none focus:underline"
            >
              {t('footer.complaintsBook')}
            </a>
            <span className="text-white/40">|</span>
            <Link
              to={ROUTES.MAPA_SITE}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-white transition-colors cursor-pointer font-medium focus:outline-none focus:underline"
            >
              {t('footer.sitemap')}
            </Link>
          </div>

          {/* Copyright */}
          <div className="text-center">
            <p className="text-sm text-white/80">
              &copy; {getDate()} <span className="font-bold text-white">ISLA Gaia</span> - {t('footer.institution')}
            </p>
            <p className="text-xs text-white/60 mt-2">
              {t('footer.rights')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};