import {
  can,
  decisionLimits,
  type Actor,
  type CommentInput,
  type CommentView,
  type PreAgreeInput,
  type SuggestionView,
  type VoteInput,
} from '@plan-d/shared';
import { toCommentView } from '../db/suggestion-mappers';
import {
  decideSuggestionStatement,
  insertCommentStatement,
  listCommentRows,
  markDiscussingStatement,
  preAgreeStatement,
  upsertVoteStatement,
} from '../db/suggestions';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { loadVoteContext, requireSuggestion, viewFor } from './suggestions';

const DECIDED_MESSAGE = 'This suggestion is already decided';

/**
 * One batch: the vote write is guarded on open status, then the decision reads the votes that write
 * just committed. If the suggestion was decided by someone else first, the vote write changes nothing
 * and the request gets a 409.
 */
export async function castVote(db: D1Database, actor: Actor, id: string, input: VoteInput): Promise<SuggestionView> {
  const row = await requireSuggestion(db, actor.tripId, id);
  if (!can(actor, 'suggestion.vote', { suggestionStatus: row.status })) {
    throw new ApiError(409, 'suggestion_decided', DECIDED_MESSAGE);
  }

  const context = await loadVoteContext(db, actor.tripId);
  const limits = decisionLimits(context.eligible, context.threshold);
  const at = nowIso();

  const [voteResult] = await db.batch([
    upsertVoteStatement(db, {
      suggestion_id: id,
      trip_id: actor.tripId,
      user_id: actor.userId,
      vote: input.vote,
      updated_at: at,
    }),
    decideSuggestionStatement(db, { tripId: actor.tripId, id, at, ...limits }),
  ]);
  if (voteResult?.meta.changes === 0) {
    throw new ApiError(409, 'suggestion_decided', DECIDED_MESSAGE);
  }

  return viewFor(db, actor.tripId, id, actor.userId);
}

export async function preAgree(db: D1Database, actor: Actor, id: string, input: PreAgreeInput): Promise<SuggestionView> {
  const row = await requireSuggestion(db, actor.tripId, id);
  if (!can(actor, 'suggestion.pre_agree', { suggestionStatus: row.status })) {
    throw new ApiError(409, 'suggestion_decided', DECIDED_MESSAGE);
  }

  const result = await preAgreeStatement(db, {
    tripId: actor.tripId,
    id,
    note: input.note ?? null,
    at: nowIso(),
  }).run();
  if (result.meta.changes === 0) {
    throw new ApiError(409, 'suggestion_decided', DECIDED_MESSAGE);
  }

  return viewFor(db, actor.tripId, id, actor.userId);
}

export async function listComments(db: D1Database, actor: Actor, id: string): Promise<CommentView[]> {
  await requireSuggestion(db, actor.tripId, id);
  return (await listCommentRows(db, id)).map(toCommentView);
}

/** Comments stay open after a decision, so the group can add confirmations and reminders. */
export async function addComment(db: D1Database, actor: Actor, id: string, input: CommentInput): Promise<CommentView> {
  await requireSuggestion(db, actor.tripId, id);
  if (!can(actor, 'suggestion.comment')) throw new ApiError(403, 'forbidden', 'Not allowed to comment');

  const commentId = ulid();
  const at = nowIso();
  await db.batch([
    insertCommentStatement(db, {
      id: commentId,
      trip_id: actor.tripId,
      suggestion_id: id,
      author_id: actor.userId,
      body: input.body,
      created_at: at,
    }),
    markDiscussingStatement(db, actor.tripId, id, at),
  ]);

  const created = (await listCommentRows(db, id)).find((row) => row.id === commentId);
  if (!created) throw new Error('Comment was not saved');
  return toCommentView(created);
}
