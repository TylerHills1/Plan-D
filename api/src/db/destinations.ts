import type { PlaceLevel } from '@plan-d/shared';

export interface DestinationRow {
  id: string;
  trip_id: string;
  sort_order: number;
  arrive_on: string | null;
  depart_on: string | null;
  place_id: string;
  place_level: PlaceLevel;
  place_name: string;
  place_local_name: string | null;
  place_country_code: string | null;
  place_lat: number;
  place_lng: number;
  place_bbox: string | null;
  place_address: string | null;
}

export interface DestinationInsert {
  id: string;
  trip_id: string;
  place_id: string;
  sort_order: number;
  arrive_on: string | null;
  depart_on: string | null;
  created_at: string;
}

const SELECT_DESTINATION = `SELECT d.id, d.trip_id, d.sort_order, d.arrive_on, d.depart_on,
    p.id AS place_id, p.level AS place_level, p.name AS place_name, p.local_name AS place_local_name,
    p.country_code AS place_country_code, p.lat AS place_lat,
    p.lng AS place_lng, p.bbox AS place_bbox, p.address AS place_address
  FROM destinations d
  JOIN places p ON p.id = d.place_id`;

export async function listDestinations(db: D1Database, tripId: string): Promise<DestinationRow[]> {
  const result = await db
    .prepare(`${SELECT_DESTINATION} WHERE d.trip_id = ? ORDER BY d.sort_order ASC`)
    .bind(tripId)
    .all<DestinationRow>();
  return result.results;
}

export function findDestination(db: D1Database, tripId: string, id: string): Promise<DestinationRow | null> {
  return db
    .prepare(`${SELECT_DESTINATION} WHERE d.trip_id = ? AND d.id = ?`)
    .bind(tripId, id)
    .first<DestinationRow>();
}

export function insertDestinationStatement(db: D1Database, row: DestinationInsert): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO destinations (id, trip_id, place_id, sort_order, arrive_on, depart_on, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(row.id, row.trip_id, row.place_id, row.sort_order, row.arrive_on, row.depart_on, row.created_at);
}

export function updateDestinationDatesStatement(
  db: D1Database,
  id: string,
  arriveOn: string | null,
  departOn: string | null,
): D1PreparedStatement {
  return db
    .prepare('UPDATE destinations SET arrive_on = ?, depart_on = ? WHERE id = ?')
    .bind(arriveOn, departOn, id);
}

export function deleteDestinationStatement(db: D1Database, tripId: string, id: string): D1PreparedStatement {
  return db.prepare('DELETE FROM destinations WHERE trip_id = ? AND id = ?').bind(tripId, id);
}

export function setSortOrderStatement(
  db: D1Database,
  tripId: string,
  id: string,
  sortOrder: number,
): D1PreparedStatement {
  return db
    .prepare('UPDATE destinations SET sort_order = ? WHERE trip_id = ? AND id = ?')
    .bind(sortOrder, tripId, id);
}

/** Suggestions, itinerary items and bookings that point at this destination. */
export async function countDestinationReferences(db: D1Database, id: string): Promise<number> {
  const row = await db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM suggestions WHERE destination_id = ?)
            + (SELECT COUNT(*) FROM itinerary_items WHERE destination_id = ?)
            + (SELECT COUNT(*) FROM bookings WHERE destination_id = ?) AS total`,
    )
    .bind(id, id, id)
    .first<{ total: number }>();
  return row?.total ?? 0;
}
