export interface CategoryRow {
  id: string;
  trip_id: string | null;
  parent_id: string | null;
  name: string;
  sort_order: number;
}

const COLUMNS = 'id, trip_id, parent_id, name, sort_order';

/** System defaults, plus the trip's custom categories when tripId is given. */
export async function listCategories(db: D1Database, tripId: string | null): Promise<CategoryRow[]> {
  const result = tripId
    ? await db
        .prepare(
          `SELECT ${COLUMNS} FROM categories WHERE trip_id IS NULL OR trip_id = ?
           ORDER BY (trip_id IS NOT NULL), sort_order, name`,
        )
        .bind(tripId)
        .all<CategoryRow>()
    : await db
        .prepare(`SELECT ${COLUMNS} FROM categories WHERE trip_id IS NULL ORDER BY sort_order, name`)
        .all<CategoryRow>();
  return result.results;
}

/** A category usable by this trip: a system default or one of the trip's own. */
export function findVisibleCategory(db: D1Database, tripId: string, id: string): Promise<CategoryRow | null> {
  return db
    .prepare(`SELECT ${COLUMNS} FROM categories WHERE id = ? AND (trip_id IS NULL OR trip_id = ?)`)
    .bind(id, tripId)
    .first<CategoryRow>();
}

export function insertCategoryStatement(
  db: D1Database,
  row: { id: string; trip_id: string; parent_id: string | null; name: string },
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO categories (id, trip_id, parent_id, name, sort_order)
       VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM categories WHERE trip_id = ?))`,
    )
    .bind(row.id, row.trip_id, row.parent_id, row.name, row.trip_id);
}
