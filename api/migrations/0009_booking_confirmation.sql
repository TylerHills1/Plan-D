-- 0009_booking_confirmation.sql: pasted or extracted confirmation text, plus an optional .pdf/.eml file in R2.
-- Attachment columns are set only by the attachment endpoints, never by booking create or PATCH.

ALTER TABLE bookings ADD COLUMN confirmation_text TEXT;
ALTER TABLE bookings ADD COLUMN attachment_key TEXT;
ALTER TABLE bookings ADD COLUMN attachment_name TEXT;
ALTER TABLE bookings ADD COLUMN attachment_mime TEXT;
