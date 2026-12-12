import type { Booking, TicketEvent } from '../api/types';

export type BookingState = 'open' | 'soldOut' | 'started';

export function bookingState(
  event: Pick<TicketEvent, 'startsAt' | 'seatsAvailable'>,
  now: Date,
): BookingState {
  if (new Date(event.startsAt) <= now) return 'started';
  return event.seatsAvailable === 0 ? 'soldOut' : 'open';
}

export function canCancel(
  booking: Pick<Booking, 'status'> & { event: Pick<Booking['event'], 'startsAt'> },
  now: Date,
): boolean {
  return booking.status === 'confirmed' && new Date(booking.event.startsAt) > now;
}
