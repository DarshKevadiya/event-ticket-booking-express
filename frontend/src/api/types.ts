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
  cancelledBy: 'user' | 'admin' | null;
  /** Set when a booking that was paid for is cancelled. */
  refundId: string | null;
}

/** An event with its sales, as admins see it. */
export interface AdminEvent extends TicketEvent {
  cancelledAt: string | null;
  ticketsSold: number;
  revenue: number;
}

export interface AdminBooking extends Booking {
  customer: { name: string; email: string };
}

export interface Summary {
  ticketsSold: number;
  revenue: number;
  refunded: number;
  seatsLeft: number;
}

export type EventPeriod = 'upcoming' | 'past';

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
