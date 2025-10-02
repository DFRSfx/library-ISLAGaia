import api from './api';

export interface Book {
  id: number;
  tipo: 'book' | 'article' | 'thesis' | 'ebook';
  titulo: string;
  subtitulo?: string;
  resumo?: string;
  isbn?: string;
  issn?: string;
  doi?: string;
  ano: number;
  edicao?: string;
  idioma: string;
  paginas?: number;
  editora?: string;
  local_publicacao?: string;
  disponibilidade_status: 'disponivel' | 'emprestado' | 'reservado';
  total_copies: number;
  available_copies: number;
  digital_only: boolean;
  ficheiro_url?: string;
  created_at: string;
  authors: string;
  categories: string;
}

export interface BookFilters {
  search?: string;
  tipo?: string;
  idioma?: string;
  ano_min?: number;
  ano_max?: number;
  categoria?: string;
  autor?: string;
  disponivel?: boolean;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface BooksResponse {
  data: Book[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const booksService = {
  async getBooks(filters: BookFilters = {}, pagination: PaginationParams = {}): Promise<BooksResponse> {
    const params = new URLSearchParams();
    
    // Add filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value.toString());
      }
    });
    
    // Add pagination
    if (pagination.page) params.append('page', pagination.page.toString());
    if (pagination.limit) params.append('limit', pagination.limit.toString());
    
    const response = await api.get(`/books?${params.toString()}`);
    return response.data;
  },

  async getBook(id: number): Promise<Book> {
    const response = await api.get(`/books/${id}`);
    return response.data;
  },

  async createBook(bookData: Partial<Book>): Promise<Book> {
    const response = await api.post('/books', bookData);
    return response.data;
  },

  async updateBook(id: number, bookData: Partial<Book>): Promise<Book> {
    const response = await api.put(`/books/${id}`, bookData);
    return response.data;
  },

  async deleteBook(id: number): Promise<void> {
    await api.delete(`/books/${id}`);
  },

  async searchBooks(query: string, filters: BookFilters = {}): Promise<BooksResponse> {
    return this.getBooks({ ...filters, search: query });
  }
};