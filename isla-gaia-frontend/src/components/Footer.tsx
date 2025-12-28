import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Facebook, Instagram, Linkedin, Building2, GraduationCap, Award } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { ROUTES } from '../routes';

function getDate() {
  const today = new Date();
  return today.getFullYear();
}
export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const [publicSettings, setPublicSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/settings/public')
      .then(res => res.json())
      .then(data => setPublicSettings(data))
      .catch(err => console.error('Failed to load public settings:', err));
  }, []);

  return (
    <footer className="footer bg-gradient-to-br from-isla-primary to-isla-secondary dark:from-isla-secondary dark:via-[#3d1520] dark:to-isla-secondary text-white mt-16" role="contentinfo">
      <div className="container mx-auto px-4 py-12">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Institution Info */}
          <div className="text-center sm:text-left">
            <h3 className="text-xl font-bold mb-3 flex items-center justify-center sm:justify-start">
              <Building2 size={24} className="mr-2 text-isla-accent" />
              <span className="text-isla-accent">ISLA</span>
              <span className="ml-1">Gaia</span>
            </h3>
            <p className="text-white/90 text-sm font-medium mb-4 leading-relaxed">
              {t('footer.institution')}
            </p>
            <div className="space-y-2.5 text-sm">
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

          {/* Library Services */}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-bold mb-4 flex items-center justify-center sm:justify-start">
              <GraduationCap size={20} className="mr-2 text-isla-accent" />
              {t('footer.library')}
            </h3>
            <nav aria-label="Serviços da biblioteca">
              <ul className="space-y-2.5 text-sm">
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
          </div>

          {/* Institutional */}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-bold mb-4 flex items-center justify-center sm:justify-start">
              <Building2 size={20} className="mr-2 text-isla-accent" />
              {t('footer.institutional')}
            </h3>
            <nav aria-label="Links institucionais">
              <ul className="space-y-2.5 text-sm">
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
          </div>

          {/* Support & Social */}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-bold mb-4 flex items-center justify-center sm:justify-start">
              <Award size={20} className="mr-2 text-isla-accent" />
              {t('footer.support')}
            </h3>
            <nav aria-label="Informações de suporte">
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

            <div>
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
          </div>
        </div>

        <hr className="border-white/30 my-8" />

        {/* Bottom Section */}
        <div className="space-y-4">
          {/* Legal Links */}
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            <Link
              to={ROUTES.POLITICA_PRIVACIDADE}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors"
            >
              {t('footer.privacy')}
            </Link>
            <span className="text-white/40 hidden sm:inline">|</span>
            <Link
              to={ROUTES.TERMOS_CONDICOES}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors"
            >
              {t('footer.terms')}
            </Link>
            <span className="text-white/40 hidden sm:inline">|</span>
            <Link
              to={ROUTES.POLITICA_COOKIES}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors"
            >
              {t('footer.cookies')}
            </Link>
            <span className="text-white/40 hidden sm:inline">|</span>
            <a href="https://www.livroreclamacoes.pt/Inicio/" target="_blank" rel="noopener noreferrer" className="text-white/80 hover:text-isla-accent hover:underline transition-colors">{t('footer.complaintsBook')}</a>
            <span className="text-white/40 hidden sm:inline">|</span>
            <Link
              to={ROUTES.MAPA_SITE}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-white/80 hover:text-isla-accent hover:underline transition-colors"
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