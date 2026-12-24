import {
  can,
  isAgreedSuggestion,
  type Actor,
  type BookingView,
  type BookingVisibility,
  type CreateBookingInput,
  type UpdateBookingInput,
} from '@plan-d/shared';
import { parseMemberIds, toBookingView } from '../db/booking-mappers';
import {
  deleteBookingStatement,
  findBookingRow,
  insertBookingStatement,
  listBookingRows,
  updateBookingStatement,
  type BookingRow,
  type BookingWrite,
} from '../db/bookings';
import { findDestination } from '../db/destinations';
import { listActiveMemberIds } from '../db/members';
import { findItineraryRow } from '../db/itinerary';
import { findPlace } from '../db/places';
import { bookingFilesPrefix, deleteObjectsWithPrefix } from '../lib/attachments';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { requireSuggestion } from './suggestions';

/**
 * Checks the links a booking points at. A booking never changes a suggestion's status.
 * A non-private booking may not point at a private itinerary item, so the item's details never reach the group.
 */
async function assertLinks(
  db: D1Database,
  actor: Actor,
  visibility: BookingVisibility,
  links: {
    itineraryItemId: string | null;
    suggestionId: string | null;
    destinationId: string | null;
    placeId: string | null;
    arrivalPlaceId: string | null;
  },
): Promise<void> {
  if (links.itineraryItemId) {
    const item = await findItineraryRow(db, actor.tripId, actor.userId, links.itineraryItemId);
    if (!item) throw new ApiError(404, 'itinerary_item_not_found', 'Itinerary item not found');
    if (visibility !== 'private' && item.visibility === 'private') {
      throw new ApiError(400, 'shared_booking_private_item', 'A shared booking cannot link to a private itinerary item');
    }
  }
  if (links.suggestionId) {
    const suggestion = await requireSuggestion(db, actor.tripId, links.suggestionId);
    if (!isAgreedSuggestion(suggestion.status)) {
      throw new ApiError(409, 'suggestion_not_agreed', 'Bookings can link only to approved or pre-agreed ideas');
    }
  }
  if (links.destinationId && !(await findDestination(db, actor.tripId, links.destinationId))) {
    throw new ApiError(404, 'destination_not_found', 'Destination not found');
  }
  if (links.placeId && !(await findPlace(db, links.placeId))) {
    throw new ApiError(404, 'place_not_found', 'Place not found');
  }
  if (links.arrivalPlaceId && !(await findPlace(db, links.arrivalPlaceId))) {
    throw new ApiError(404, 'place_not_found', 'Arrival airport not found');
  }
}

/**
 * Works out the member list a booking is shared with, or null when no list applies.
 * shared_current snapshots the active members at save time, so later joiners are excluded.
 * It keeps the existing snapshot when the visibility was already shared_current.
 */
async function resolveSharedMemberIds(
  db: D1Database,
  actor: Actor,
  visibility: BookingVisibility,
  requested: string[] | null | undefined,
  current: { visibility: BookingVisibility | null; memberIds: string[] },
): Promise<string[] | null> {
  if (visibility === 'private' || visibility === 'shared_all') return null;

  const members = await listActiveMemberIds(db, actor.tripId);

  if (visibility === 'shared_current') {
    return current.visibility === 'shared_current' ? current.memberIds : members;
  }

  const ids =
    requested ?? (current.visibility === 'shared_selected' ? current.memberIds : null);
  if (!ids || ids.length === 0) {
    throw new ApiError(400, 'shared_members_required', 'Choose at least one member to share with');
  }
  const unique = [...new Set(ids)];
  if (unique.some((id) => !members.includes(id))) {
    throw new ApiError(400, 'unknown_member', 'Shared members must be active trip members');
  }
  return unique;
}

function sameMemberIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

