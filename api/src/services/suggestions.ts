import {
  can,
  type Actor,
  type CreateSuggestionInput,
  type SuggestionListQuery,
  type SuggestionView,
  type Threshold,
  type UpdateSuggestionInput,
} from '@plan-d/shared';
import { findVisibleCategory } from '../db/categories';
import { toThreshold } from '../db/mappers';
import { findDestination } from '../db/destinations';
import { findPlace } from '../db/places';
import { listActiveMembers } from '../db/members';
import { findTrip } from '../db/trips';
import {
  countSuggestionReferences,
  deleteSuggestionChildrenStatements,
  deleteSuggestionStatement,
  findSuggestionRow,
  insertSuggestionStatement,
  listSuggestionRows,
  listVoteRows,
  updateSuggestionStatement,
  type SuggestionRow,
  type SuggestionWrite,
} from '../db/suggestions';
import { toSuggestionView } from '../db/suggestion-mappers';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';

export interface TripVoteContext {
  eligible: number;
  threshold: Threshold;
}

/** Eligible voters are active members. Thresholds come from the trip row. */
export async function loadVoteContext(db: D1Database, tripId: string): Promise<TripVoteContext> {
  const trip = await findTrip(db, tripId);
  if (!trip) throw new ApiError(404, 'not_found', 'Trip not found');
  const members = await listActiveMembers(db, tripId);
  return { eligible: members.length, threshold: toThreshold(trip) };
}

export async function viewsFor(
  db: D1Database,
  tripId: string,
  rows: SuggestionRow[],
  viewerId: string,
): Promise<SuggestionView[]> {
  const [context, votes] = await Promise.all([loadVoteContext(db, tripId), listVoteRows(db, tripId)]);
  return rows.map((row) => toSuggestionView(row, votes, context.eligible, context.threshold, viewerId));
}

export async function viewFor(db: D1Database, tripId: string, id: string, viewerId: string): Promise<SuggestionView> {
  const row = await findSuggestionRow(db, tripId, id);
  if (!row) throw new ApiError(404, 'not_found', 'Suggestion not found');
  const [view] = await viewsFor(db, tripId, [row], viewerId);
  if (!view) throw new ApiError(404, 'not_found', 'Suggestion not found');
  return view;
}

export async function listSuggestions(
  db: D1Database,
  actor: Actor,
  query: SuggestionListQuery,
): Promise<SuggestionView[]> {
  const rows = await listSuggestionRows(db, actor.tripId, query);
  return viewsFor(db, actor.tripId, rows, actor.userId);
}

export async function requireSuggestion(db: D1Database, tripId: string, id: string): Promise<SuggestionRow> {
  const row = await findSuggestionRow(db, tripId, id);
  if (!row) throw new ApiError(404, 'not_found', 'Suggestion not found');
  return row;
}

async function assertCategoryAndDestination(
  db: D1Database,
  tripId: string,
  categoryId: string | undefined,
  destinationId: string | null | undefined,
): Promise<void> {
  if (categoryId !== undefined && !(await findVisibleCategory(db, tripId, categoryId))) {
    throw new ApiError(404, 'category_not_found', 'Category not found');
  }
  if (destinationId && !(await findDestination(db, tripId, destinationId))) {
    throw new ApiError(404, 'destination_not_found', 'Destination not found');
  }
}

export async function createSuggestion(
  db: D1Database,
  actor: Actor,
  input: CreateSuggestionInput,
): Promise<SuggestionView> {
  await assertCategoryAndDestination(db, actor.tripId, input.categoryId, input.destinationId);
  if (input.placeId && !(await findPlace(db, input.placeId))) {
    throw new ApiError(404, 'place_not_found', 'Place not found');
  }

  const id = ulid();
  const now = nowIso();
  await insertSuggestionStatement(db, {
    id,
    trip_id: actor.tripId,
    contributor_id: actor.userId,
    destination_id: input.destinationId ?? null,
    place_id: input.placeId ?? null,
    category_id: input.categoryId,
    title: input.title,
    description: input.description ?? null,
    source_url: input.sourceUrl ?? null,
    price_minor: input.price?.minor ?? null,
    currency: input.price?.currency ?? null,
    image_urls: JSON.stringify(input.imageUrls),
    status: 'proposed',
    created_at: now,
    updated_at: now,
  }).run();

  return viewFor(db, actor.tripId, id, actor.userId);
}

export async function updateSuggestion(
  db: D1Database,
  actor: Actor,
  id: string,
  input: UpdateSuggestionInput,
): Promise<SuggestionView> {
  const row = await requireSuggestion(db, actor.tripId, id);
  const movesToDiscussing = input.status === 'discussing';
  const editsFields = Object.keys(input).some((key) => key !== 'status');

  if (movesToDiscussing && !can(actor, 'suggestion.move_to_discussing')) {
    throw new ApiError(403, 'forbidden', 'Only owners and admins can move a suggestion to discussing');
  }
  if (movesToDiscussing && row.status !== 'proposed' && row.status !== 'discussing') {
    throw new ApiError(409, 'invalid_transition', 'Decided suggestions cannot change status');
  }
  if (editsFields) {
    const allowed = can(actor, 'suggestion.edit', { createdBy: row.contributor_id, suggestionStatus: row.status });
    if (!allowed) {
      throw new ApiError(403, 'forbidden', 'You can edit your own suggestion only while it is proposed');
    }
  }

  await assertCategoryAndDestination(db, actor.tripId, input.categoryId, input.destinationId);

  const next: SuggestionWrite = {
    id: row.id,
    trip_id: row.trip_id,
    contributor_id: row.contributor_id,
    destination_id: input.destinationId !== undefined ? input.destinationId : row.destination_id,
    place_id: row.place_id,
    category_id: input.categoryId ?? row.category_id,
    title: input.title ?? row.title,
    description: input.description !== undefined ? input.description : row.description,
    source_url: input.sourceUrl !== undefined ? input.sourceUrl : row.source_url,
    price_minor: input.price !== undefined ? (input.price?.minor ?? null) : row.price_minor,
    currency: input.price !== undefined ? (input.price?.currency ?? null) : row.currency,
    image_urls: JSON.stringify(input.imageUrls ?? JSON.parse(row.image_urls)),
    status: movesToDiscussing && row.status === 'proposed' ? 'discussing' : row.status,
    created_at: row.created_at,
    updated_at: nowIso(),
  };

  const result = await updateSuggestionStatement(db, next, row.status).run();
  if (result.meta.changes === 0) {
    throw new ApiError(409, 'suggestion_changed', 'This suggestion changed while you were editing. Reload and try again');
  }
  return viewFor(db, actor.tripId, id, actor.userId);
}

export async function deleteSuggestion(db: D1Database, actor: Actor, id: string): Promise<void> {
  const row = await requireSuggestion(db, actor.tripId, id);
  const allowed = can(actor, 'suggestion.delete', { createdBy: row.contributor_id, suggestionStatus: row.status });
  if (!allowed) {
    throw new ApiError(403, 'forbidden', 'You can delete your own suggestion only while it is proposed');
  }
  if ((await countSuggestionReferences(db, id)) > 0) {
    throw new ApiError(409, 'suggestion_in_use', 'Itinerary items or bookings still use this suggestion');
  }

  const results = await db.batch([
    ...deleteSuggestionChildrenStatements(db, actor.tripId, id),
    deleteSuggestionStatement(db, actor.tripId, id, row.status),
  ]);
  if (results[results.length - 1]?.meta.changes === 0) {
    throw new ApiError(409, 'suggestion_changed', 'This suggestion changed while you were deleting it');
  }
}
