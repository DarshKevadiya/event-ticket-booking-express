-- An event called off by an admin. It stays visible to admins and in booking history.
ALTER TABLE events ADD COLUMN cancelled_at TIMESTAMPTZ;

ALTER TABLE bookings
  ADD COLUMN cancelled_by TEXT CHECK (cancelled_by IN ('user', 'admin')),
  ADD COLUMN refund_id    TEXT CONSTRAINT bookings_refund_id_unique UNIQUE;

-- Until now only the user who booked could cancel.
UPDATE bookings
SET cancelled_by = 'user',
    refund_id = CASE WHEN payment_id IS NOT NULL THEN new_reference('RFD') END
WHERE status = 'cancelled';

-- Every cancelled booking that was paid for has a refund, and no other booking does.
ALTER TABLE bookings
  ADD CONSTRAINT bookings_cancelled_by_someone
    CHECK ((status = 'cancelled') = (cancelled_by IS NOT NULL)),
  ADD CONSTRAINT bookings_refunded_if_cancelled
    CHECK ((status = 'cancelled' AND payment_id IS NOT NULL) = (refund_id IS NOT NULL));
