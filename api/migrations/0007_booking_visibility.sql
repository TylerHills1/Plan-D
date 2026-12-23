-- 0007_booking_visibility.sql: granular booking sharing. Existing 'shared' rows become 'shared_all'.
-- SQLite cannot widen a CHECK constraint, so the table is rebuilt with the same columns.
-- Private bookings keep their owner. Shared bookings may now record their creator in owner_id.

CREATE TABLE bookings_new (
  id                TEXT PRIMARY KEY,
  trip_id           TEXT NOT NULL REFERENCES trips(id),
  visibility        TEXT NOT NULL CHECK (visibility IN ('private','shared_all','shared_current','shared_selected')),
  owner_id          TEXT REFERENCES users(id),     -- creator; required when private
  shared_member_ids TEXT,                          -- JSON array of member user IDs, for shared_current and shared_selected
  booking_type      TEXT NOT NULL CHECK (booking_type IN
                    ('flight','train','bus','stay','activity','restaurant','transfer','other')),
  title             TEXT,
  provider          TEXT,
  reference         TEXT,
  flight_number     TEXT,
  itinerary_item_id TEXT REFERENCES itinerary_items(id),
  suggestion_id     TEXT REFERENCES suggestions(id),
  destination_id    TEXT REFERENCES destinations(id),
  place_id          TEXT REFERENCES places(id),
  arrival_place_id  TEXT REFERENCES places(id),
  starts_at         TEXT,
  ends_at           TEXT,
  tz                TEXT,
  price_minor       INTEGER,
  currency          TEXT,
  confirmation_url  TEXT,
  document_url      TEXT,
  notes             TEXT,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  CHECK (visibility <> 'private' OR owner_id IS NOT NULL)
);

INSERT INTO bookings_new (
  id, trip_id, visibility, owner_id, shared_member_ids, booking_type, title, provider, reference, flight_number,
  itinerary_item_id, suggestion_id, destination_id, place_id, arrival_place_id, starts_at, ends_at, tz,
  price_minor, currency, confirmation_url, document_url, notes, created_at, updated_at
)
SELECT
  id, trip_id,
  CASE WHEN visibility = 'shared' THEN 'shared_all' ELSE 'private' END,
  owner_id, NULL, booking_type, title, provider, reference, flight_number,
  itinerary_item_id, suggestion_id, destination_id, place_id, arrival_place_id, starts_at, ends_at, tz,
  price_minor, currency, confirmation_url, document_url, notes, created_at, updated_at
FROM bookings;

DROP TABLE bookings;
ALTER TABLE bookings_new RENAME TO bookings;
