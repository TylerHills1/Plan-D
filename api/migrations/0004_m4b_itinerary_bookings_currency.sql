-- 0004_m4b_itinerary_bookings_currency.sql: itinerary day/time columns, booking timezone,
-- one shared item per suggestion, ISO country on places, and per-user home currency.

ALTER TABLE itinerary_items ADD COLUMN day_date TEXT;      -- YYYY-MM-DD, local day; NULL = unscheduled
ALTER TABLE itinerary_items ADD COLUMN start_time TEXT;    -- HH:MM, local; NULL = no time (needs day_date)
ALTER TABLE itinerary_items ADD COLUMN end_time TEXT;      -- HH:MM, local
ALTER TABLE itinerary_items DROP COLUMN starts_at;
ALTER TABLE itinerary_items DROP COLUMN ends_at;

CREATE UNIQUE INDEX idx_items_shared_suggestion
  ON itinerary_items(suggestion_id)
  WHERE visibility = 'shared' AND suggestion_id IS NOT NULL;
CREATE INDEX idx_items_trip_day ON itinerary_items(trip_id, day_date);

ALTER TABLE bookings ADD COLUMN tz TEXT;                   -- IANA zone for starts_at / ends_at

ALTER TABLE places ADD COLUMN country_code TEXT;           -- ISO 3166-1 alpha-2, from Nominatim
ALTER TABLE users ADD COLUMN home_currency TEXT;           -- ISO 4217, NULL = derive from locale
