import type pg from 'pg';
import { withTransaction } from '../db/database.js';
import { changeSeats, lockEvent } from '../events/event.repository.js';
import { throwEventNotFound } from '../events/event.service.js';
import { conflict, forbidden, notFound } from '../shared/errors.js';
import {
  type Booking,
  findBooking,
  findBookingsByUser,
  insertBooking,
  lockBooking,
  markCancelled,
} from './booking.repository.js';

export class BookingService {
  constructor(
    private readonly pool: pg.Pool,
    private readonly now: () => Date,
  ) {}

  listForUser(userId: string): Promise<Booking[]> {
    return findBookingsByUser(this.pool, userId);
  }

  /**
   * Books tickets. The event row stays locked from the first check to the commit, so
   * people booking at the same moment are handled one after another and cannot oversell.
   */
  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return withTransaction(this.pool, async (tx) => {
      const event = (await lockEvent(tx, eventId)) ?? throwEventNotFound();
      const now = this.now();
      if (event.startsAt <= now) {
        throw conflict('EVENT_STARTED', 'This event has already started and cannot be booked.');
      }
      if (tickets > event.seatsAvailable) {
        throw conflict('NOT_ENOUGH_SEATS', describeShortage(event.seatsAvailable));
      }

      await changeSeats(tx, eventId, -tickets);
      const id = await insertBooking(tx, { userId, eventId, tickets, bookedAt: now });
      return (await findBooking(tx, id))!;
    });
  }

  /** Cancels a booking and returns its seats. The lock makes a double cancel impossible. */
  async cancel(userId: string, bookingId: string): Promise<Booking> {
    return withTransaction(this.pool, async (tx) => {
      const booking = await lockBooking(tx, bookingId);
      if (!booking) throw notFound('Booking not found.');
      if (booking.userId !== userId) {
        throw forbidden('You can only cancel your own bookings.');
      }
      if (booking.status === 'cancelled') {
        throw conflict('ALREADY_CANCELLED', 'This booking is already cancelled.');
      }
      const now = this.now();
      if (booking.event.startsAt <= now) {
        throw conflict('EVENT_STARTED', 'This event has already started, so its bookings are final.');
      }

      await markCancelled(tx, bookingId, now);
      await changeSeats(tx, booking.event.id, booking.tickets);
      return { ...booking, status: 'cancelled', cancelledAt: now };
    });
  }
}

function describeShortage(seatsAvailable: number): string {
  if (seatsAvailable === 0) return 'This event is sold out.';
  if (seatsAvailable === 1) return 'Only 1 seat is left for this event.';
  return `Only ${seatsAvailable} seats are left for this event.`;
}
