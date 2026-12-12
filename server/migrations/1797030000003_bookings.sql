-- Up Migration
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise BIGINT NOT NULL CHECK (unit_price_paise >= 0),
  total_price_paise BIGINT GENERATED ALWAYS AS (unit_price_paise * quantity) STORED NOT NULL,
  status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CANCELLED')),
  booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ DEFAULT NULL,
  CONSTRAINT bookings_cancellation_consistent CHECK (
    (status = 'CONFIRMED' AND cancelled_at IS NULL) OR
    (status = 'CANCELLED' AND cancelled_at IS NOT NULL)
  )
);
CREATE INDEX bookings_user_booked_at_idx ON bookings (user_id, booked_at DESC);
CREATE INDEX bookings_event_id_idx ON bookings (event_id);

-- Down Migration
DROP TABLE bookings;
