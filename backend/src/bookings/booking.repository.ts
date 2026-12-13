import type { Queryable } from '../db/database.js';
import type { Event } from '../events/event.repository.js';

export type BookingStatus = 'confirmed' | 'cancelled';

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
}

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  bookedAt: Date;
}

const SELECT_BOOKING = `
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
         b.cancelled_at AS "cancelledAt"
  FROM bookings b
  JOIN events e ON e.id = b.event_id`;

type BookingRow = Omit<Booking, 'event'> & {
  event: Omit<Booking['event'], 'startsAt'>;
  startsAt: Date;
};

const toBooking = ({ startsAt, event, ...booking }: BookingRow): Booking => ({
  ...booking,
  event: { ...event, startsAt },
});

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
  const { rows } = await db.query<BookingRow>(`${SELECT_BOOKING} WHERE b.id = $1`, [id]);
  return rows[0] && toBooking(rows[0]);
}

/** Like `findBooking`, but locks the booking until the transaction ends. */
export async function lockBooking(db: Queryable, id: string): Promise<Booking | undefined> {
  const { rows } = await db.query<BookingRow>(
    `${SELECT_BOOKING} WHERE b.id = $1 FOR UPDATE OF b`,
    [id],
  );
  return rows[0] && toBooking(rows[0]);
}

export async function findBookingsByUser(db: Queryable, userId: string): Promise<Booking[]> {
  const { rows } = await db.query<BookingRow>(
    `${SELECT_BOOKING} WHERE b.user_id = $1 ORDER BY b.booked_at DESC`,
    [userId],
  );
  return rows.map(toBooking);
}

export async function markCancelled(db: Queryable, id: string, at: Date): Promise<void> {
  await db.query(`UPDATE bookings SET status = 'cancelled', cancelled_at = $2 WHERE id = $1`, [
    id,
    at,
  ]);
}

export async function hasConfirmedBookings(db: Queryable, eventId: string): Promise<boolean> {
  const { rows } = await db.query<{ exists: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed')`,
    [eventId],
  );
  return rows[0]!.exists;
}
