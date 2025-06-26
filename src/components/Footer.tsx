import React from 'react';
import { Mail, Phone, MapPin, Facebook, Instagram, Linkedin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="footer bg-isla-blue text-white mt-12" role="contentinfo">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Institution Info */}
          <div>
            <h3 className="text-lg font-semibold mb-4">ISLA Gaia</h3>
            <p className="text-isla-light text-sm mb-4">
              Instituto Politécnico de Gestão e Tecnologia
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center">
                <MapPin size={16} className="mr-2 flex-shrink-0" aria-hidden="true" />
                <span>Vila Nova de Gaia, Portugal</span>
              </div>
              <div className="flex items-center">
                <Phone size={16} className="mr-2 flex-shrink-0" aria-hidden="true" />
                <a href="tel:+351223456789" className="hover:text-isla-gold">
                  +351 223 456 789
                </a>
              </div>
              <div className="flex items-center">
                <Mail size={16} className="mr-2 flex-shrink-0" aria-hidden="true" />
                <a href="mailto:biblioteca@islagaia.pt" className="hover:text-isla-gold">
                  biblioteca@islagaia.pt
                </a>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Links Rápidos</h3>
            <nav aria-label="Links rápidos do rodapé">
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-isla-gold">Sobre a Biblioteca</a></li>
                <li><a href="#" className="hover:text-isla-gold">Horários de Funcionamento</a></li>
                <li><a href="#" className="hover:text-isla-gold">Regulamento</a></li>
                <li><a href="#" className="hover:text-isla-gold">FAQ</a></li>
              </ul>
            </nav>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Serviços</h3>
            <nav aria-label="Serviços da biblioteca">
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-isla-gold">Empréstimo Domiciliário</a></li>
                <li><a href="#" className="hover:text-isla-gold">Empréstimo Interbibliotecas</a></li>
                <li><a href="#" className="hover:text-isla-gold">Apoio à Investigação</a></li>
                <li><a href="#" className="hover:text-isla-gold">Formação de Utilizadores</a></li>
              </ul>
            </nav>
          </div>

          {/* Accessibility & Social */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Acessibilidade</h3>
            <nav aria-label="Informações de acessibilidade">
              <ul className="space-y-2 text-sm mb-4">
                <li><a href="#" className="hover:text-isla-gold">Declaração de Acessibilidade</a></li>
                <li><a href="#" className="hover:text-isla-gold">Tutorial de Acessibilidade</a></li>
                <li><a href="#" className="hover:text-isla-gold">Contacto para Suporte</a></li>
              </ul>
            </nav>

            <div>
              <h4 className="font-medium mb-2">Redes Sociais</h4>
              <div className="flex space-x-3">
                <a 
                  href="#" 
                  className="text-isla-light hover:text-isla-gold"
                  aria-label="Facebook do ISLA Gaia"
                >
                  <Facebook size={20} />
                </a>
                <a 
                  href="#" 
                  className="text-isla-light hover:text-isla-gold"
                  aria-label="Instagram do ISLA Gaia"
                >
                  <Instagram size={20} />
                </a>
                <a 
                  href="#" 
                  className="text-isla-light hover:text-isla-gold"
                  aria-label="LinkedIn do ISLA Gaia"
                >
                  <Linkedin size={20} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-isla-secondary my-6" />

        <div className="flex flex-col md:flex-row justify-between items-center text-sm text-isla-light">
          <p>&copy; 2024 ISLA Gaia. Todos os direitos reservados.</p>
          <div className="flex space-x-4 mt-2 md:mt-0">
            <a href="#" className="hover:text-isla-gold">Política de Privacidade</a>
            <a href="#" className="hover:text-isla-gold">Mapa do Site</a>
          </div>
        </div>
      </div>
    </footer>
  );
};