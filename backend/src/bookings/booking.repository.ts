import type { Queryable } from '../db/database.js';
import type { Event } from '../events/event.repository.js';

export type BookingStatus = 'confirmed' | 'cancelled';
export type Canceller = 'user' | 'admin';

export interface Booking {
  id: string;
  /** Unique reference for the customer, such as TKT-9F86D081884C. */
  ticketCode: string;
  /** Unique payment reference. Null for free bookings, which have no payment. */
  paymentId: string | null;
  userId: string;
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt: Date | null;
  cancelledBy: Canceller | null;
  /** Unique refund reference. Set when a booking that was paid for is cancelled. */
  refundId: string | null;
}

/** A booking as admins see it, with the person who made it. */
export interface AdminBooking extends Booking {
  customer: { name: string; email: string };
}

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  bookedAt: Date;
}

const BOOKING_COLUMNS = `
  SELECT b.id,
         b.ticket_code AS "ticketCode",
         b.payment_id AS "paymentId",
         b.user_id AS "userId",
         json_build_object('id', e.id, 'code', e.code, 'name', e.name,
                           'venue', e.venue, 'category', e.category) AS event,
         e.starts_at AS "startsAt",
         b.tickets,
         b.total_price AS "totalPrice",
         b.booked_at AS "bookedAt",
         b.status,
         b.cancelled_at AS "cancelledAt",
         b.cancelled_by AS "cancelledBy",
         b.refund_id AS "refundId"`;
const FROM_BOOKINGS = 'FROM bookings b JOIN events e ON e.id = b.event_id';

const SELECT_BOOKING = `${BOOKING_COLUMNS} ${FROM_BOOKINGS}`;
const SELECT_ADMIN_BOOKING = `
  ${BOOKING_COLUMNS}, json_build_object('name', u.name, 'email', u.email) AS customer
  ${FROM_BOOKINGS} JOIN users u ON u.id = b.user_id`;

/** JSON would turn the start time into text, so it is selected beside the event. */
type Row<T extends Booking> = Omit<T, 'event'> & {
  event: Omit<Booking['event'], 'startsAt'>;
  startsAt: Date;
};

const toBooking = <T extends Booking>({ startsAt, event, ...booking }: Row<T>) =>
  ({ ...booking, event: { ...event, startsAt } }) as unknown as T;

/**
 * PostgreSQL computes the total, so the money arithmetic is exact. It also generates the
 * ticket code and, unless the event is free, the payment ID.
 */
export async function insertBooking(db: Queryable, booking: NewBooking): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, payment_id)
     SELECT $1, e.id, $3::int, e.price * $3::int, $4,
            CASE WHEN e.price > 0 THEN new_reference('PAY') END
     FROM events e WHERE e.id = $2
     RETURNING id`,
    [booking.userId, booking.eventId, booking.tickets, booking.bookedAt],
  );
  return rows[0]!.id;
}

export async function findBooking(db: Queryable, id: string): Promise<Booking | undefined> {
  const { rows } = await db.query<Row<Booking>>(`${SELECT_BOOKING} WHERE b.id = $1`, [id]);
  return rows[0] && toBooking(rows[0]);
}

export async function findBookingsByUser(db: Queryable, userId: string): Promise<Booking[]> {
  const { rows } = await db.query<Row<Booking>>(
    `${SELECT_BOOKING} WHERE b.user_id = $1 ORDER BY b.booked_at DESC`,
    [userId],
  );
  return rows.map((row) => toBooking(row));
}

/** Finds one booking, with its customer, by its id or its ticket code. */
export async function findAdminBooking(
  db: Queryable,
  key: { id: string } | { ticketCode: string },
): Promise<AdminBooking | undefined> {
  const [column, value] = 'id' in key ? ['b.id', key.id] : ['b.ticket_code', key.ticketCode];
  const { rows } = await db.query<Row<AdminBooking>>(
    `${SELECT_ADMIN_BOOKING} WHERE ${column} = $1`,
    [value],
  );
  return rows[0] && toBooking(rows[0]);
}

/** Bookings of every event with this status. The most recently booked or cancelled come first. */
export async function findBookingsByStatus(
  db: Queryable,
  status: BookingStatus,
): Promise<AdminBooking[]> {
  const { rows } = await db.query<Row<AdminBooking>>(
    `${SELECT_ADMIN_BOOKING} WHERE b.status = $1
     ORDER BY COALESCE(b.cancelled_at, b.booked_at) DESC`,
    [status],
  );
  return rows.map((row) => toBooking(row));
}

export async function findBookingsByEvent(
  db: Queryable,
  eventId: string,
): Promise<AdminBooking[]> {
  const { rows } = await db.query<Row<AdminBooking>>(
    `${SELECT_ADMIN_BOOKING} WHERE b.event_id = $1 ORDER BY b.booked_at DESC`,
    [eventId],
  );
  return rows.map((row) => toBooking(row));
}

/** Cancels bookings, and records a refund for each one that was paid for. */
const CANCEL_BOOKINGS = `
  UPDATE bookings
  SET status = 'cancelled', cancelled_at = $2, cancelled_by = $3,
      refund_id = CASE WHEN payment_id IS NOT NULL THEN new_reference('RFD') END`;

export async function markCancelled(
  db: Queryable,
  id: string,
  at: Date,
  by: Canceller,
): Promise<void> {
  await db.query(`${CANCEL_BOOKINGS} WHERE id = $1`, [id, at, by]);
}

/** Cancels every confirmed booking of an event and returns the totals. */
export async function cancelEventBookings(
  db: Queryable,
  eventId: string,
  at: Date,
): Promise<{ bookings: number; tickets: number; refunded: number }> {
  const { rows } = await db.query<{ bookings: number; tickets: number; refunded: number }>(
    `WITH cancelled AS (
       ${CANCEL_BOOKINGS} WHERE event_id = $1 AND status = 'confirmed'
       RETURNING tickets, total_price
     )
     SELECT count(*)::int AS bookings,
            COALESCE(sum(tickets), 0)::int AS tickets,
            COALESCE(sum(total_price), 0) AS refunded
     FROM cancelled`,
    [eventId, at, 'admin'],
  );
  return rows[0]!;
}

export async function hasConfirmedBookings(db: Queryable, eventId: string): Promise<boolean> {
  const { rows } = await db.query<{ exists: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed')`,
    [eventId],
  );
  return rows[0]!.exists;
}
