import React from 'react';
import { Mail, Phone, MapPin, Facebook, Instagram, Linkedin } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

function getDate() {
  const today = new Date();
  return today.getFullYear();
}
export const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="footer bg-gradient-to-br from-isla-primary to-isla-secondary text-white mt-12" role="contentinfo">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {/* Institution Info */}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-semibold mb-4">
              <span className="text-isla-accent font-bold">ISLA</span> Gaia
            </h3>
            <p className="text-white/80 text-sm mb-4">
              Instituto Politécnico de Gestão e Tecnologia
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-center sm:justify-start">
                <MapPin size={16} className="mr-2 flex-shrink-0 text-isla-accent" aria-hidden="true" />
                <span>Vila Nova de Gaia, Portugal</span>
              </div>
              <div className="flex items-center justify-center sm:justify-start">
                <Phone size={16} className="mr-2 flex-shrink-0 text-isla-accent" aria-hidden="true" />
                <a href="tel:+351223456789" className="hover:text-isla-accent transition-colors">
                  +351 223 456 789
                </a>
              </div>
              <div className="flex items-center justify-center sm:justify-start">
                <Mail size={16} className="mr-2 flex-shrink-0 text-isla-accent" aria-hidden="true" />
                <a href="mailto:biblioteca@islagaia.pt" className="hover:text-isla-accent transition-colors break-all">
                  biblioteca@islagaia.pt
                </a>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-semibold mb-4">Links Rápidos</h3>
            <nav aria-label="Links rápidos do rodapé">
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Sobre a Biblioteca</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Horários de Funcionamento</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Regulamento</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">FAQ</a></li>
              </ul>
            </nav>
          </div>

          {/* Services */}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-semibold mb-4">Serviços</h3>
            <nav aria-label="Serviços da biblioteca">
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Empréstimo Domiciliário</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Empréstimo Interbibliotecas</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Apoio à Investigação</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Formação de Utilizadores</a></li>
              </ul>
            </nav>
          </div>

          {/* Accessibility & Social */}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-semibold mb-4">Acessibilidade</h3>
            <nav aria-label="Informações de acessibilidade">
              <ul className="space-y-2 text-sm mb-4">
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Declaração de Acessibilidade</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Tutorial de Acessibilidade</a></li>
                <li><a href="#" className="hover:text-isla-accent transition-colors inline-block">Contacto para Suporte</a></li>
              </ul>
            </nav>

            <div>
              <h4 className="font-medium mb-2">Redes Sociais</h4>
              <div className="flex space-x-3 justify-center sm:justify-start">
                <a
                  href="#"
                  className="text-white/80 hover:text-isla-accent transition-colors p-2 rounded-full hover:bg-white/10"
                  aria-label="Facebook do ISLA Gaia"
                >
                  <Facebook size={20} />
                </a>
                <a
                  href="#"
                  className="text-white/80 hover:text-isla-accent transition-colors p-2 rounded-full hover:bg-white/10"
                  aria-label="Instagram do ISLA Gaia"
                >
                  <Instagram size={20} />
                </a>
                <a
                  href="#"
                  className="text-white/80 hover:text-isla-accent transition-colors p-2 rounded-full hover:bg-white/10"
                  aria-label="LinkedIn do ISLA Gaia"
                >
                  <Linkedin size={20} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-white/20 my-6" />

        <div className="flex flex-col md:flex-row justify-between items-center text-sm text-white/80">
          <p>&copy; {getDate()} ISLA Gaia. {t('footer.rights')}.</p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2 md:mt-0">
            <a href="#" className="hover:text-isla-accent transition-colors">{t('footer.privacy')}</a>
            <a href="#" className="hover:text-isla-accent transition-colors">{t('footer.terms')}</a>
            <a href="#" className="hover:text-isla-accent transition-colors">{t('footer.cookies')}</a>
            <a href="https://www.livroreclamacoes.pt/Inicio/" target="_blank" rel="noopener noreferrer" className="hover:text-isla-accent transition-colors">{t('footer.complaintsBook')}</a>
            <a href="#" className="hover:text-isla-accent transition-colors">{t('footer.sitemap')}</a>
          </div>
        </div>
      </div>
    </footer>
  );
};