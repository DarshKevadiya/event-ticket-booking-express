import type pg from 'pg';
import { hasConfirmedBookings } from '../bookings/booking.repository.js';
import { isUniqueViolation, withTransaction } from '../db/database.js';
import { badRequest, conflict, notFound } from '../shared/errors.js';
import {
  changeSeats,
  type Event,
  findUpcomingEvents,
  insertEvent,
  lockEvent,
  softDeleteEvent,
  updateEvent,
} from './event.repository.js';
import { type EventChanges, MAX_SEATS, type NewEvent } from './event.schemas.js';
import type { EventFilters } from './search.schemas.js';

export class EventService {
  constructor(
    private readonly pool: pg.Pool,
    private readonly now: () => Date,
  ) {}

  listUpcoming(filters?: EventFilters): Promise<Event[]> {
    return findUpcomingEvents(this.pool, this.now(), filters);
  }

  async create(event: NewEvent): Promise<Event> {
    this.assertInFuture(event.startsAt);
    return rejectDuplicateCode(event.code, () => insertEvent(this.pool, event));
  }

  async update(id: string, changes: EventChanges): Promise<Event> {
    if (changes.startsAt) this.assertInFuture(changes.startsAt);
    const event = await rejectDuplicateCode(changes.code, () =>
      updateEvent(this.pool, id, changes),
    );
    return event ?? throwEventNotFound();
  }

  async remove(id: string): Promise<void> {
    await withTransaction(this.pool, async (tx) => {
      (await lockEvent(tx, id)) ?? throwEventNotFound();
      if (await hasConfirmedBookings(tx, id)) {
        throw conflict('EVENT_HAS_BOOKINGS', 'People hold tickets for this event, so it cannot be deleted.');
      }
      await softDeleteEvent(tx, id, this.now());
    });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    return withTransaction(this.pool, async (tx) => {
      const event = (await lockEvent(tx, id)) ?? throwEventNotFound();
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

export function throwEventNotFound(): never {
  throw notFound('Event not found.');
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
