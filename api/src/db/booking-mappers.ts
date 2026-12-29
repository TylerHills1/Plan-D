import { bookingDisplayTitle, can, type BookingView } from '@plan-d/shared';
import type { ViewerActor } from '../env';
import type { BookingRow } from './bookings';
import { toAddedByName } from './creator';
import { toJoinedPlace } from './mappers';

export function parseMemberIds(json: string | null): string[] {
  if (!json) return [];
  return JSON.parse(json) as string[];
}

export function toBookingView(row: BookingRow, actor: ViewerActor): BookingView {
  return {
    id: row.id,
    tripId: row.trip_id,
    visibility: row.visibility,
    sharedMemberIds: parseMemberIds(row.shared_member_ids),
    ownerId: row.owner_id,
    addedByName: toAddedByName(row, actor.revealFormerNames ?? false),
    canEditVisibility: row.owner_id === actor.userId,
    bookingType: row.booking_type,
    title: row.title,
    displayTitle: bookingDisplayTitle({
      title: row.title,
      provider: row.provider,
      suggestionTitle: row.suggestion_title,
      itineraryTitle: row.item_title,
      bookingType: row.booking_type,
    }),
    provider: row.provider,
    reference: row.reference,
    flightNumber: row.flight_number,
    itineraryItemId: row.itinerary_item_id,
    suggestionId: row.suggestion_id,
    destinationId: row.destination_id,
    placeId: row.place_id,
    place: toJoinedPlace(row),
    arrivalPlace: toJoinedPlace({
      pl_id: row.ap_id,
      pl_level: row.ap_level,
      pl_name: row.ap_name,
      pl_local_name: row.ap_local_name,
      pl_country_code: row.ap_country_code,
      pl_lat: row.ap_lat,
      pl_lng: row.ap_lng,
      pl_bbox: row.ap_bbox,
      pl_address: row.ap_address,
    }),
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    tz: row.tz,
    price: row.price_minor !== null && row.currency ? { minor: row.price_minor, currency: row.currency } : null,
    confirmationUrl: row.confirmation_url,
    documentUrl: row.document_url,
    notes: row.notes,
    confirmationText: row.confirmation_text,
    attachmentName: row.attachment_name,
    attachmentMime: row.attachment_mime,
    canEdit: can(actor, 'booking.edit', {
      visibility: row.visibility,
      itemOwnerId: row.owner_id,
      createdBy: row.owner_id ?? undefined,
    }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
