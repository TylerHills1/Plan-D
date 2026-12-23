import type { PlaceLevel } from '@plan-d/shared';

export interface PlaceRow {
  id: string;
  level: PlaceLevel;
  name: string;
  local_name: string | null;
  country_code: string | null;
  lat: number;
  lng: number;
  bbox: string | null;
  address: string | null;
  provider_ref: string | null;
  created_by: string | null;
  created_at: string;
}

const COLUMNS =
  'id, level, name, local_name, country_code, lat, lng, bbox, address, provider_ref, created_by, created_at';

export function insertPlaceStatement(db: D1Database, row: PlaceRow): D1PreparedStatement {
  return db
    .prepare(`INSERT INTO places (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(
      row.id,
      row.level,
      row.name,
      row.local_name,
      row.country_code,
      row.lat,
      row.lng,
      row.bbox,
      row.address,
      row.provider_ref,
      row.created_by,
      row.created_at,
    );
}

export function updatePlaceNamesStatement(
  db: D1Database,
  id: string,
  name: string,
  localName: string | null,
  countryCode: string | null,
): D1PreparedStatement {
  return db
    .prepare('UPDATE places SET name = ?, local_name = COALESCE(?, local_name), country_code = COALESCE(?, country_code) WHERE id = ?')
    .bind(name, localName, countryCode, id);
}

export function findPlace(db: D1Database, id: string): Promise<PlaceRow | null> {
  return db.prepare(`SELECT ${COLUMNS} FROM places WHERE id = ?`).bind(id).first<PlaceRow>();
}

export function findPlaceByProviderRef(db: D1Database, providerRef: string): Promise<PlaceRow | null> {
  return db
    .prepare(`SELECT ${COLUMNS} FROM places WHERE provider_ref = ?`)
    .bind(providerRef)
    .first<PlaceRow>();
}

export async function searchPlaces(db: D1Database, query: string): Promise<PlaceRow[]> {
  const result = await db
    .prepare(`SELECT ${COLUMNS} FROM places WHERE name LIKE ? ORDER BY name ASC LIMIT 20`)
    .bind(`%${query}%`)
    .all<PlaceRow>();
  return result.results;
}
