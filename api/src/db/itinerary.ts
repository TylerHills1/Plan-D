import type { ItineraryKind, Visibility } from '@plan-d/shared';
import type { JoinedPlaceColumns } from './mappers';
import type { CreatorColumns } from './creator';

export interface ItineraryRow extends JoinedPlaceColumns, CreatorColumns {
  id: string;
  trip_id: string;
  visibility: Visibility;
  owner_id: string | null;
  created_by: string | null;
  kind: ItineraryKind;
  title: string;
  destination_id: string | null;
  place_id: string | null;
  suggestion_id: string | null;
  day_date: string | null;
  start_time: string | null;
  end_time: string | null;
  tz: string | null;
  notes: string | null;
  source_url: string | null;
  created_at: string;
  updated_at: string;
}

/** Fields written on create and on PATCH. Visibility, owner and suggestion link are fixed at creation. */
export interface ItineraryWrite {
  id: string;
  trip_id: string;
  visibility: Visibility;
  owner_id: string | null;
  created_by: string | null;
  kind: ItineraryKind;
  title: string;
  destination_id: string | null;
  place_id: string | null;
  suggestion_id: string | null;
  day_date: string | null;
  start_time: string | null;
  end_time: string | null;
  tz: string | null;
  notes: string | null;
  source_url: string | null;
  created_at: string;
  updated_at: string;
}

const SELECT_ITEM = `SELECT i.id, i.trip_id, i.visibility, i.owner_id, i.created_by, i.kind, i.title, i.destination_id,
    i.place_id, i.suggestion_id, i.day_date, i.start_time, i.end_time, i.tz, i.notes, i.source_url,
    i.created_at, i.updated_at,
    pl.id AS pl_id, pl.level AS pl_level, pl.name AS pl_name, pl.local_name AS pl_local_name,
    pl.country_code AS pl_country_code, pl.lat AS pl_lat, pl.lng AS pl_lng, pl.bbox AS pl_bbox,
    pl.address AS pl_address,
    i.created_by AS creator_id, cu.display_name AS creator_name,
    (cm.user_id IS NULL OR cm.removed_at IS NOT NULL) AS creator_former
  FROM itinerary_items i
  LEFT JOIN places pl ON pl.id = i.place_id
  LEFT JOIN users cu ON cu.id = i.created_by
  LEFT JOIN trip_members cm ON cm.trip_id = i.trip_id AND cm.user_id = i.created_by`;

/**
 * Privacy filter, applied in SQL on every read and write lookup.
 * Other members' private rows never leave the database, so no role can see them.
 */
const VISIBLE_TO_ACTOR = `(i.visibility = 'shared' OR i.owner_id = ?)`;

export async function listItineraryRows(
  db: D1Database,
  tripId: string,
  actorId: string,
  destinationId?: string,
): Promise<ItineraryRow[]> {
  const clauses = ['i.trip_id = ?', VISIBLE_TO_ACTOR];
  const binds: (string | null)[] = [tripId, actorId];
  if (destinationId) {
    clauses.push('i.destination_id = ?');
    binds.push(destinationId);
  }
  const result = await db
    .prepare(
      `${SELECT_ITEM} WHERE ${clauses.join(' AND ')}
       ORDER BY i.day_date IS NULL, i.day_date, i.start_time IS NULL, i.start_time, i.created_at, i.id`,
    )
    .bind(...binds)
    .all<ItineraryRow>();
  return result.results;
}

export function findItineraryRow(
  db: D1Database,
  tripId: string,
  actorId: string,
  id: string,
): Promise<ItineraryRow | null> {
  return db
    .prepare(`${SELECT_ITEM} WHERE i.trip_id = ? AND i.id = ? AND ${VISIBLE_TO_ACTOR}`)
    .bind(tripId, id, actorId)
    .first<ItineraryRow>();
}

export function insertItineraryStatement(db: D1Database, row: ItineraryWrite): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO itinerary_items (id, trip_id, visibility, owner_id, created_by, kind, title, destination_id, place_id,
         suggestion_id, day_date, start_time, end_time, tz, notes, source_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      row.id,
      row.trip_id,
      row.visibility,
      row.owner_id,
      row.created_by,
      row.kind,
      row.title,
      row.destination_id,
      row.place_id,
      row.suggestion_id,
      row.day_date,
      row.start_time,
      row.end_time,
      row.tz,
      row.notes,
      row.source_url,
      row.created_at,
      row.updated_at,
    );
}

export function updateItineraryStatement(db: D1Database, row: ItineraryWrite): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE itinerary_items SET kind = ?, title = ?, destination_id = ?, place_id = ?, day_date = ?,
         start_time = ?, end_time = ?, tz = ?, notes = ?, source_url = ?, updated_at = ?
       WHERE id = ? AND trip_id = ?`,
    )
    .bind(
      row.kind,
      row.title,
      row.destination_id,
      row.place_id,
      row.day_date,
      row.start_time,
      row.end_time,
      row.tz,
      row.notes,
      row.source_url,
      row.updated_at,
      row.id,
      row.trip_id,
    );
}

export function deleteItineraryStatement(db: D1Database, tripId: string, id: string): D1PreparedStatement {
  return db.prepare('DELETE FROM itinerary_items WHERE id = ? AND trip_id = ?').bind(id, tripId);
}

/** The one shared item that already came from this idea, if any. */
export function findSharedItemForSuggestion(
  db: D1Database,
  tripId: string,
  suggestionId: string,
): Promise<{ id: string } | null> {
  return db
    .prepare(
      `SELECT id FROM itinerary_items WHERE trip_id = ? AND suggestion_id = ? AND visibility = 'shared'`,
    )
    .bind(tripId, suggestionId)
    .first<{ id: string }>();
}
