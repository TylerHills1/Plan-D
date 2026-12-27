import type { Role, TripStatus, ThresholdType } from '@plan-d/shared';

export interface TripRow {
  id: string;
  owner_id: string;
  title: string;
  status: TripStatus;
  start_date: string | null;
  end_date: string | null;
  initial_bbox: string | null;
  starting_place_id: string | null;
  approval_threshold_type: ThresholdType;
  approval_threshold_value: number | null;
  created_at: string;
  updated_at: string;
}

export interface TripListRow extends TripRow {
  role: Role;
}

const COLUMNS = [
  'id',
  'owner_id',
  'title',
  'status',
  'start_date',
  'end_date',
  'initial_bbox',
  'starting_place_id',
  'approval_threshold_type',
  'approval_threshold_value',
  'created_at',
  'updated_at',
];

export function insertTripStatement(db: D1Database, row: TripRow): D1PreparedStatement {
  const placeholders = COLUMNS.map(() => '?').join(', ');
  return db
    .prepare(`INSERT INTO trips (${COLUMNS.join(', ')}) VALUES (${placeholders})`)
    .bind(
      row.id,
      row.owner_id,
      row.title,
      row.status,
      row.start_date,
      row.end_date,
      row.initial_bbox,
      row.starting_place_id,
      row.approval_threshold_type,
      row.approval_threshold_value,
      row.created_at,
      row.updated_at,
    );
}

export function updateTripStatement(db: D1Database, row: TripRow): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE trips SET title = ?, status = ?, start_date = ?, end_date = ?, initial_bbox = ?,
         starting_place_id = ?, approval_threshold_type = ?, approval_threshold_value = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      row.title,
      row.status,
      row.start_date,
      row.end_date,
      row.initial_bbox,
      row.starting_place_id,
      row.approval_threshold_type,
      row.approval_threshold_value,
      row.updated_at,
      row.id,
    );
}

/**
 * Every trip-scoped row, children before parents so foreign keys hold at each step.
 * Shared `places` and `users` are not touched. Run as one D1 batch, which is atomic.
 */
export function deleteTripRowsStatements(db: D1Database, tripId: string): D1PreparedStatement[] {
  const tables = [
    'bookings',
    'itinerary_items',
    'suggestion_votes',
    'suggestion_comments',
    'suggestions',
    'destinations',
    'trip_invites',
    'push_subscriptions',
    'trip_members',
  ];
  return [
    ...tables.map((table) => db.prepare(`DELETE FROM ${table} WHERE trip_id = ?`).bind(tripId)),
    db.prepare('DELETE FROM categories WHERE trip_id = ?').bind(tripId),
    db.prepare('DELETE FROM trips WHERE id = ?').bind(tripId),
  ];
}

export function findTrip(db: D1Database, id: string): Promise<TripRow | null> {
  return db.prepare(`SELECT ${COLUMNS.join(', ')} FROM trips WHERE id = ?`).bind(id).first<TripRow>();
}

export async function listTripsForUser(db: D1Database, userId: string): Promise<TripListRow[]> {
  const columns = COLUMNS.map((column) => `t.${column}`).join(', ');
  const result = await db
    .prepare(
      `SELECT ${columns}, m.role
         FROM trips t
         JOIN trip_members m ON m.trip_id = t.id
        WHERE m.user_id = ? AND m.removed_at IS NULL
        ORDER BY t.created_at DESC`,
    )
    .bind(userId)
    .all<TripListRow>();
  return result.results;
}
