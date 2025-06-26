import React from 'react';
import { Search, User, LogIn, LogOut } from 'lucide-react';

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  user: any;
  setUser: (user: any) => void;
  announce: (message: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  user,
  setUser,
  announce
}) => {
  const handleLogin = () => {
    setUser({ name: 'Maria Silva', type: 'Estudante' });
    announce('Login realizado com sucesso');
  };

  const handleLogout = () => {
    setUser(null);
    announce('Logout realizado com sucesso');
  };

  return (
    <header className="header bg-white dark:bg-dark-bg-secondary shadow-lg border-b border-gray-200 dark:border-dark-border" role="banner">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="logo">
            <a
              href="#"
              className="flex items-center hover:opacity-90 focus:opacity-90 focus:outline-2 focus:outline-isla-primary transition-opacity"
              aria-label="ISLA Gaia - Biblioteca Digital - Página inicial"
            >
              {/* Logo agora fica perfeito no fundo branco */}
              <img
                src="/isla-gaia.svg"
                alt="ISLA Gaia"
                className="h-20 w-auto"
              />
            </a>
            <p className="text-sm text-gray-600 dark:text-dark-text-secondary ml-1 mt-1">Biblioteca Digital</p>
          </div>

          {/* Global Search */}
          <div className="search-container flex-1 max-w-2xl mx-8">
            <div className="relative">
              <label htmlFor="global-search" className="sr-only">
                Pesquisar no catálogo da biblioteca
              </label>
              <input
                id="global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar livros, artigos, teses..."
                className="w-full px-4 py-3 pl-12 pr-4 text-gray-900 dark:text-dark-text bg-gray-50 dark:bg-dark-bg-tertiary border-2 border-gray-200 dark:border-dark-border rounded-lg focus:border-isla-primary focus:outline-none focus:ring-2 focus:ring-isla-primary/20 shadow-sm transition-all duration-200"
                aria-describedby="search-help"
              />
              <Search
                className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-dark-text-muted"
                size={20}
                aria-hidden="true"
              />
              <div id="search-help" className="sr-only">
                Digite sua pesquisa e pressione Enter ou use os filtros avançados
              </div>
            </div>
          </div>

          {/* User Area */}
          <div className="user-area">
            {user ? (
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-dark-text">{user.name}</p>
                  <p className="text-xs text-gray-600 dark:text-dark-text-secondary">{user.type}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-3 text-gray-600 dark:text-dark-text-secondary hover:text-isla-primary dark:hover:text-isla-accent hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary transition-colors"
                  aria-label="Fazer logout"
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="flex items-center space-x-2 px-4 py-2 bg-isla-primary text-white hover:bg-isla-primary-dark rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-primary/20 transition-colors shadow-sm"
                aria-label="Fazer login"
              >
                <LogIn size={20} />
                <span>Entrar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};