export async function requireVisibleBooking(db: D1Database, actor: Actor, id: string): Promise<BookingRow> {
  const row = await findBookingRow(db, actor.tripId, actor.userId, id);
  if (!row) throw new ApiError(404, 'not_found', 'Booking not found');
  return row;
}

export function assertCanEditBooking(actor: Actor, row: BookingRow, message = 'You cannot edit this booking'): void {
  if (!can(actor, 'booking.edit', { visibility: row.visibility, itemOwnerId: row.owner_id, createdBy: row.owner_id ?? undefined })) {
    throw new ApiError(403, 'forbidden', message);
  }
}

export async function listBookings(db: D1Database, actor: Actor): Promise<BookingView[]> {
  const rows = await listBookingRows(db, actor.tripId, actor.userId);
  return rows.map((row) => toBookingView(row, actor));
}

/** When a booking is created without a place, it takes the linked destination's place, then the linked idea's place. */
async function inheritedPlaceId(
  db: D1Database,
  actor: Actor,
  links: { suggestionId: string | null; destinationId: string | null },
): Promise<string | null> {
  if (links.destinationId) {
    const destination = await findDestination(db, actor.tripId, links.destinationId);
    if (destination) return destination.place_id;
  }
  if (links.suggestionId) {
    const suggestion = await requireSuggestion(db, actor.tripId, links.suggestionId);
    if (suggestion.place_id) return suggestion.place_id;
  }
  return null;
}

export async function createBooking(db: D1Database, actor: Actor, input: CreateBookingInput): Promise<BookingView> {
  const visibility = input.visibility;
  const action = visibility === 'private' ? 'booking.create.private' : 'booking.create.shared';
  if (!can(actor, action)) {
    throw new ApiError(403, 'forbidden', 'You cannot add this booking');
  }

  const sharedMemberIds = await resolveSharedMemberIds(db, actor, visibility, input.sharedMemberIds, {
    visibility: null,
    memberIds: [],
  });

  const linkIds = {
    suggestionId: input.suggestionId ?? null,
    destinationId: input.destinationId ?? null,
  };
  const links = {
    itineraryItemId: input.itineraryItemId ?? null,
    ...linkIds,
    placeId: input.placeId !== undefined ? input.placeId : await inheritedPlaceId(db, actor, linkIds),
    arrivalPlaceId: input.arrivalPlaceId ?? null,
  };
  await assertLinks(db, actor, visibility, links);

  const id = ulid();
  const now = nowIso();
  await insertBookingStatement(db, {
    id,
    trip_id: actor.tripId,
    visibility,
    owner_id: actor.userId,
    shared_member_ids: sharedMemberIds ? JSON.stringify(sharedMemberIds) : null,
    booking_type: input.bookingType,
    title: input.title ?? null,
    provider: input.provider ?? null,
    reference: input.reference ?? null,
    flight_number: input.flightNumber ?? null,
    itinerary_item_id: links.itineraryItemId,
    suggestion_id: links.suggestionId,
    destination_id: links.destinationId,
    place_id: links.placeId,
    arrival_place_id: links.arrivalPlaceId,
    starts_at: input.startsAt ?? null,
    ends_at: input.endsAt ?? null,
    tz: input.tz ?? null,
    price_minor: input.price?.minor ?? null,
    currency: input.price?.currency ?? null,
    confirmation_url: input.confirmationUrl ?? null,
    document_url: input.documentUrl ?? null,
    notes: input.notes ?? null,
    confirmation_text: input.confirmationText ?? null,
    created_at: now,
    updated_at: now,
  }).run();

  return toBookingView(await requireVisibleBooking(db, actor, id), actor);
}

