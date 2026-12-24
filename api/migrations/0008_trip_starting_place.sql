-- 0008_trip_starting_place.sql: the holiday destination place, kept separate from departure travel.
ALTER TABLE trips ADD COLUMN starting_place_id TEXT REFERENCES places(id);
