import { Hono } from 'hono';
import {
  can,
  commentSchema,
  createSuggestionSchema,
  parseInput,
  preAgreeSchema,
  suggestionListQuerySchema,
  updateSuggestionSchema,
  voteSchema,
  type CommentListResponse,
  type SuggestionListResponse,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { ApiError } from '../lib/errors';
import { readJson, validated } from '../lib/validate';
import { createSuggestion, deleteSuggestion, listSuggestions, updateSuggestion, viewFor } from '../services/suggestions';
import { notifySuggestionAdded } from '../services/notifications';
import { addComment, castVote, listComments, preAgree } from '../services/voting';

export const suggestionRoutes = new Hono<AppEnv>();

const base = '/trips/:tripId/suggestions';

suggestionRoutes.get(base, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const query = validated(parseInput(suggestionListQuerySchema, c.req.query()));
  const suggestions = await listSuggestions(c.env.DB, actor, query);
  return c.json({ suggestions } satisfies SuggestionListResponse);
});

suggestionRoutes.post(base, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  if (!can(actor, 'suggestion.create')) throw new ApiError(403, 'forbidden', 'Not allowed to suggest');
  const body = validated(parseInput(createSuggestionSchema, await readJson(c.req.raw)));
  const created = await createSuggestion(c.env.DB, actor, body);
  c.executionCtx.waitUntil(notifySuggestionAdded(c.env, actor, created.id));
  return c.json(created, 201);
});

suggestionRoutes.get(`${base}/:suggestionId`, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  return c.json(await viewFor(c.env.DB, actor.tripId, c.req.param('suggestionId') ?? '', actor.userId));
});

suggestionRoutes.patch(`${base}/:suggestionId`, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const body = validated(parseInput(updateSuggestionSchema, await readJson(c.req.raw)));
  const updated = await updateSuggestion(c.env.DB, actor, c.req.param('suggestionId') ?? '', body);
  return c.json(updated);
});

suggestionRoutes.delete(`${base}/:suggestionId`, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const id = c.req.param('suggestionId') ?? '';
  await deleteSuggestion(c.env.DB, actor, id);
  return c.json({ id, removed: true });
});

suggestionRoutes.get(`${base}/:suggestionId/comments`, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const comments = await listComments(c.env.DB, actor, c.req.param('suggestionId') ?? '');
  return c.json({ comments } satisfies CommentListResponse);
});

suggestionRoutes.post(`${base}/:suggestionId/comments`, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const body = validated(parseInput(commentSchema, await readJson(c.req.raw)));
  const comment = await addComment(c.env.DB, actor, c.req.param('suggestionId') ?? '', body);
  return c.json(comment, 201);
});

suggestionRoutes.put(`${base}/:suggestionId/vote`, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const body = validated(parseInput(voteSchema, await readJson(c.req.raw)));
  const updated = await castVote(c.env.DB, actor, c.req.param('suggestionId') ?? '', body);
  return c.json(updated);
});

suggestionRoutes.post(`${base}/:suggestionId/pre-agree`, requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const body = validated(parseInput(preAgreeSchema, await readJson(c.req.raw)));
  const updated = await preAgree(c.env.DB, actor, c.req.param('suggestionId') ?? '', body);
  return c.json(updated);
});
