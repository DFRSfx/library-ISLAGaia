import { RouteObject } from 'react-router-dom';
import { SearchResults } from './components/SearchResults';
import { BookDetailPage } from './components/BookDetailPage';
import { UserProfile } from './components/UserProfile';
import { AdminPanel } from './components/AdminPanel';
import { AreaPage } from './components/AreaPage';
import { DatabasesPage } from './components/DatabasesPage';
import { HelpPage } from './components/HelpPage';
import { ResetPasswordPage } from './components/ResetPasswordPage';

// Rotas em Português
export const ROUTES = {
  CATALOGO: '/',
  LIVRO: '/livro/:id',
  PERFIL: '/perfil',
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/utilizadores',
  ADMIN_BOOKS: '/admin/livros',
  ADMIN_LOANS: '/admin/emprestimos',
  AREA: '/area/:areaName',
  BASES_DADOS: '/bases-de-dados',
  AJUDA: '/ajuda',
  RECUPERAR_SENHA: '/recuperar-senha',
  TERMOS_CONDICOES: '/termos-e-condicoes',
  POLITICA_PRIVACIDADE: '/politica-de-privacidade',
  POLITICA_COOKIES: '/politica-de-cookies',
  MAPA_SITE: '/mapa-do-site',
} as const;

// Helper functions para gerar URLs
export const generatePath = {
  livro: (id: string | number) => `/livro/${id}`,
  area: (areaName: string) => `/area/${encodeURIComponent(areaName)}`,
  adminTab: (tab: string) => `/admin?tab=${tab}`,
};
