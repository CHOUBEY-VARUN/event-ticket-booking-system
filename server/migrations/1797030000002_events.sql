-- Up Migration
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (name ~ '[^[:space:]]'),
  venue TEXT NOT NULL CHECK (venue ~ '[^[:space:]]'),
  category TEXT NOT NULL CHECK (category ~ '[^[:space:]]'),
  starts_at TIMESTAMPTZ NOT NULL,
  ticket_price_paise BIGINT NOT NULL CHECK (ticket_price_paise >= 0),
  total_seats INTEGER NOT NULL CHECK (total_seats >= 0),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ DEFAULT NULL,
  CONSTRAINT events_code_normalized CHECK (
    event_code ~ '[^[:space:]]' AND event_code = upper(btrim(event_code))
  )
);
CREATE INDEX events_starts_at_idx ON events (starts_at);

-- Down Migration
DROP TABLE events;
