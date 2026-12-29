export interface PushSubscriptionRow {
  id: string;
  trip_id: string;
  member_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at: string;
}

export function findPushSubscription(
  db: D1Database,
  tripId: string,
  memberId: string,
  endpoint: string,
): Promise<PushSubscriptionRow | null> {
  return db
    .prepare('SELECT * FROM push_subscriptions WHERE trip_id = ? AND member_id = ? AND endpoint = ?')
    .bind(tripId, memberId, endpoint)
    .first<PushSubscriptionRow>();
}

export function upsertPushSubscriptionStatement(
  db: D1Database,
  row: PushSubscriptionRow,
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO push_subscriptions (id, trip_id, member_id, endpoint, p256dh, auth, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (member_id, endpoint, trip_id) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`,
    )
    .bind(row.id, row.trip_id, row.member_id, row.endpoint, row.p256dh, row.auth, row.created_at);
}

export function deletePushSubscriptionStatement(
  db: D1Database,
  tripId: string,
  memberId: string,
  endpoint: string,
): D1PreparedStatement {
  return db
    .prepare('DELETE FROM push_subscriptions WHERE trip_id = ? AND member_id = ? AND endpoint = ?')
    .bind(tripId, memberId, endpoint);
}

export function deletePushSubscriptionByIdStatement(db: D1Database, id: string): D1PreparedStatement {
  return db.prepare('DELETE FROM push_subscriptions WHERE id = ?').bind(id);
}

export function listMemberPushSubscriptions(
  db: D1Database,
  tripId: string,
  memberId: string,
): Promise<PushSubscriptionRow[]> {
  return db
    .prepare('SELECT * FROM push_subscriptions WHERE trip_id = ? AND member_id = ?')
    .bind(tripId, memberId)
    .all<PushSubscriptionRow>()
    .then((result) => result.results);
}

export function listTripPushSubscriptions(db: D1Database, tripId: string): Promise<PushSubscriptionRow[]> {
  return db
    .prepare('SELECT * FROM push_subscriptions WHERE trip_id = ?')
    .bind(tripId)
    .all<PushSubscriptionRow>()
    .then((result) => result.results);
}
