import {
  tally,
  type Bbox,
  type Category,
  type CommentView,
  type PlaceView,
  type SuggestionView,
  type Threshold,
  type VoteView,
} from '@plan-d/shared';
import type { CategoryRow } from './categories';
import type { CommentRow, SuggestionRow, VoteRow } from './suggestions';

export function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    tripId: row.trip_id,
    parentId: row.parent_id,
    name: row.name,
    sortOrder: row.sort_order,
  };
}

export function toSuggestionPlace(row: SuggestionRow): PlaceView | null {
  if (!row.place_id || row.place_lat === null || row.place_lng === null || !row.place_level || !row.place_name) {
    return null;
  }
  return {
    id: row.place_id,
    level: row.place_level,
    name: row.place_name,
    localName: row.place_local_name ?? undefined,
    countryCode: row.place_country_code ?? undefined,
    lat: row.place_lat,
    lng: row.place_lng,
    bbox: row.place_bbox ? (JSON.parse(row.place_bbox) as Bbox) : null,
    address: row.place_address,
  };
}

export function toCommentView(row: CommentRow): CommentView {
  return {
    id: row.id,
    suggestionId: row.suggestion_id,
    author: { userId: row.author_id, displayName: row.author_name },
    body: row.body,
    createdAt: row.created_at,
  };
}

export function toVoteView(row: VoteRow): VoteView {
  return {
    userId: row.user_id,
    displayName: row.display_name,
    vote: row.vote,
    updatedAt: row.updated_at,
  };
}

/** `votes` must already be filtered to active members for this trip. */
export function toSuggestionView(
  row: SuggestionRow,
  votes: VoteRow[],
  eligible: number,
  threshold: Threshold,
  viewerId: string,
): SuggestionView {
  const own = votes.filter((vote) => vote.suggestion_id === row.id);
  const result = tally(
    eligible,
    threshold,
    own.map((vote) => vote.vote),
  );
  return {
    id: row.id,
    tripId: row.trip_id,
    destinationId: row.destination_id,
    placeId: row.place_id,
    place: toSuggestionPlace(row),
    categoryId: row.category_id,
    categoryName: row.category_name,
    contributor: { userId: row.contributor_id, displayName: row.contributor_name },
    title: row.title,
    description: row.description,
    sourceUrl: row.source_url,
    price: row.price_minor !== null && row.currency ? { minor: row.price_minor, currency: row.currency } : null,
    imageUrls: JSON.parse(row.image_urls) as string[],
    status: row.status,
    decisionNote: row.decision_note,
    decidedAt: row.decided_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    commentCount: row.comment_count,
    myVote: own.find((vote) => vote.user_id === viewerId)?.vote ?? null,
    tally: { ...result, eligible },
    votes: own.map(toVoteView),
  };
}
