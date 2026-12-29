import {
  can,
  isAgreedSuggestion,
  scheduleError,
  type Actor,
  type CreateItineraryInput,
  type ItineraryItemView,
  type UpdateItineraryInput,
} from '@plan-d/shared';
import { toItineraryView } from '../db/itinerary-mappers';
import {
  deleteItineraryStatement,
  findItineraryRow,
  findSharedItemForSuggestion,
  insertItineraryStatement,
  listItineraryRows,
  updateItineraryStatement,
  type ItineraryRow,
} from '../db/itinerary';
import { findDestination } from '../db/destinations';
import { findPlace } from '../db/places';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { requireSuggestion } from './suggestions';

async function assertDestinationAndPlace(
  db: D1Database,
  tripId: string,
  destinationId: string | null,
  placeId: string | null,
): Promise<void> {
  if (destinationId && !(await findDestination(db, tripId, destinationId))) {
    throw new ApiError(404, 'destination_not_found', 'Destination not found');
  }
  if (placeId && !(await findPlace(db, placeId))) {
    throw new ApiError(404, 'place_not_found', 'Place not found');
  }
}

async function requireVisibleItem(db: D1Database, actor: Actor, id: string): Promise<ItineraryRow> {
  const row = await findItineraryRow(db, actor.tripId, actor.userId, id);
  if (!row) throw new ApiError(404, 'not_found', 'Itinerary item not found');
  return row;
}

export async function listItinerary(
  db: D1Database,
  actor: Actor,
  destinationId?: string,
): Promise<ItineraryItemView[]> {
  const rows = await listItineraryRows(db, actor.tripId, actor.userId, destinationId);
  return rows.map((row) => toItineraryView(row, actor));
}

export async function createItineraryItem(
  db: D1Database,
  actor: Actor,
  input: CreateItineraryInput,
): Promise<ItineraryItemView> {
  const shared = input.visibility === 'shared';
  if (shared && !can(actor, 'itinerary.create.shared')) {
    throw new ApiError(403, 'forbidden', 'Only owners and admins can add to the shared plan');
  }

  let title = input.title;
  let destinationId = input.destinationId ?? null;
  let placeId = input.placeId ?? null;
  const suggestionId = input.suggestionId ?? null;

  if (suggestionId) {
    const suggestion = await requireSuggestion(db, actor.tripId, suggestionId);
    if (!isAgreedSuggestion(suggestion.status)) {
      throw new ApiError(409, 'suggestion_not_agreed', 'Only approved or pre-agreed ideas can be added to the itinerary');
    }
    if (shared && (await findSharedItemForSuggestion(db, actor.tripId, suggestionId))) {
      throw new ApiError(409, 'already_in_shared_plan', 'This idea is already in the shared plan');
    }
    title = suggestion.title;
    destinationId = suggestion.destination_id;
    placeId = suggestion.place_id;
  }
  await assertDestinationAndPlace(db, actor.tripId, destinationId, placeId);

  const id = ulid();
  const now = nowIso();
  await insertItineraryStatement(db, {
    id,
    trip_id: actor.tripId,
    visibility: input.visibility,
    owner_id: shared ? null : actor.userId,
    created_by: actor.userId,
    kind: input.kind,
    title,
    destination_id: destinationId,
    place_id: placeId,
    suggestion_id: suggestionId,
    day_date: input.dayDate ?? null,
    start_time: input.startTime ?? null,
    end_time: input.endTime ?? null,
    tz: input.tz ?? null,
    notes: input.notes ?? null,
    source_url: input.sourceUrl ?? null,
    created_at: now,
    updated_at: now,
  }).run();

  const created = await requireVisibleItem(db, actor, id);
  return toItineraryView(created, actor);
}

export async function updateItineraryItem(
  db: D1Database,
  actor: Actor,
  id: string,
  input: UpdateItineraryInput,
): Promise<ItineraryItemView> {
  const row = await requireVisibleItem(db, actor, id);
  if (!can(actor, 'itinerary.edit', { visibility: row.visibility, itemOwnerId: row.owner_id })) {
    throw new ApiError(403, 'forbidden', 'You cannot edit this item');
  }

  const next = {
    kind: input.kind ?? row.kind,
    title: input.title ?? row.title,
    destination_id: input.destinationId !== undefined ? input.destinationId : row.destination_id,
    place_id: input.placeId !== undefined ? input.placeId : row.place_id,
    day_date: input.dayDate !== undefined ? input.dayDate : row.day_date,
    start_time: input.startTime !== undefined ? input.startTime : row.start_time,
    end_time: input.endTime !== undefined ? input.endTime : row.end_time,
    tz: input.tz !== undefined ? input.tz : row.tz,
    notes: input.notes !== undefined ? input.notes : row.notes,
    source_url: input.sourceUrl !== undefined ? input.sourceUrl : row.source_url,
  };

  const problem = scheduleError({ dayDate: next.day_date, startTime: next.start_time, endTime: next.end_time });
  if (problem) throw new ApiError(400, 'invalid_schedule', problem);
  if (next.destination_id !== row.destination_id || next.place_id !== row.place_id) {
    await assertDestinationAndPlace(db, actor.tripId, next.destination_id, next.place_id);
  }

  await updateItineraryStatement(db, { ...toWriteRow(row), ...next, updated_at: nowIso() }).run();
  const updated = await requireVisibleItem(db, actor, id);
  return toItineraryView(updated, actor);
}

export async function deleteItineraryItem(db: D1Database, actor: Actor, id: string): Promise<void> {
  const row = await requireVisibleItem(db, actor, id);
  if (!can(actor, 'itinerary.edit', { visibility: row.visibility, itemOwnerId: row.owner_id })) {
    throw new ApiError(403, 'forbidden', 'You cannot delete this item');
  }
  await deleteItineraryStatement(db, actor.tripId, id).run();
}

function toWriteRow(row: ItineraryRow) {
  return {
    id: row.id,
    trip_id: row.trip_id,
    visibility: row.visibility,
    owner_id: row.owner_id,
    created_by: row.created_by,
    kind: row.kind,
    title: row.title,
    destination_id: row.destination_id,
    place_id: row.place_id,
    suggestion_id: row.suggestion_id,
    day_date: row.day_date,
    start_time: row.start_time,
    end_time: row.end_time,
    tz: row.tz,
    notes: row.notes,
    source_url: row.source_url,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
