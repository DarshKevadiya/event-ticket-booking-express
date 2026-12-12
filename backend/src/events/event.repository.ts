import type { Queryable } from '../db/database.js';
import type { EventChanges, NewEvent } from './event.schemas.js';

export interface Event extends NewEvent {
  id: string;
}

/** API property -> database column, for every editable event detail. */
const COLUMNS = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'starts_at',
  price: 'price',
  seatsAvailable: 'seats_available',
} as const satisfies Record<keyof NewEvent, string>;

const DETAILS = Object.keys(COLUMNS) as (keyof NewEvent)[];
const EVENT_COLUMNS = ['id', ...DETAILS.map((key) => `${COLUMNS[key]} AS "${key}"`)].join(', ');

export async function insertEvent(db: Queryable, event: NewEvent): Promise<Event> {
  const { rows } = await db.query<Event>(
    `INSERT INTO events (${DETAILS.map((key) => COLUMNS[key]).join(', ')})
     VALUES (${DETAILS.map((_, index) => `$${index + 1}`).join(', ')})
     RETURNING ${EVENT_COLUMNS}`,
    DETAILS.map((key) => event[key]),
  );
  return rows[0]!;
}

export async function findUpcomingEvents(db: Queryable, now: Date): Promise<Event[]> {
  const { rows } = await db.query<Event>(
    `SELECT ${EVENT_COLUMNS} FROM events
     WHERE deleted_at IS NULL AND starts_at > $1
     ORDER BY starts_at, code`,
    [now],
  );
  return rows;
}

/**
 * Reads an event and locks its row until the transaction ends, so nobody else can
 * change its seats between our checks and our update.
 */
export async function lockEvent(db: Queryable, id: string): Promise<Event | undefined> {
  const { rows } = await db.query<Event>(
    `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`,
    [id],
  );
  return rows[0];
}

export async function updateEvent(
  db: Queryable,
  id: string,
  changes: EventChanges,
): Promise<Event | undefined> {
  const changed = DETAILS.filter((key) => changes[key] !== undefined);
  const { rows } = await db.query<Event>(
    `UPDATE events
     SET ${changed.map((key, index) => `${COLUMNS[key]} = $${index + 2}`).join(', ')}
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING ${EVENT_COLUMNS}`,
    [id, ...changed.map((key) => changes[key])],
  );
  return rows[0];
}

/** Adds `delta` seats (negative to take seats) and returns the updated event. */
export async function changeSeats(db: Queryable, id: string, delta: number): Promise<Event> {
  const { rows } = await db.query<Event>(
    `UPDATE events SET seats_available = seats_available + $2
     WHERE id = $1
     RETURNING ${EVENT_COLUMNS}`,
    [id, delta],
  );
  return rows[0]!;
}

export async function softDeleteEvent(db: Queryable, id: string, now: Date): Promise<void> {
  await db.query('UPDATE events SET deleted_at = $2 WHERE id = $1', [id, now]);
}
