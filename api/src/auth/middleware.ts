import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';
import { ApiError } from '../lib/errors';
import { findActiveMember } from '../db/members';
import { sessionUserIdFrom } from './session';

export const requireSession = createMiddleware<AppEnv>(async (c, next) => {
  const userId = await sessionUserIdFrom(c.env, c.req.raw);
  if (!userId) throw new ApiError(401, 'unauthorized', 'Open an invite link to join a trip');
  c.set('userId', userId);
  await next();
});

/** Must run after requireSession. Unknown trips and non-members both get 404. */
export const requireTripMember = createMiddleware<AppEnv>(async (c, next) => {
  const tripId = c.req.param('tripId') ?? '';
  const member = await findActiveMember(c.env.DB, tripId, c.get('userId'));
  if (!member) throw new ApiError(404, 'not_found', 'Trip not found');
  c.set('actor', { userId: member.user_id, tripId, role: member.role });
  await next();
});
