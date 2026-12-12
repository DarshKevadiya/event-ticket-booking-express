CREATE TABLE events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT NOT NULL,
  name            TEXT NOT NULL,
  venue           TEXT NOT NULL,
  category        TEXT NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre')),
  starts_at       TIMESTAMPTZ NOT NULL,
  price           NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  seats_available INTEGER NOT NULL CHECK (seats_available BETWEEN 0 AND 1000000),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Deleted events are hidden, not removed, so past bookings keep their event.
  deleted_at      TIMESTAMPTZ
);

-- A deleted event gives its code back.
CREATE UNIQUE INDEX events_code_unique ON events (code) WHERE deleted_at IS NULL;
CREATE INDEX events_starts_at ON events (starts_at) WHERE deleted_at IS NULL;
