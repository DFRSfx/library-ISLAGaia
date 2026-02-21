export interface ResourceItem {
  id: string;
  tipo: 'Livro' | 'Artigo' | 'Tese' | 'Multimédia' | 'Documento';
  titulo: string;
  autores: string[];
  ano: number;
  area: 'Gestão e Economia' | 'Tecnologia e Multimédia' | 'Turismo e Hotelaria' | 'Comunicação' | 'Multidisciplinar';
  idioma: 'Português' | 'Inglês' | 'Espanhol' | 'Francês';
  disponibilidade: 'Disponível' | 'Emprestado' | 'Só Digital' | 'Reservado';
  localizacao: string;
  resumo: string;
  palavrasChave: string[];
  formatosDisponiveis: string[];
  avaliacaoAcessibilidade: 'A' | 'AA' | 'AAA' | 'N/A';
  stock?: number;
  imagens?: string[];
}

export interface Copy {
  id: number;
  book_id: number;
  codigo_exemplar: string;
  estado: 'novo' | 'bom' | 'aceitavel' | 'danificado' | 'perdido';
  notas_condicao: string | null;
  ativo: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  type: 'Estudante' | 'Docente' | 'Investigador' | 'Funcionário';
  loans: LoanItem[];
  reservations: ReservationItem[];
  favorites: string[];
}

export interface LoanItem {
  id: string;
  resourceId: string;
  title: string;
  author: string;
  loanDate: string;
  dueDate: string;
  renewable: boolean;
  renewalCount: number;
}

export interface ReservationItem {
  id: string;
  resourceId: string;
  title: string;
  author: string;
  reservationDate: string;
  estimatedAvailability: string;
  position: number;
}