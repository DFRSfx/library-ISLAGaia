/**
 * Database Status Constants
 * Centralized status values used across the application
 * Prevents typos and makes status changes easier to manage
 */

const LOAN_STATUS = {
    ACTIVE: 'activo',
    OVERDUE: 'atrasado',
    RETURNED: 'devolvido'
};

const USER_STATUS = {
    ACTIVE: 'activo',
    SUSPENDED: 'suspenso'
};

const RESERVATION_STATUS = {
    PENDING: 'pendente',
    READY: 'pronto',
    COLLECTED: 'recolhido',
    CANCELLED: 'cancelado'
};

const FINE_STATUS = {
    PENDING: 'pendente',
    PAID: 'pago',
    CANCELLED: 'cancelado'
};

const RENEWAL_REQUEST_STATUS = {
    PENDING: 'pendente',
    APPROVED: 'aprovado',
    REJECTED: 'rejeitado'
};

// Frontend/API status mappings (Portuguese DB -> English API)
const STATUS_DB_TO_API = {
    // Loan statuses
    'activo': 'active',
    'atrasado': 'overdue',
    'devolvido': 'returned',

    // Reservation statuses
    'pendente': 'pending',
    'pronto': 'ready',
    'recolhido': 'collected',
    'cancelado': 'cancelled',

    // Fine statuses
    'pago': 'paid'
};

// API to DB mapping (for incoming requests)
const STATUS_API_TO_DB = {
    'active': 'activo',
    'overdue': 'atrasado',
    'returned': 'devolvido',
    'pending': 'pendente',
    'ready': 'pronto',
    'collected': 'recolhido',
    'cancelled': 'cancelado',
    'paid': 'pago'
};

module.exports = {
    LOAN_STATUS,
    USER_STATUS,
    RESERVATION_STATUS,
    FINE_STATUS,
    RENEWAL_REQUEST_STATUS,
    STATUS_DB_TO_API,
    STATUS_API_TO_DB
};
