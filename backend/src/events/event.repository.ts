import type { Queryable } from '../db/database.js';
import { notFound } from '../shared/errors.js';
import type { EventChanges, NewEvent } from './event.schemas.js';
import type { EventFilters } from './search.schemas.js';

export interface Event extends NewEvent {
  id: string;
}

/** An event as admins see it. Sales count confirmed bookings only. */
export interface AdminEvent extends Event {
  cancelledAt: Date | null;
  ticketsSold: number;
  revenue: number;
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

const SELECT_ADMIN_EVENT = `
  SELECT ${EVENT_COLUMNS},
         cancelled_at AS "cancelledAt",
         sales.tickets AS "ticketsSold",
         sales.revenue
  FROM events
  CROSS JOIN LATERAL (
    SELECT COALESCE(sum(b.tickets), 0)::int AS tickets,
           COALESCE(sum(b.total_price), 0) AS revenue
    FROM bookings b
    WHERE b.event_id = events.id AND b.status = 'confirmed'
  ) sales`;

export async function insertEvent(db: Queryable, event: NewEvent): Promise<Event> {
  const { rows } = await db.query<Event>(
    `INSERT INTO events (${DETAILS.map((key) => COLUMNS[key]).join(', ')})
     VALUES (${DETAILS.map((_, index) => `$${index + 1}`).join(', ')})
     RETURNING ${EVENT_COLUMNS}`,
    DETAILS.map((key) => event[key]),
  );
  return rows[0]!;
}

/** Upcoming events, soonest first. Each filter that is present narrows the result. */
export async function findUpcomingEvents(
  db: Queryable,
  now: Date,
  filters: EventFilters = {},
): Promise<Event[]> {
  const conditions = ['deleted_at IS NULL', 'cancelled_at IS NULL'];
  const values: unknown[] = [];
  const where = (comparison: string, value: unknown) => {
    if (value === undefined) return;
    values.push(value);
    conditions.push(`${comparison} $${values.length}`);
  };

  where('starts_at >', now);
  where('name ILIKE', containsPattern(filters.name));
  where('venue ILIKE', containsPattern(filters.venue));
  where('category =', filters.category);
  where('starts_at >=', filters.dateFrom);
  where('starts_at <=', filters.dateTo);
  where('price >=', filters.minPrice);
  where('price <=', filters.maxPrice);

  const { rows } = await db.query<Event>(
    `SELECT ${EVENT_COLUMNS} FROM events
     WHERE ${conditions.join(' AND ')}
     ORDER BY starts_at, code`,
    values,
  );
  return rows;
}

/** Builds a "contains" LIKE pattern in which the user's own wildcards are literal. */
function containsPattern(text: string | undefined): string | undefined {
  return text && `%${text.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

/**
 * Reads an event and locks its row until the transaction ends, so nobody else can
 * change its seats between our checks and our update. Throws a 404 if it is missing.
 */
export async function lockEvent(
  db: Queryable,
  id: string,
): Promise<Event & { cancelledAt: Date | null }> {
  const { rows } = await db.query<Event & { cancelledAt: Date | null }>(
    `SELECT ${EVENT_COLUMNS}, cancelled_at AS "cancelledAt" FROM events
     WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`,
    [id],
  );
  return rows[0] ?? throwEventNotFound();
}

export async function updateEvent(
  db: Queryable,
  id: string,
  changes: EventChanges,
): Promise<Event> {
  const changed = DETAILS.filter((key) => changes[key] !== undefined);
  const { rows } = await db.query<Event>(
    `UPDATE events
     SET ${changed.map((key, index) => `${COLUMNS[key]} = $${index + 2}`).join(', ')}
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING ${EVENT_COLUMNS}`,
    [id, ...changed.map((key) => changes[key])],
  );
  return rows[0] ?? throwEventNotFound();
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

export async function findAdminEvent(db: Queryable, id: string): Promise<AdminEvent> {
  const { rows } = await db.query<AdminEvent>(
    `${SELECT_ADMIN_EVENT} WHERE id = $1 AND deleted_at IS NULL`,
    [id],
  );
  return rows[0] ?? throwEventNotFound();
}

export async function markEventCancelled(db: Queryable, id: string, at: Date): Promise<void> {
  await db.query('UPDATE events SET cancelled_at = $2 WHERE id = $1', [id, at]);
}

export async function softDeleteEvent(db: Queryable, id: string, now: Date): Promise<void> {
  await db.query('UPDATE events SET deleted_at = $2 WHERE id = $1', [id, now]);
}

function throwEventNotFound(): never {
  throw notFound('Event not found.');
}
