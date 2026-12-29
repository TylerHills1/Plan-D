import { Hono } from 'hono';
import type { AdminVerifyResponse } from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireAdminSecret } from '../lib/adminSecret';
import { enforceRateLimit } from '../lib/rate-limit';

export const adminRoutes = new Hono<AppEnv>();

const VERIFY_LIMIT = 10;
const VERIFY_WINDOW_SECONDS = 15 * 60;

adminRoutes.post('/admin/verify', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';
  await enforceRateLimit(c.env.KV, `admin-verify:${ip}`, VERIFY_LIMIT, VERIFY_WINDOW_SECONDS);
  await requireAdminSecret(c.env, c.req.header('X-Admin-Secret'));
  return c.json({ ok: true } satisfies AdminVerifyResponse);
});
