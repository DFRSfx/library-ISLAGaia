import api from './api';

export interface Loan {
  id: number;
  user_id: number;
  copy_id: number;
  data_inicio: string;
  data_fim_prevista: string;
  data_devolucao?: string;
  estado: 'activo' | 'devolvido' | 'atrasado' | 'perdido';
  multa_aplicada: number;
  book_title?: string;
  user_name?: string;
  codigo_exemplar?: string;
}

export interface CreateLoanRequest {
  user_id: number;
  book_id: number;
}

export const loansService = {
  async getLoans(userId?: number): Promise<Loan[]> {
    const url = userId ? `/loans?user_id=${userId}` : '/loans';
    const response = await api.get(url);
    return response.data;
  },

  async getUserLoans(userId: number): Promise<Loan[]> {
    const response = await api.get(`/users/${userId}/loans`);
    return response.data;
  },

  async createLoan(loanData: CreateLoanRequest): Promise<Loan> {
    const response = await api.post('/loans', loanData);
    return response.data;
  },

  async returnLoan(loanId: number): Promise<Loan> {
    const response = await api.put(`/loans/${loanId}/return`);
    return response.data;
  },

  async renewLoan(loanId: number): Promise<Loan> {
    const response = await api.put(`/loans/${loanId}/renew`);
    return response.data;
  },

  async getOverdueLoans(): Promise<Loan[]> {
    const response = await api.get('/reports/overdue');
    return response.data;
  }
};