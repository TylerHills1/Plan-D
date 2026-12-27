CREATE TABLE push_subscriptions (
  id         TEXT PRIMARY KEY,
  trip_id    TEXT NOT NULL REFERENCES trips(id),
  member_id  TEXT NOT NULL REFERENCES users(id),
  endpoint   TEXT NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (member_id, endpoint, trip_id)
);
CREATE INDEX idx_push_subscriptions_trip ON push_subscriptions(trip_id);
