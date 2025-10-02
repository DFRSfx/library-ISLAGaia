import api from './api';

export interface Reservation {
  id: number;
  user_id: number;
  book_id: number;
  data_reserva: string;
  estado: 'pendente' | 'disponivel' | 'cancelada' | 'expirada';
  notified_at?: string;
  book_title?: string;
  user_name?: string;
}

export interface CreateReservationRequest {
  book_id: number;
}

export const reservationsService = {
  async getReservations(userId?: number): Promise<Reservation[]> {
    const url = userId ? `/reservations?user_id=${userId}` : '/reservations';
    const response = await api.get(url);
    return response.data;
  },

  async getUserReservations(userId: number): Promise<Reservation[]> {
    const response = await api.get(`/users/${userId}/reservations`);
    return response.data;
  },

  async createReservation(reservationData: CreateReservationRequest): Promise<Reservation> {
    const response = await api.post('/reservations', reservationData);
    return response.data;
  },

  async cancelReservation(reservationId: number): Promise<void> {
    await api.put(`/reservations/${reservationId}/cancel`);
  }
};