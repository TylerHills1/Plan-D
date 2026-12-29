import type { BookingType, BookingVisibility } from '@plan-d/shared';
import type { JoinedPlaceColumns } from './mappers';
import type { CreatorColumns } from './creator';

/** Arrival airport columns selected from a second LEFT JOIN as ap_*. All null when the row has none. */
export interface ArrivalPlaceColumns {
  ap_id: string | null;
  ap_level: JoinedPlaceColumns['pl_level'];
  ap_name: string | null;
  ap_local_name: string | null;
  ap_country_code: string | null;
  ap_lat: number | null;
  ap_lng: number | null;
  ap_bbox: string | null;
  ap_address: string | null;
}

export interface BookingRow extends JoinedPlaceColumns, ArrivalPlaceColumns, CreatorColumns {
  id: string;
  trip_id: string;
  visibility: BookingVisibility;
  owner_id: string | null;
  /** JSON array of member user IDs, or null. */
  shared_member_ids: string | null;
  booking_type: BookingType;
  title: string | null;
  provider: string | null;
  reference: string | null;
  flight_number: string | null;
  itinerary_item_id: string | null;
  suggestion_id: string | null;
  destination_id: string | null;
  place_id: string | null;
  arrival_place_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  tz: string | null;
  price_minor: number | null;
  currency: string | null;
  confirmation_url: string | null;
  document_url: string | null;
  notes: string | null;
  confirmation_text: string | null;
  /** R2 object key. Server-only, never sent to clients. */
  attachment_key: string | null;
  attachment_name: string | null;
  attachment_mime: string | null;
  created_at: string;
  updated_at: string;
  /** Linked titles, used only for the display title. Read-only. */
  suggestion_title: string | null;
  item_title: string | null;
}

/** Fields written on create and on PATCH. The creator (owner_id) is fixed at creation. Attachments have their own write. */
export type BookingWrite = Omit<
  BookingRow,
  | keyof JoinedPlaceColumns
  | keyof ArrivalPlaceColumns
  | keyof CreatorColumns
  | 'suggestion_title'
  | 'item_title'
  | 'attachment_key'
  | 'attachment_name'
  | 'attachment_mime'
>;

const SELECT_BOOKING = `SELECT b.id, b.trip_id, b.visibility, b.owner_id, b.shared_member_ids, b.booking_type, b.title,
    b.provider, b.reference,
    b.flight_number, b.itinerary_item_id, b.suggestion_id, b.destination_id, b.place_id, b.arrival_place_id,
    b.starts_at, b.ends_at, b.tz,
    b.price_minor, b.currency, b.confirmation_url, b.document_url, b.notes, b.created_at, b.updated_at,
    b.confirmation_text, b.attachment_key, b.attachment_name, b.attachment_mime,
    (SELECT s.title FROM suggestions s WHERE s.id = b.suggestion_id) AS suggestion_title,
    (SELECT i.title FROM itinerary_items i WHERE i.id = b.itinerary_item_id) AS item_title,
    pl.id AS pl_id, pl.level AS pl_level, pl.name AS pl_name, pl.local_name AS pl_local_name,
    pl.country_code AS pl_country_code, pl.lat AS pl_lat, pl.lng AS pl_lng, pl.bbox AS pl_bbox,
    pl.address AS pl_address,
    ap.id AS ap_id, ap.level AS ap_level, ap.name AS ap_name, ap.local_name AS ap_local_name,
    ap.country_code AS ap_country_code, ap.lat AS ap_lat, ap.lng AS ap_lng, ap.bbox AS ap_bbox,
    ap.address AS ap_address,
    b.owner_id AS creator_id, cu.display_name AS creator_name,
    (cm.user_id IS NULL OR cm.removed_at IS NOT NULL) AS creator_former
  FROM bookings b
  LEFT JOIN places pl ON pl.id = b.place_id
  LEFT JOIN places ap ON ap.id = b.arrival_place_id
  LEFT JOIN users cu ON cu.id = b.owner_id
  LEFT JOIN trip_members cm ON cm.trip_id = b.trip_id AND cm.user_id = b.owner_id`;

/**
 * A booking is visible to its creator, to everyone for shared_all, and to listed members for
 * shared_current and shared_selected. Filtered in SQL, so hidden rows never leave the database.
 * Takes the actor id twice: once for the creator check, once for the member list.
 */
