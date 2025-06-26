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
    <header className="header bg-isla-blue text-white shadow-lg" role="banner">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="logo">
            <h1 className="text-2xl font-bold">
              <a
                href="#"
                className="text-white hover:text-isla-gold focus:text-isla-gold focus:outline-2 focus:outline-white"
                aria-label="ISLA Gaia - Biblioteca Digital - Página inicial"
              >
                ISLA Gaia
              </a>
            </h1>
            <p className="text-sm text-isla-light">Biblioteca Digital</p>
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
                className="w-full px-4 py-2 pl-10 pr-4 text-gray-900 bg-white rounded-lg border-2 border-transparent focus:border-isla-gold focus:outline-none focus:ring-2 focus:ring-isla-gold"
                aria-describedby="search-help"
              />
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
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
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-isla-light">{user.type}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 hover:bg-isla-secondary rounded-lg focus:outline-none focus:ring-2 focus:ring-isla-gold"
                  aria-label="Fazer logout"
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="flex items-center space-x-2 px-4 py-2 bg-isla-secondary hover:bg-isla-light rounded-lg border border-white focus:outline-none focus:ring-2 focus:ring-isla-gold"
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