export async function updateBooking(
  db: D1Database,
  actor: Actor,
  id: string,
  input: UpdateBookingInput,
): Promise<BookingView> {
  const row = await requireVisibleBooking(db, actor, id);
  assertCanEditBooking(actor, row);

  const visibility = input.visibility ?? row.visibility;
  const currentMemberIds = parseMemberIds(row.shared_member_ids);
  const sharedMemberIds = await resolveSharedMemberIds(db, actor, visibility, input.sharedMemberIds, {
    visibility: row.visibility,
    memberIds: currentMemberIds,
  });
  const nextMemberIds = sharedMemberIds ?? [];
  const sharingChanged = visibility !== row.visibility || !sameMemberIds(nextMemberIds, currentMemberIds);
  if (sharingChanged && !can(actor, 'booking.change_visibility', { itemOwnerId: row.owner_id })) {
    throw new ApiError(403, 'forbidden', 'Only the creator can change who sees this booking');
  }

  const links = {
    itineraryItemId: input.itineraryItemId !== undefined ? input.itineraryItemId : row.itinerary_item_id,
    suggestionId: input.suggestionId !== undefined ? input.suggestionId : row.suggestion_id,
    destinationId: input.destinationId !== undefined ? input.destinationId : row.destination_id,
    placeId: input.placeId !== undefined ? input.placeId : row.place_id,
    arrivalPlaceId: input.arrivalPlaceId !== undefined ? input.arrivalPlaceId : row.arrival_place_id,
  };
  if (
    sharingChanged ||
    links.itineraryItemId !== row.itinerary_item_id ||
    links.suggestionId !== row.suggestion_id ||
    links.destinationId !== row.destination_id ||
    links.placeId !== row.place_id ||
    links.arrivalPlaceId !== row.arrival_place_id
  ) {
    await assertLinks(db, actor, visibility, links);
  }

  const next: BookingWrite = {
    id: row.id,
    trip_id: row.trip_id,
    visibility,
    owner_id: row.owner_id,
    shared_member_ids: sharedMemberIds ? JSON.stringify(sharedMemberIds) : null,
    booking_type: input.bookingType ?? row.booking_type,
    title: input.title !== undefined ? input.title : row.title,
    provider: input.provider !== undefined ? input.provider : row.provider,
    reference: input.reference !== undefined ? input.reference : row.reference,
    flight_number: input.flightNumber !== undefined ? input.flightNumber : row.flight_number,
    itinerary_item_id: links.itineraryItemId,
    suggestion_id: links.suggestionId,
    destination_id: links.destinationId,
    place_id: links.placeId,
    arrival_place_id: links.arrivalPlaceId,
    starts_at: input.startsAt !== undefined ? input.startsAt : row.starts_at,
    ends_at: input.endsAt !== undefined ? input.endsAt : row.ends_at,
    tz: input.tz !== undefined ? input.tz : row.tz,
    price_minor: input.price !== undefined ? (input.price?.minor ?? null) : row.price_minor,
    currency: input.price !== undefined ? (input.price?.currency ?? null) : row.currency,
    confirmation_url: input.confirmationUrl !== undefined ? input.confirmationUrl : row.confirmation_url,
    document_url: input.documentUrl !== undefined ? input.documentUrl : row.document_url,
    notes: input.notes !== undefined ? input.notes : row.notes,
    confirmation_text: input.confirmationText !== undefined ? input.confirmationText : row.confirmation_text,
    created_at: row.created_at,
    updated_at: nowIso(),
  };

  await updateBookingStatement(db, next).run();
  return toBookingView(await requireVisibleBooking(db, actor, id), actor);
}

export async function deleteBooking(db: D1Database, bucket: R2Bucket, actor: Actor, id: string): Promise<void> {
  const row = await requireVisibleBooking(db, actor, id);
  assertCanEditBooking(actor, row, 'You cannot delete this booking');
  await deleteBookingStatement(db, actor.tripId, id).run();
  // The row is gone, so a failed file cleanup leaves only unreferenced objects behind.
  await deleteObjectsWithPrefix(bucket, bookingFilesPrefix(actor.tripId, id)).catch((error: unknown) => {
    console.error('booking file cleanup failed', error);
  });
}
