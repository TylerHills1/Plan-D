import type { PlaceLevel, SuggestionStatus, VoteValue } from '@plan-d/shared';

export interface SuggestionRow {
  id: string;
  trip_id: string;
  destination_id: string | null;
  place_id: string | null;
  place_level: PlaceLevel | null;
  place_name: string | null;
  place_local_name: string | null;
  place_country_code: string | null;
  place_lat: number | null;
  place_lng: number | null;
  place_bbox: string | null;
  place_address: string | null;
  category_id: string;
  category_name: string;
  contributor_id: string;
  contributor_name: string;
  title: string;
  description: string | null;
  source_url: string | null;
  price_minor: number | null;
  currency: string | null;
  image_urls: string;
  status: SuggestionStatus;
  decision_note: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
  comment_count: number;
}

export interface VoteRow {
  suggestion_id: string;
  user_id: string;
  display_name: string;
  vote: VoteValue;
  updated_at: string;
}

export interface CommentRow {
  id: string;
  suggestion_id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

/** Fields written on create and on PATCH. The whole row is rewritten from merged values. */
export interface SuggestionWrite {
  id: string;
  trip_id: string;
  contributor_id: string;
  destination_id: string | null;
  place_id: string | null;
  category_id: string;
  title: string;
  description: string | null;
  source_url: string | null;
  price_minor: number | null;
  currency: string | null;
  image_urls: string;
  status: SuggestionStatus;
  created_at: string;
  updated_at: string;
}

const SELECT_SUGGESTION = `SELECT s.id, s.trip_id, s.destination_id, s.place_id, s.category_id,
    pl.level AS place_level, pl.name AS place_name, pl.local_name AS place_local_name,
    pl.country_code AS place_country_code, pl.lat AS place_lat, pl.lng AS place_lng,
    pl.bbox AS place_bbox, pl.address AS place_address,
    c.name AS category_name, s.contributor_id, u.display_name AS contributor_name,
    s.title, s.description, s.source_url, s.price_minor, s.currency, s.image_urls,
    s.status, s.decision_note, s.decided_at, s.created_at, s.updated_at,
    (SELECT COUNT(*) FROM suggestion_comments cm WHERE cm.suggestion_id = s.id) AS comment_count
  FROM suggestions s
  JOIN categories c ON c.id = s.category_id
  JOIN users u ON u.id = s.contributor_id
  LEFT JOIN places pl ON pl.id = s.place_id`;

export interface SuggestionFilters {
  status?: SuggestionStatus;
  destinationId?: string;
}

export async function listSuggestionRows(
  db: D1Database,
  tripId: string,
  filters: SuggestionFilters,
): Promise<SuggestionRow[]> {
  const clauses = ['s.trip_id = ?'];
  const binds: string[] = [tripId];
  if (filters.status) {
    clauses.push('s.status = ?');
    binds.push(filters.status);
  }
  if (filters.destinationId) {
    clauses.push('s.destination_id = ?');
    binds.push(filters.destinationId);
  }
  const result = await db
    .prepare(`${SELECT_SUGGESTION} WHERE ${clauses.join(' AND ')} ORDER BY s.created_at DESC`)
    .bind(...binds)
    .all<SuggestionRow>();
  return result.results;
}

export function findSuggestionRow(db: D1Database, tripId: string, id: string): Promise<SuggestionRow | null> {
  return db.prepare(`${SELECT_SUGGESTION} WHERE s.trip_id = ? AND s.id = ?`).bind(tripId, id).first<SuggestionRow>();
}

/** Votes from active members only. Votes left behind by removed members do not count. */
export async function listVoteRows(db: D1Database, tripId: string): Promise<VoteRow[]> {
  const result = await db
    .prepare(
      `SELECT v.suggestion_id, v.user_id, u.display_name, v.vote, v.updated_at
         FROM suggestion_votes v
         JOIN trip_members m ON m.trip_id = v.trip_id AND m.user_id = v.user_id AND m.removed_at IS NULL
         JOIN users u ON u.id = v.user_id
        WHERE v.trip_id = ?
        ORDER BY v.updated_at ASC`,
    )
    .bind(tripId)
    .all<VoteRow>();
  return result.results;
}

export async function listCommentRows(db: D1Database, suggestionId: string): Promise<CommentRow[]> {
  const result = await db
    .prepare(
      `SELECT c.id, c.suggestion_id, c.author_id, u.display_name AS author_name, c.body, c.created_at
         FROM suggestion_comments c
         JOIN users u ON u.id = c.author_id
        WHERE c.suggestion_id = ?
        ORDER BY c.created_at ASC, c.id ASC`,
    )
    .bind(suggestionId)
    .all<CommentRow>();
  return result.results;
}

export function insertSuggestionStatement(db: D1Database, row: SuggestionWrite): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO suggestions (id, trip_id, contributor_id, destination_id, place_id, category_id, title, description,
         source_url, price_minor, currency, image_urls, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      row.id,
      row.trip_id,
      row.contributor_id,
      row.destination_id,
      row.place_id,
      row.category_id,
      row.title,
      row.description,
      row.source_url,
      row.price_minor,
      row.currency,
      row.image_urls,
      row.status,
      row.created_at,
      row.updated_at,
    );
}

