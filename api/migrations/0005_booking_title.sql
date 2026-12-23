-- 0005_booking_title.sql: optional user-entered booking title. The display title is derived in shared/bookings.

ALTER TABLE bookings ADD COLUMN title TEXT;
