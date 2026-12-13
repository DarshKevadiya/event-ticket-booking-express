export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface Session {
  token: string;
  user: User;
}

export interface EventDetails {
  code: string;
  name: string;
  venue: string;
  category: Category;
  /** ISO 8601 instant. */
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export interface TicketEvent extends EventDetails {
  id: string;
}

export interface Booking {
  id: string;
  ticketCode: string;
  /** Null for free bookings. */
  paymentId: string | null;
  event: Omit<TicketEvent, 'price' | 'seatsAvailable'>;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
  cancelledAt: string | null;
}

/** Search form values. An empty string means "not filtered". Dates are YYYY-MM-DD. */
export interface EventFilters {
  name: string;
  venue: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

export const NO_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};
