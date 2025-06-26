import React from 'react';
import { User, Book, Clock, Star, Download } from 'lucide-react';

interface UserProfileProps {
  user: any;
  announce: (message: string) => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({ user, announce }) => {
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <User size={64} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Área do Utilizador</h2>
          <p className="text-gray-600">Faça login para aceder ao seu perfil e empréstimos.</p>
        </div>
      </div>
    );
  }

  const loans = [
    {
      id: 1,
      title: "Gestão Estratégica em Turismo",
      author: "Silva, M.",
      dueDate: "2024-02-15",
      renewable: true
    },
    {
      id: 2,
      title: "Inovação Digital",
      author: "Costa, J.",
      dueDate: "2024-02-20",
      renewable: false
    }
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-isla-blue rounded-full flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
              <p className="text-gray-600">{user.type}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <Book size={24} className="mx-auto text-isla-blue mb-2" />
              <p className="text-2xl font-bold text-gray-900">{loans.length}</p>
              <p className="text-sm text-gray-600">Empréstimos Ativos</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <Clock size={24} className="mx-auto text-isla-blue mb-2" />
              <p className="text-2xl font-bold text-gray-900">3</p>
              <p className="text-sm text-gray-600">Reservas Pendentes</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <Star size={24} className="mx-auto text-isla-blue mb-2" />
              <p className="text-2xl font-bold text-gray-900">12</p>
              <p className="text-sm text-gray-600">Favoritos</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Meus Empréstimos</h2>
          
          {loans.length === 0 ? (
            <p className="text-gray-600">Não tem empréstimos ativos.</p>
          ) : (
            <div className="space-y-4">
              {loans.map((loan) => (
                <div key={loan.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">{loan.title}</h3>
                      <p className="text-sm text-gray-600">por {loan.author}</p>
                      <p className="text-sm text-gray-500">Devolução: {loan.dueDate}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {loan.renewable && (
                        <button className="px-3 py-1 text-sm bg-isla-blue text-white rounded hover:bg-isla-secondary focus:outline-none focus:ring-2 focus:ring-isla-gold">
                          Renovar
                        </button>
                      )}
                      <button 
                        className="p-2 text-gray-400 hover:text-isla-blue focus:outline-none focus:ring-2 focus:ring-isla-gold rounded"
                        aria-label={`Descarregar ${loan.title}`}
                      >
                        <Download size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};