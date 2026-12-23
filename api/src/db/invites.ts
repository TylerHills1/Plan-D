import type { Role } from '@plan-d/shared';

export interface InviteRow {
  id: string;
  trip_id: string;
  token_hash: string;
  role: Role;
  created_by: string;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

const COLUMNS = 'id, trip_id, token_hash, role, created_by, expires_at, revoked_at, created_at';

export function insertInviteStatement(db: D1Database, row: InviteRow): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO trip_invites (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      row.id,
      row.trip_id,
      row.token_hash,
      row.role,
      row.created_by,
      row.expires_at,
      row.revoked_at,
      row.created_at,
    );
}

export async function listInvites(db: D1Database, tripId: string): Promise<InviteRow[]> {
  const result = await db
    .prepare(`SELECT ${COLUMNS} FROM trip_invites WHERE trip_id = ? ORDER BY created_at DESC`)
    .bind(tripId)
    .all<InviteRow>();
  return result.results;
}

export function findInviteInTrip(db: D1Database, tripId: string, id: string): Promise<InviteRow | null> {
  return db
    .prepare(`SELECT ${COLUMNS} FROM trip_invites WHERE trip_id = ? AND id = ?`)
    .bind(tripId, id)
    .first<InviteRow>();
}

export function findInviteByHash(db: D1Database, tokenHash: string): Promise<InviteRow | null> {
  return db
    .prepare(`SELECT ${COLUMNS} FROM trip_invites WHERE token_hash = ?`)
    .bind(tokenHash)
    .first<InviteRow>();
}

export function revokeInviteStatement(db: D1Database, id: string, revokedAt: string): D1PreparedStatement {
  return db
    .prepare('UPDATE trip_invites SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
    .bind(revokedAt, id);
}
