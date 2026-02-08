// Rotas em Português
export const ROUTES = {
  CATALOGO: '/',
  NOVIDADES: '/novidades',
  LIVRO: '/livro/:id',
  PERFIL: '/perfil',
  ADMIN: '/admin',
  ADMIN_DASHBOARD: '/admin',
  ADMIN_USERS: '/admin/utilizadores',
  ADMIN_BOOKS: '/admin/livros',
  ADMIN_LOANS: '/admin/emprestimos',
  ADMIN_RESERVATIONS: '/admin/reservas',
  ADMIN_LOGS: '/admin/registos',
  ADMIN_SETTINGS: '/admin/definicoes',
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
