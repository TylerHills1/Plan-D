import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';
import { adminSecretMatches } from '../lib/adminSecret';

/**
 * Must run after requireTripMember. A valid X-Admin-Secret sets revealFormerNames on the actor.
 * An invalid or missing header is ignored, so regular requests are unaffected.
 */
export const adminViewer = createMiddleware<AppEnv>(async (c, next) => {
  const revealFormerNames = await adminSecretMatches(c.env.ADMIN_SECRET, c.req.header('X-Admin-Secret'));
  if (revealFormerNames) c.set('actor', { ...c.get('actor'), revealFormerNames });
  await next();
});
