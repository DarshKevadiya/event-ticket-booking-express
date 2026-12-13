import type pg from 'pg';
import { cancelEventBookings, hasConfirmedBookings } from '../bookings/booking.repository.js';
import { isUniqueViolation, withTransaction } from '../db/database.js';
import { badRequest, conflict } from '../shared/errors.js';
import {
  type AdminEvent,
  changeSeats,
  type Event,
  findAdminEvents,
  findUpcomingEvents,
  insertEvent,
  lockEvent,
  markEventCancelled,
  softDeleteEvent,
  updateEvent,
} from './event.repository.js';
import { assertNotCancelled } from './event.rules.js';
import { type EventChanges, MAX_SEATS, type NewEvent } from './event.schemas.js';
import type { EventFilters, EventPeriod } from './search.schemas.js';

export class EventService {
  constructor(
    private readonly pool: pg.Pool,
    private readonly now: () => Date,
  ) {}

  listUpcoming(filters?: EventFilters): Promise<Event[]> {
    return findUpcomingEvents(this.pool, this.now(), filters);
  }

  listForAdmin(period: EventPeriod, filters: EventFilters): Promise<AdminEvent[]> {
    return findAdminEvents(this.pool, this.now(), period, filters);
  }

  async create(event: NewEvent): Promise<Event> {
    this.assertInFuture(event.startsAt);
    return rejectDuplicateCode(event.code, () => insertEvent(this.pool, event));
  }

  async update(id: string, changes: EventChanges): Promise<Event> {
    if (changes.startsAt) this.assertInFuture(changes.startsAt);
    return rejectDuplicateCode(changes.code, () =>
      withTransaction(this.pool, async (tx) => {
        assertNotCancelled(await lockEvent(tx, id));
        return updateEvent(tx, id, changes);
      }),
    );
  }

  /** Calls the event off: every confirmed booking is cancelled and refunded with it. */
  async cancel(id: string): Promise<{ cancelledBookings: number; refundedAmount: number }> {
    return withTransaction(this.pool, async (tx) => {
      const event = await lockEvent(tx, id);
      const now = this.now();
      assertNotCancelled(event);
      if (event.startsAt <= now) {
        throw conflict('EVENT_STARTED', 'This event has already started, so it cannot be cancelled.');
      }
      const { bookings, tickets, refunded } = await cancelEventBookings(tx, id, now);
      await changeSeats(tx, id, tickets);
      await markEventCancelled(tx, id, now);
      return { cancelledBookings: bookings, refundedAmount: refunded };
    });
  }

  async remove(id: string): Promise<void> {
    await withTransaction(this.pool, async (tx) => {
      await lockEvent(tx, id);
      if (await hasConfirmedBookings(tx, id)) {
        throw conflict(
          'EVENT_HAS_BOOKINGS',
          'People hold tickets for this event, so it cannot be deleted.',
        );
      }
      await softDeleteEvent(tx, id, this.now());
    });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    return withTransaction(this.pool, async (tx) => {
      const event = await lockEvent(tx, id);
      assertNotCancelled(event);
      if (event.seatsAvailable + seats > MAX_SEATS) {
        throw badRequest('SEAT_LIMIT_EXCEEDED', `An event can have at most ${MAX_SEATS} seats.`);
      }
      return changeSeats(tx, id, seats);
    });
  }

  private assertInFuture(startsAt: Date): void {
    if (startsAt <= this.now()) {
      const message = 'The event must start in the future.';
      throw badRequest('VALIDATION_ERROR', message, { startsAt: message });
    }
  }
}

/** The database enforces unique codes, which also covers two simultaneous requests. */
async function rejectDuplicateCode<T>(code: string | undefined, save: () => Promise<T>) {
  try {
    return await save();
  } catch (error) {
    if (isUniqueViolation(error, 'events_code_unique')) {
      throw conflict('EVENT_CODE_TAKEN', `Event code "${code}" is already in use.`);
    }
    throw error;
  }
}
