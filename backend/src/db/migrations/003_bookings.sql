CREATE TABLE bookings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  event_id     UUID NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  tickets      INTEGER NOT NULL CHECK (tickets >= 1),
  -- Ticket price at the time of booking x tickets. Never recalculated.
  total_price  NUMERIC(14, 2) NOT NULL CHECK (total_price >= 0),
  status       TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  booked_at    TIMESTAMPTZ NOT NULL,
  cancelled_at TIMESTAMPTZ,
  CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL))
);

CREATE INDEX bookings_user ON bookings (user_id, booked_at DESC);
CREATE INDEX bookings_event ON bookings (event_id);

-- The seat limit applies to what an admin enters. Seats returned by a cancellation may
-- pass it, so the table itself only has to guarantee that seats never go negative.
ALTER TABLE events DROP CONSTRAINT events_seats_available_check;
ALTER TABLE events ADD CONSTRAINT events_seats_not_negative CHECK (seats_available >= 0);
