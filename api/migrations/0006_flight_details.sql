-- 0006_flight_details.sql: flight number and arrival airport for flight bookings. Departure airport uses place_id.

ALTER TABLE bookings ADD COLUMN flight_number TEXT;
ALTER TABLE bookings ADD COLUMN arrival_place_id TEXT REFERENCES places(id);
