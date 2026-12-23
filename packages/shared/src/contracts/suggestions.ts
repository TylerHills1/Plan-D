import type { TallyResult } from '../approval/tally';
import type { SuggestionStatus, VoteValue } from '../types';
import type { PlaceView } from './places';

export interface SuggestionTally extends TallyResult {
  eligible: number;
}

export interface VoteView {
  userId: string;
  displayName: string;
  vote: VoteValue;
  updatedAt: string;
}

export interface CommentView {
  id: string;
  suggestionId: string;
  author: { userId: string; displayName: string };
  body: string;
  createdAt: string;
}

export interface SuggestionView {
  id: string;
  tripId: string;
  destinationId: string | null;
  placeId: string | null;
  /** Coordinates for map pins. Null when the idea has no place. */
  place: PlaceView | null;
  categoryId: string;
  categoryName: string;
  contributor: { userId: string; displayName: string };
  title: string;
  description: string | null;
  sourceUrl: string | null;
  price: { minor: number; currency: string } | null;
  imageUrls: string[];
  status: SuggestionStatus;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
  myVote: VoteValue | null;
  tally: SuggestionTally;
  votes: VoteView[];
}

export interface SuggestionListResponse {
  suggestions: SuggestionView[];
}

export interface CommentListResponse {
  comments: CommentView[];
}
