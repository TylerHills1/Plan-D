import type { Role } from '@plan-d/shared';

export interface MemberRow {
  trip_id: string;
  user_id: string;
  role: Role;
  departure_place_id: string | null;
  arrival_place_id: string | null;
  joined_at: string;
  removed_at: string | null;
  display_name: string;
}

const SELECT_MEMBER = `SELECT m.trip_id, m.user_id, m.role, m.departure_place_id, m.arrival_place_id,
    m.joined_at, m.removed_at, u.display_name
  FROM trip_members m
  JOIN users u ON u.id = m.user_id`;

export function findActiveMember(db: D1Database, tripId: string, userId: string): Promise<MemberRow | null> {
  return db
    .prepare(`${SELECT_MEMBER} WHERE m.trip_id = ? AND m.user_id = ? AND m.removed_at IS NULL`)
    .bind(tripId, userId)
    .first<MemberRow>();
}

export async function listActiveMembers(db: D1Database, tripId: string): Promise<MemberRow[]> {
  const result = await db
    .prepare(`${SELECT_MEMBER} WHERE m.trip_id = ? AND m.removed_at IS NULL ORDER BY m.joined_at ASC`)
    .bind(tripId)
    .all<MemberRow>();
  return result.results;
}

export async function listActiveMemberIds(db: D1Database, tripId: string): Promise<string[]> {
  const result = await db
    .prepare('SELECT user_id FROM trip_members WHERE trip_id = ? AND removed_at IS NULL')
    .bind(tripId)
    .all<{ user_id: string }>();
  return result.results.map((row) => row.user_id);
}

export function insertMemberStatement(
  db: D1Database,
  tripId: string,
  userId: string,
  role: Role,
  joinedAt: string,
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO trip_members (trip_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (trip_id, user_id) DO UPDATE SET role = excluded.role, joined_at = excluded.joined_at, removed_at = NULL`,
    )
    .bind(tripId, userId, role, joinedAt);
}

export function setMemberRoleStatement(
  db: D1Database,
  tripId: string,
  userId: string,
  role: Role,
): D1PreparedStatement {
  return db
    .prepare('UPDATE trip_members SET role = ? WHERE trip_id = ? AND user_id = ?')
    .bind(role, tripId, userId);
}

export function softRemoveMemberStatement(
  db: D1Database,
  tripId: string,
  userId: string,
  removedAt: string,
): D1PreparedStatement {
  return db
    .prepare('UPDATE trip_members SET removed_at = ? WHERE trip_id = ? AND user_id = ?')
    .bind(removedAt, tripId, userId);
}

export function setTravelStatement(
  db: D1Database,
  tripId: string,
  userId: string,
  departurePlaceId: string | null,
  arrivalPlaceId: string | null,
): D1PreparedStatement {
  return db
    .prepare(
      'UPDATE trip_members SET departure_place_id = ?, arrival_place_id = ? WHERE trip_id = ? AND user_id = ?',
    )
    .bind(departurePlaceId, arrivalPlaceId, tripId, userId);
}
