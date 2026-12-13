import type { Queryable } from '../db/database.js';

export interface Summary {
  /** Confirmed bookings of every event, past ones included. */
  ticketsSold: number;
  revenue: number;
  refunded: number;
  /** Seats that can still be booked. */
  seatsLeft: number;
}

export async function readSummary(db: Queryable, now: Date): Promise<Summary> {
  const { rows } = await db.query<Summary>(
    `SELECT COALESCE(sum(tickets) FILTER (WHERE status = 'confirmed'), 0)::int AS "ticketsSold",
            COALESCE(sum(total_price) FILTER (WHERE status = 'confirmed'), 0) AS revenue,
            COALESCE(sum(total_price) FILTER (WHERE refund_id IS NOT NULL), 0) AS refunded,
            (SELECT COALESCE(sum(seats_available), 0)::int FROM events
             WHERE starts_at > $1 AND deleted_at IS NULL AND cancelled_at IS NULL) AS "seatsLeft"
     FROM bookings`,
    [now],
  );
  return rows[0]!;
}
