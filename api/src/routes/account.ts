import { Hono } from 'hono';
import { parseInput, updateAccountSchema, type AccountView } from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession } from '../auth/middleware';
import { findHomeCurrency, setHomeCurrencyStatement } from '../db/users';
import { readJson, validated } from '../lib/validate';

export const accountRoutes = new Hono<AppEnv>();

/** Account-wide settings. Personal, so it works outside any trip. */
accountRoutes.patch('/me', requireSession, async (c) => {
  const userId = c.get('userId');
  const body = validated(parseInput(updateAccountSchema, await readJson(c.req.raw)));
  const homeCurrency = body.homeCurrency ?? null;
  await setHomeCurrencyStatement(c.env.DB, userId, homeCurrency).run();
  return c.json({ homeCurrency } satisfies AccountView);
});

accountRoutes.get('/me', requireSession, async (c) => {
  const homeCurrency = await findHomeCurrency(c.env.DB, c.get('userId'));
  return c.json({ homeCurrency } satisfies AccountView);
});
