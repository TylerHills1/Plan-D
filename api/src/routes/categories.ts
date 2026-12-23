import { Hono } from 'hono';
import {
  can,
  categoryListQuerySchema,
  createCategorySchema,
  parseInput,
  type CategoryListResponse,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { insertCategoryStatement, findVisibleCategory, listCategories } from '../db/categories';
import { findActiveMember } from '../db/members';
import { toCategory } from '../db/suggestion-mappers';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { readJson, validated } from '../lib/validate';

export const categoryRoutes = new Hono<AppEnv>();

categoryRoutes.get('/categories', requireSession, async (c) => {
  const query = validated(parseInput(categoryListQuerySchema, c.req.query()));
  if (query.tripId) {
    const member = await findActiveMember(c.env.DB, query.tripId, c.get('userId'));
    if (!member) throw new ApiError(404, 'not_found', 'Trip not found');
  }
  const rows = await listCategories(c.env.DB, query.tripId ?? null);
  return c.json({ categories: rows.map(toCategory) } satisfies CategoryListResponse);
});

categoryRoutes.post('/trips/:tripId/categories', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  if (!can(actor, 'category.manage')) {
    throw new ApiError(403, 'forbidden', 'Only owners and admins can add categories');
  }
  const body = validated(parseInput(createCategorySchema, await readJson(c.req.raw)));
  if (body.parentId && !(await findVisibleCategory(c.env.DB, actor.tripId, body.parentId))) {
    throw new ApiError(404, 'category_not_found', 'Parent category not found');
  }

  const id = ulid();
  await insertCategoryStatement(c.env.DB, {
    id,
    trip_id: actor.tripId,
    parent_id: body.parentId ?? null,
    name: body.name,
  }).run();

  const created = await findVisibleCategory(c.env.DB, actor.tripId, id);
  if (!created) throw new Error('Category was not saved');
  return c.json(toCategory(created), 201);
});
