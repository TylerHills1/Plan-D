-- 0002_place_local_name.sql: native-script place name (for example 東京都) alongside the English name.

ALTER TABLE places ADD COLUMN local_name TEXT;
