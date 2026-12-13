import type pg from 'pg';
import { type Queryable, withTransaction } from '../db/database.js';
import {
  type AdminEvent,
  changeSeats,
  findAdminEvent,
  lockEvent,
} from '../events/event.repository.js';
import { assertNotCancelled } from '../events/event.rules.js';
import { conflict, forbidden, notFound } from '../shared/errors.js';
import {
  type AdminBooking,
  type Booking,
  type BookingStatus,
  type Canceller,
  findAdminBooking,
  findBooking,
  findBookingsByEvent,
  findBookingsByStatus,
  findBookingsByUser,
  insertBooking,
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
      const event = await lockEvent(tx, eventId);
      const now = this.now();
      assertNotCancelled(event);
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

  /** Cancels one of the user's own bookings. */
  async cancel(userId: string, bookingId: string): Promise<Booking> {
    return withTransaction(this.pool, async (tx) => {
      await this.cancelBooking(tx, bookingId, 'user', (booking) => {
        if (booking.userId !== userId) throw forbidden('You can only cancel your own bookings.');
      });
      return (await findBooking(tx, bookingId))!;
    });
  }

  /** Cancels anyone's booking. The other rules are the same as for the user. */
  async cancelAsAdmin(bookingId: string): Promise<AdminBooking> {
    return withTransaction(this.pool, async (tx) => {
      await this.cancelBooking(tx, bookingId, 'admin');
      return (await findAdminBooking(tx, { id: bookingId }))!;
    });
  }

  async listForEvent(eventId: string): Promise<{ event: AdminEvent; bookings: AdminBooking[] }> {
    const event = await findAdminEvent(this.pool, eventId);
    return { event, bookings: await findBookingsByEvent(this.pool, eventId) };
  }

  listByStatus(status: BookingStatus): Promise<AdminBooking[]> {
    return findBookingsByStatus(this.pool, status);
  }

  async findByTicketCode(ticketCode: string): Promise<AdminBooking> {
    const booking = await findAdminBooking(this.pool, {
      ticketCode: ticketCode.trim().toUpperCase(),
    });
    if (!booking) throw notFound('No booking has this ticket code.');
    return booking;
  }

  /**
   * Cancels a booking, records its refund and returns its seats. Everything that changes a
   * booking locks the event row first. Two cancellations are therefore handled one after
   * the other, and cannot deadlock with the whole event being cancelled.
   */
  private async cancelBooking(
    tx: Queryable,
    bookingId: string,
    by: Canceller,
    authorize: (booking: Booking) => void = () => {},
  ): Promise<void> {
    const found = await findBooking(tx, bookingId);
    if (!found) throw notFound('Booking not found.');
    authorize(found);
    assertConfirmed(found);

    const event = await lockEvent(tx, found.event.id);
    const booking = (await findBooking(tx, bookingId))!;
    assertConfirmed(booking); // It may have been cancelled while we waited for the lock.
    const now = this.now();
    if (event.startsAt <= now) {
      throw conflict('EVENT_STARTED', 'This event has already started, so its bookings are final.');
    }

    await markCancelled(tx, bookingId, now, by);
    await changeSeats(tx, event.id, booking.tickets);
  }
}

function assertConfirmed(booking: Booking): void {
  if (booking.status === 'cancelled') {
    throw conflict('ALREADY_CANCELLED', 'This booking is already cancelled.');
  }
}

function describeShortage(seatsAvailable: number): string {
  if (seatsAvailable === 0) return 'This event is sold out.';
  if (seatsAvailable === 1) return 'Only 1 seat is left for this event.';
  return `Only ${seatsAvailable} seats are left for this event.`;
}
