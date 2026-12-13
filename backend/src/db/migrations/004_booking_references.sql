-- Makes references such as TKT-9F86D081884C. The first 12 digits of a version 4 UUID
-- are all random, so a reference cannot be guessed from the previous one.
CREATE FUNCTION new_reference(prefix TEXT) RETURNS TEXT
LANGUAGE sql VOLATILE AS $$
  SELECT prefix || '-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 12))
$$;

-- Existing bookings get a ticket code and, if they cost anything, a payment ID too.
ALTER TABLE bookings
  ADD COLUMN ticket_code TEXT NOT NULL DEFAULT new_reference('TKT'),
  ADD COLUMN payment_id  TEXT;

UPDATE bookings SET payment_id = new_reference('PAY') WHERE total_price > 0;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_ticket_code_unique UNIQUE (ticket_code),
  ADD CONSTRAINT bookings_payment_id_unique UNIQUE (payment_id),
  ADD CONSTRAINT bookings_payment_id_if_paid CHECK ((total_price > 0) = (payment_id IS NOT NULL));
