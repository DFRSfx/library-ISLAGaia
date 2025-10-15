import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'pt' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    // Check for saved language preference or default to Portuguese
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('language') as Language;
      return saved || 'pt';
    }
    return 'pt';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', language);
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

// Translations object
const translations: Record<Language, Record<string, string>> = {
  pt: {
    // Header
    'header.title': 'Biblioteca Digital',
    'header.search.placeholder': 'Pesquisar livros, artigos, teses...',
    'header.search.label': 'Pesquisar no catálogo da biblioteca',
    'header.search.execute': 'Executar pesquisa',
    'header.login': 'Entrar',
    'header.logout': 'Fazer logout',
    'header.profile': 'Ver perfil',
    'header.admin': 'Aceder ao painel de administração',
    'header.home': 'Página inicial',

    // Navigation
    'nav.catalog': 'Catálogo',
    'nav.management': 'Gestão e Economia',
    'nav.technology': 'Tecnologia e Multimédia',
    'nav.tourism': 'Turismo e Hotelaria',
    'nav.communication': 'Comunicação',
    'nav.databases': 'Bases de Dados',
    'nav.help': 'Ajuda',

    // Areas
    'area.management': 'Gestão e Economia',
    'area.technology': 'Tecnologia e Multimédia',
    'area.tourism': 'Turismo e Hotelaria',
    'area.communication': 'Comunicação',
    'area.general': 'Geral',

    // Search Filters
    'filters.title': 'Filtros de Pesquisa',
    'filters.area': 'Área de Conhecimento',
    'filters.type': 'Tipo de Recurso',
    'filters.availability': 'Disponibilidade',
    'filters.language': 'Idioma',
    'filters.year': 'Ano de Publicação',
    'filters.clear': 'Limpar Filtros',
    'filters.all': 'Todos',

    // Resource Types
    'type.book': 'Livro',
    'type.article': 'Artigo',
    'type.thesis': 'Tese',
    'type.ebook': 'E-book',
    'type.document': 'Documento',

    // Availability
    'availability.available': 'Disponível',
    'availability.borrowed': 'Emprestado',
    'availability.digital': 'Só Digital',
    'availability.reserved': 'Reservado',

    // Languages
    'language.portuguese': 'Português',
    'language.english': 'Inglês',
    'language.spanish': 'Espanhol',
    'language.french': 'Francês',

    // Search Results
    'results.found': 'resultados encontrados',
    'results.loading': 'A carregar...',
    'results.noResults': 'Nenhum resultado encontrado',
    'results.tryAgain': 'Tente ajustar os filtros ou usar termos diferentes',
    'results.sortBy': 'Ordenar por',
    'results.relevance': 'Relevância',
    'results.title': 'Título',
    'results.author': 'Autor',
    'results.year': 'Ano',
    'results.generalCatalog': 'Catálogo Geral',
    'results.resources': 'recursos',
    'results.of': 'de',
    'results.sortChanged': 'Ordenação alterada para',
    'results.viewModeChanged': 'Modo de visualização alterado para',
    'results.grid': 'grade',
    'results.list': 'lista',

    // User Profile
    'profile.title': 'Perfil do Utilizador',
    'profile.name': 'Nome',
    'profile.email': 'Email',
    'profile.type': 'Tipo',
    'profile.loans': 'Empréstimos Ativos',
    'profile.reservations': 'Reservas',

    // Login Modal
    'login.title': 'Entrar na Biblioteca',
    'login.registerTitle': 'Criar Conta',
    'login.email': 'Email',
    'login.password': 'Palavra-passe',
    'login.confirmPassword': 'Confirmar Palavra-passe',
    'login.firstName': 'Nome',
    'login.lastName': 'Apelido',
    'login.studentNumber': 'Número de Estudante',
    'login.course': 'Curso',
    'login.rememberMe': 'Lembrar-me',
    'login.forgotPassword': 'Esqueceu a palavra-passe?',
    'login.submit': 'Entrar',
    'login.createAccount': 'Criar Conta',
    'login.cancel': 'Cancelar',
    'login.close': 'Fechar modal',
    'login.hasAccount': 'Já tem conta? Faça login',
    'login.noAccount': 'Não tem conta? Crie uma nova',
    'login.agreeToTerms': 'Aceito os',
    'login.terms': 'termos e condições',
    'login.and': 'e a',
    'login.privacy': 'política de privacidade',
    'login.showPassword': 'Mostrar palavra-passe',
    'login.hidePassword': 'Ocultar palavra-passe',
    'login.showConfirmPassword': 'Mostrar confirmação',
    'login.hideConfirmPassword': 'Ocultar confirmação',
    'login.passwordMismatch': 'As palavras-passe não coincidem',
    'login.passwordTooShort': 'A palavra-passe deve ter pelo menos 6 caracteres',
    'login.mustAgreeTerms': 'Deve aceitar os termos e condições',
    'login.success': 'Login realizado com sucesso',
    'login.registerSuccess': 'Conta criada com sucesso! Faça login para continuar.',
    'login.error': 'Erro ao fazer login. Tente novamente.',
    'login.registerError': 'Erro ao criar conta. Tente novamente.',
    'login.emailPlaceholder': 'seu.email@exemplo.com',
    'login.firstNamePlaceholder': 'João',
    'login.lastNamePlaceholder': 'Silva',
    'login.studentNumberPlaceholder': '2024001',
    'login.coursePlaceholder': 'Gestão de Empresas',
    'login.emailStudentPlaceholder': 'joao.silva@student.islagaia.pt',

    // Admin Panel
    'admin.title': 'Painel de Administração',
    'admin.users': 'Utilizadores',
    'admin.books': 'Livros',
    'admin.loans': 'Empréstimos',
    'admin.reservations': 'Reservas',

    // Help Page
    'help.title': 'Tutorial e Suporte',
    'help.howToUse': 'Como Usar a Biblioteca',
    'help.features': 'Funcionalidades',
    'help.needHelp': 'Precisa de Mais Ajuda?',
    'help.contactEmail': 'Contactar por Email',
    'help.contactPhone': 'Contactar por Telefone',

    // Footer
    'footer.contact': 'Contacto',
    'footer.phone': 'Telefone',
    'footer.email': 'Email',
    'footer.address': 'Morada',
    'footer.schedule': 'Horário',
    'footer.rights': 'Todos os direitos reservados',
    'footer.privacy': 'Política de Privacidade',
    'footer.terms': 'Termos e Condições',
    'footer.cookies': 'Política de Cookies',
    'footer.complaintsBook': 'Livro de Reclamações',
    'footer.sitemap': 'Mapa do Site',

    // Accessibility
    'accessibility.darkMode': 'Modo escuro',
    'accessibility.darkModeActive': 'Modo escuro ativado',
    'accessibility.lightModeActive': 'Modo claro ativado',
    'accessibility.toggleDarkMode': 'Alternar modo escuro/claro',
    'accessibility.activateLightMode': 'Ativar modo claro',
    'accessibility.activateDarkMode': 'Ativar modo escuro',
    'accessibility.light': 'Claro',
    'accessibility.dark': 'Escuro',
    'accessibility.controls': 'Controlos de acessibilidade',
    'accessibility.increaseFontSize': 'Aumentar tamanho da fonte',
    'accessibility.decreaseFontSize': 'Diminuir tamanho da fonte',
    'accessibility.resetFontSize': 'Restaurar tamanho da fonte',

    // Common
    'common.loading': 'A carregar...',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.delete': 'Eliminar',
    'common.edit': 'Editar',
    'common.add': 'Adicionar',
    'common.close': 'Fechar',
    'common.search': 'Pesquisar',
    'common.yes': 'Sim',
    'common.no': 'Não',
    'common.home': 'Início',
    'common.available': 'Disponível',
    'common.borrowed': 'Emprestado',
    'common.reserved': 'Reservado',
    'common.digitalOnly': 'Só Digital',
    'common.authors': 'Autores',
    'common.year': 'Ano',
    'common.area': 'Área',
    'common.language': 'Idioma',
    'common.summary': 'Resumo',
    'common.noSummary': 'Resumo não disponível',
    'common.library': 'Biblioteca',
    'common.physical': 'Físico',

    // Actions
    'action.addToFavorites': 'Adicionar aos favoritos',
    'action.share': 'Partilhar',
    'action.cite': 'Citar',
    'action.download': 'Descarregar',
    'action.downloadPDF': 'Descarregar em PDF',
    'action.previousPage': 'Página anterior',
    'action.nextPage': 'Próxima página',
    'action.page': 'Página',

    // Messages
    'message.loginSuccess': 'Login realizado com sucesso',
    'message.logoutSuccess': 'Logout realizado com sucesso',
    'message.error': 'Ocorreu um erro',
    'message.saved': 'Guardado com sucesso',

    // Help Page - Tutorial and Support
    'help.step1': 'Utilize a barra de pesquisa para encontrar recursos',
    'help.step2': 'Aplique filtros para refinar os resultados',
    'help.step3': 'Navegue pelas diferentes áreas de conhecimento',
    'help.step4': 'Aceda às bases de dados especializadas',
    'help.step5': 'Faça login para gerir os seus empréstimos',
    'help.feature1': 'Pesquisa avançada com filtros',
    'help.feature2': 'Modo escuro disponível',
    'help.feature3': 'Interface responsiva para todos os dispositivos',
    'help.feature4': 'Acessibilidade otimizada',
    'help.feature5': 'Download de recursos digitais',
    'help.needHelpDescription': 'A nossa equipa está disponível para o ajudar com qualquer questão sobre a biblioteca digital.',
    'help.phoneDisclaimer': 'Custo de chamada para a rede fixa nacional',
  },
  en: {
    // Header
    'header.title': 'Digital Library',
    'header.search.placeholder': 'Search books, articles, theses...',
    'header.search.label': 'Search the library catalog',
    'header.search.execute': 'Execute search',
    'header.login': 'Login',
    'header.logout': 'Logout',
    'header.profile': 'View profile',
    'header.admin': 'Access admin panel',
    'header.home': 'Home page',

    // Navigation
    'nav.catalog': 'Catalog',
    'nav.management': 'Management and Economics',
    'nav.technology': 'Technology and Multimedia',
    'nav.tourism': 'Tourism and Hospitality',
    'nav.communication': 'Communication',
    'nav.databases': 'Databases',
    'nav.help': 'Help',

    // Areas
    'area.management': 'Management and Economics',
    'area.technology': 'Technology and Multimedia',
    'area.tourism': 'Tourism and Hospitality',
    'area.communication': 'Communication',
    'area.general': 'General',

    // Search Filters
    'filters.title': 'Search Filters',
    'filters.area': 'Knowledge Area',
    'filters.type': 'Resource Type',
    'filters.availability': 'Availability',
    'filters.language': 'Language',
    'filters.year': 'Publication Year',
    'filters.clear': 'Clear Filters',
    'filters.all': 'All',

    // Resource Types
    'type.book': 'Book',
    'type.article': 'Article',
    'type.thesis': 'Thesis',
    'type.ebook': 'E-book',
    'type.document': 'Document',

    // Availability
    'availability.available': 'Available',
    'availability.borrowed': 'Borrowed',
    'availability.digital': 'Digital Only',
    'availability.reserved': 'Reserved',

    // Languages
    'language.portuguese': 'Portuguese',
    'language.english': 'English',
    'language.spanish': 'Spanish',
    'language.french': 'French',

    // Search Results
    'results.found': 'results found',
    'results.loading': 'Loading...',
    'results.noResults': 'No results found',
    'results.tryAgain': 'Try adjusting the filters or using different terms',
    'results.sortBy': 'Sort by',
    'results.relevance': 'Relevance',
    'results.title': 'Title',
    'results.author': 'Author',
    'results.year': 'Year',
    'results.generalCatalog': 'General Catalog',
    'results.resources': 'resources',
    'results.of': 'of',
    'results.sortChanged': 'Sorting changed to',
    'results.viewModeChanged': 'View mode changed to',
    'results.grid': 'grid',
    'results.list': 'list',

    // User Profile
    'profile.title': 'User Profile',
    'profile.name': 'Name',
    'profile.email': 'Email',
    'profile.type': 'Type',
    'profile.loans': 'Active Loans',
    'profile.reservations': 'Reservations',

    // Login Modal
    'login.title': 'Login to Library',
    'login.registerTitle': 'Create Account',
    'login.email': 'Email',
    'login.password': 'Password',
    'login.confirmPassword': 'Confirm Password',
    'login.firstName': 'First Name',
    'login.lastName': 'Last Name',
    'login.studentNumber': 'Student Number',
    'login.course': 'Course',
    'login.rememberMe': 'Remember me',
    'login.forgotPassword': 'Forgot password?',
    'login.submit': 'Login',
    'login.createAccount': 'Create Account',
    'login.cancel': 'Cancel',
    'login.close': 'Close modal',
    'login.hasAccount': 'Already have an account? Login',
    'login.noAccount': "Don't have an account? Create one",
    'login.agreeToTerms': 'I agree to the',
    'login.terms': 'terms and conditions',
    'login.and': 'and',
    'login.privacy': 'privacy policy',
    'login.showPassword': 'Show password',
    'login.hidePassword': 'Hide password',
    'login.showConfirmPassword': 'Show confirmation',
    'login.hideConfirmPassword': 'Hide confirmation',
    'login.passwordMismatch': 'Passwords do not match',
    'login.passwordTooShort': 'Password must be at least 6 characters',
    'login.mustAgreeTerms': 'You must agree to the terms and conditions',
    'login.success': 'Login successful',
    'login.registerSuccess': 'Account created successfully! Please login to continue.',
    'login.error': 'Error logging in. Please try again.',
    'login.registerError': 'Error creating account. Please try again.',
    'login.emailPlaceholder': 'your.email@example.com',
    'login.firstNamePlaceholder': 'John',
    'login.lastNamePlaceholder': 'Smith',
    'login.studentNumberPlaceholder': '2024001',
    'login.coursePlaceholder': 'Business Management',
    'login.emailStudentPlaceholder': 'john.smith@student.islagaia.pt',

    // Admin Panel
    'admin.title': 'Admin Panel',
    'admin.users': 'Users',
    'admin.books': 'Books',
    'admin.loans': 'Loans',
    'admin.reservations': 'Reservations',

    // Help Page
    'help.title': 'Tutorial and Support',
    'help.howToUse': 'How to Use the Library',
    'help.features': 'Features',
    'help.needHelp': 'Need More Help?',
    'help.contactEmail': 'Contact by Email',
    'help.contactPhone': 'Contact by Phone',

    // Footer
    'footer.contact': 'Contact',
    'footer.phone': 'Phone',
    'footer.email': 'Email',
    'footer.address': 'Address',
    'footer.schedule': 'Schedule',
    'footer.rights': 'All rights reserved',
    'footer.privacy': 'Privacy Policy',
    'footer.terms': 'Terms and Conditions',
    'footer.cookies': 'Cookie Policy',
    'footer.complaintsBook': 'Complaints Book',
    'footer.sitemap': 'Sitemap',

    // Accessibility
    'accessibility.darkMode': 'Dark mode',
    'accessibility.darkModeActive': 'Dark mode activated',
    'accessibility.lightModeActive': 'Light mode activated',
    'accessibility.toggleDarkMode': 'Toggle dark/light mode',
    'accessibility.activateLightMode': 'Activate light mode',
    'accessibility.activateDarkMode': 'Activate dark mode',
    'accessibility.light': 'Light',
    'accessibility.dark': 'Dark',
    'accessibility.controls': 'Accessibility controls',
    'accessibility.increaseFontSize': 'Increase font size',
    'accessibility.decreaseFontSize': 'Decrease font size',
    'accessibility.resetFontSize': 'Reset font size',

    // Common
    'common.loading': 'Loading...',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.close': 'Close',
    'common.search': 'Search',
    'common.yes': 'Yes',
    'common.no': 'No',
    'common.home': 'Home',
    'common.available': 'Available',
    'common.borrowed': 'Borrowed',
    'common.reserved': 'Reserved',
    'common.digitalOnly': 'Digital Only',
    'common.authors': 'Authors',
    'common.year': 'Year',
    'common.area': 'Area',
    'common.language': 'Language',
    'common.summary': 'Summary',
    'common.noSummary': 'Summary not available',
    'common.library': 'Library',
    'common.physical': 'Physical',

    // Actions
    'action.addToFavorites': 'Add to favorites',
    'action.share': 'Share',
    'action.cite': 'Cite',
    'action.download': 'Download',
    'action.downloadPDF': 'Download PDF',
    'action.previousPage': 'Previous page',
    'action.nextPage': 'Next page',
    'action.page': 'Page',

    // Messages
    'message.loginSuccess': 'Login successful',
    'message.logoutSuccess': 'Logout successful',
    'message.error': 'An error occurred',
    'message.saved': 'Saved successfully',

    // Help Page - Tutorial and Support
    'help.step1': 'Use the search bar to find resources',
    'help.step2': 'Apply filters to refine results',
    'help.step3': 'Browse through different knowledge areas',
    'help.step4': 'Access specialized databases',
    'help.step5': 'Log in to manage your loans',
    'help.feature1': 'Advanced search with filters',
    'help.feature2': 'Dark mode available',
    'help.feature3': 'Responsive interface for all devices',
    'help.feature4': 'Optimized accessibility',
    'help.feature5': 'Download digital resources',
    'help.needHelpDescription': 'Our team is available to help you with any questions about the digital library.',
    'help.phoneDisclaimer': 'National landline call rate applies',
  }
};