/** Guarded on the status the caller read, so an edit cannot land after a concurrent decision. */
export function updateSuggestionStatement(
  db: D1Database,
  row: SuggestionWrite,
  expectedStatus: SuggestionStatus,
): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE suggestions SET destination_id = ?, place_id = ?, category_id = ?, title = ?, description = ?,
         source_url = ?, price_minor = ?, currency = ?, image_urls = ?, status = ?, updated_at = ?
       WHERE id = ? AND trip_id = ? AND status = ?`,
    )
    .bind(
      row.destination_id,
      row.place_id,
      row.category_id,
      row.title,
      row.description,
      row.source_url,
      row.price_minor,
      row.currency,
      row.image_urls,
      row.status,
      row.updated_at,
      row.id,
      row.trip_id,
      expectedStatus,
    );
}

export function deleteSuggestionStatement(
  db: D1Database,
  tripId: string,
  id: string,
  expectedStatus: SuggestionStatus,
): D1PreparedStatement {
  return db
    .prepare('DELETE FROM suggestions WHERE id = ? AND trip_id = ? AND status = ?')
    .bind(id, tripId, expectedStatus);
}

export function deleteSuggestionChildrenStatements(db: D1Database, tripId: string, id: string): D1PreparedStatement[] {
  return [
    db.prepare('DELETE FROM suggestion_votes WHERE suggestion_id = ? AND trip_id = ?').bind(id, tripId),
    db.prepare('DELETE FROM suggestion_comments WHERE suggestion_id = ? AND trip_id = ?').bind(id, tripId),
  ];
}

/** Itinerary items and bookings that link to this suggestion (M4b tables, FK-checked here). */
export async function countSuggestionReferences(db: D1Database, id: string): Promise<number> {
  const row = await db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM itinerary_items WHERE suggestion_id = ?)
            + (SELECT COUNT(*) FROM bookings WHERE suggestion_id = ?) AS total`,
    )
    .bind(id, id)
    .first<{ total: number }>();
  return row?.total ?? 0;
}

export function insertCommentStatement(
  db: D1Database,
  row: { id: string; trip_id: string; suggestion_id: string; author_id: string; body: string; created_at: string },
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO suggestion_comments (id, trip_id, suggestion_id, author_id, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(row.id, row.trip_id, row.suggestion_id, row.author_id, row.body, row.created_at);
}

/** The first comment moves a proposed suggestion to discussing. Other statuses are untouched. */
export function markDiscussingStatement(db: D1Database, tripId: string, id: string, at: string): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE suggestions SET status = 'discussing', updated_at = ?
       WHERE id = ? AND trip_id = ? AND status = 'proposed'`,
    )
    .bind(at, id, tripId);
}

/**
 * Records or changes a vote only while the suggestion is open. Returns 0 changes once it is decided.
 * Batch with decideSuggestionStatement, which reads the vote rows this statement just wrote.
 */
export function upsertVoteStatement(
  db: D1Database,
  row: { suggestion_id: string; trip_id: string; user_id: string; vote: VoteValue; updated_at: string },
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO suggestion_votes (suggestion_id, trip_id, user_id, vote, updated_at)
       SELECT ?, ?, ?, ?, ?
       WHERE EXISTS (SELECT 1 FROM suggestions WHERE id = ? AND trip_id = ? AND status IN ('proposed', 'discussing'))
       ON CONFLICT (suggestion_id, user_id) DO UPDATE SET vote = excluded.vote, updated_at = excluded.updated_at`,
    )
    .bind(
      row.suggestion_id,
      row.trip_id,
      row.user_id,
      row.vote,
      row.updated_at,
      row.suggestion_id,
      row.trip_id,
    );
}

const ACTIVE_APPROVALS = `(SELECT COUNT(*) FROM suggestion_votes v
    JOIN trip_members m ON m.trip_id = v.trip_id AND m.user_id = v.user_id AND m.removed_at IS NULL
   WHERE v.suggestion_id = suggestions.id AND v.vote = 'approve')`;

const ACTIVE_REJECTS = `(SELECT COUNT(*) FROM suggestion_votes v
    JOIN trip_members m ON m.trip_id = v.trip_id AND m.user_id = v.user_id AND m.removed_at IS NULL
   WHERE v.suggestion_id = suggestions.id AND v.vote = 'reject')`;

/**
 * Applies the decision rule from packages/shared (decisionLimits) in SQL, after the vote write in the same batch.
 * Approved when approvals >= required. Rejected when rejects > maxRejects. Only open suggestions can decide.
 */
export function decideSuggestionStatement(
  db: D1Database,
  args: { tripId: string; id: string; required: number; maxRejects: number; at: string },
): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE suggestions
          SET status = CASE WHEN ${ACTIVE_APPROVALS} >= ? THEN 'approved' ELSE 'rejected' END,
              decided_at = ?, updated_at = ?
        WHERE id = ? AND trip_id = ? AND status IN ('proposed', 'discussing')
          AND (${ACTIVE_APPROVALS} >= ? OR ${ACTIVE_REJECTS} > ?)`,
    )
    .bind(args.required, args.at, args.at, args.id, args.tripId, args.required, args.maxRejects);
}

export function preAgreeStatement(
  db: D1Database,
  args: { tripId: string; id: string; note: string | null; at: string },
): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE suggestions SET status = 'pre_agreed', decided_at = ?, updated_at = ?,
         decision_note = COALESCE(?, decision_note)
       WHERE id = ? AND trip_id = ? AND status IN ('proposed', 'discussing')`,
    )
    .bind(args.at, args.at, args.note, args.id, args.tripId);
}