const VISIBLE_TO_ACTOR = `(b.visibility = 'shared_all'
    OR b.owner_id = ?
    OR (b.visibility IN ('shared_current', 'shared_selected')
        AND EXISTS (SELECT 1 FROM json_each(b.shared_member_ids) AS m WHERE m.value = ?)))`;

export async function listBookingRows(db: D1Database, tripId: string, actorId: string): Promise<BookingRow[]> {
  const result = await db
    .prepare(`${SELECT_BOOKING} WHERE b.trip_id = ? AND ${VISIBLE_TO_ACTOR} ORDER BY b.starts_at IS NULL, b.starts_at, b.created_at, b.id`)
    .bind(tripId, actorId, actorId)
    .all<BookingRow>();
  return result.results;
}

export function findBookingRow(db: D1Database, tripId: string, actorId: string, id: string): Promise<BookingRow | null> {
  return db
    .prepare(`${SELECT_BOOKING} WHERE b.trip_id = ? AND b.id = ? AND ${VISIBLE_TO_ACTOR}`)
    .bind(tripId, id, actorId, actorId)
    .first<BookingRow>();
}

export function insertBookingStatement(db: D1Database, row: BookingWrite): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO bookings (id, trip_id, visibility, owner_id, shared_member_ids, booking_type, title, provider, reference,
         flight_number, itinerary_item_id, suggestion_id, destination_id, place_id, arrival_place_id, starts_at, ends_at, tz,
         price_minor, currency, confirmation_url, document_url, notes, confirmation_text, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      row.id,
      row.trip_id,
      row.visibility,
      row.owner_id,
      row.shared_member_ids,
      row.booking_type,
      row.title,
      row.provider,
      row.reference,
      row.flight_number,
      row.itinerary_item_id,
      row.suggestion_id,
      row.destination_id,
      row.place_id,
      row.arrival_place_id,
      row.starts_at,
      row.ends_at,
      row.tz,
      row.price_minor,
      row.currency,
      row.confirmation_url,
      row.document_url,
      row.notes,
      row.confirmation_text,
      row.created_at,
      row.updated_at,
    );
}

export function updateBookingStatement(db: D1Database, row: BookingWrite): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE bookings SET visibility = ?, shared_member_ids = ?, booking_type = ?, title = ?, provider = ?, reference = ?,
         flight_number = ?, itinerary_item_id = ?, suggestion_id = ?, destination_id = ?, place_id = ?, arrival_place_id = ?,
         starts_at = ?, ends_at = ?, tz = ?, price_minor = ?, currency = ?, confirmation_url = ?, document_url = ?, notes = ?,
         confirmation_text = ?, updated_at = ?
       WHERE id = ? AND trip_id = ?`,
    )
    .bind(
      row.visibility,
      row.shared_member_ids,
      row.booking_type,
      row.title,
      row.provider,
      row.reference,
      row.flight_number,
      row.itinerary_item_id,
      row.suggestion_id,
      row.destination_id,
      row.place_id,
      row.arrival_place_id,
      row.starts_at,
      row.ends_at,
      row.tz,
      row.price_minor,
      row.currency,
      row.confirmation_url,
      row.document_url,
      row.notes,
      row.confirmation_text,
      row.updated_at,
      row.id,
      row.trip_id,
    );
}

export interface AttachmentWrite {
  tripId: string;
  id: string;
  key: string | null;
  name: string | null;
  mime: string | null;
  confirmationText: string | null;
  updatedAt: string;
}

export function setAttachmentStatement(db: D1Database, write: AttachmentWrite): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE bookings SET attachment_key = ?, attachment_name = ?, attachment_mime = ?, confirmation_text = ?, updated_at = ?
       WHERE id = ? AND trip_id = ?`,
    )
    .bind(
      write.key,
      write.name,
      write.mime,
      write.confirmationText,
      write.updatedAt,
      write.id,
      write.tripId,
    );
}

export function deleteBookingStatement(db: D1Database, tripId: string, id: string): D1PreparedStatement {
  return db.prepare('DELETE FROM bookings WHERE id = ? AND trip_id = ?').bind(id, tripId);
}
