import { can, type ItineraryItemView } from '@plan-d/shared';
import type { ViewerActor } from '../env';
import { toAddedByName } from './creator';
import type { ItineraryRow } from './itinerary';
import { toJoinedPlace } from './mappers';

/** `canEdit` comes from the same `can()` rule the write path uses, so the UI never guesses. */
export function toItineraryView(row: ItineraryRow, actor: ViewerActor): ItineraryItemView {
  return {
    id: row.id,
    tripId: row.trip_id,
    visibility: row.visibility,
    ownerId: row.owner_id,
    addedByName: toAddedByName(row, actor.revealFormerNames ?? false),
    kind: row.kind,
    title: row.title,
    destinationId: row.destination_id,
    placeId: row.place_id,
    place: toJoinedPlace(row),
    suggestionId: row.suggestion_id,
    dayDate: row.day_date,
    startTime: row.start_time,
    endTime: row.end_time,
    tz: row.tz,
    notes: row.notes,
    sourceUrl: row.source_url,
    canEdit: can(actor, 'itinerary.edit', { visibility: row.visibility, itemOwnerId: row.owner_id }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
