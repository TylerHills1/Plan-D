import { Hono } from 'hono';
import { parseInput, ratesQuerySchema, type Rates, type RatesResponse } from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession } from '../auth/middleware';
import { fetchRates, RATES_CACHE_SECONDS } from '../lib/rates';
import { enforceRateLimit } from '../lib/rate-limit';
import { validated } from '../lib/validate';

const UPSTREAM_LIMIT = 30;
const UPSTREAM_WINDOW_SECONDS = 60;

export const rateRoutes = new Hono<AppEnv>();

/** Rates for one base currency. Cached in KV for a day, so each base is fetched at most about once a day. */
rateRoutes.get('/rates', requireSession, async (c) => {
  const query = validated(parseInput(ratesQuerySchema, { base: c.req.query('base') }));
  const cacheKey = `rates:v1:${query.base}`;

  const cached = await c.env.KV.get<Rates>(cacheKey, 'json');
  if (cached) return c.json({ ...cached, cached: true } satisfies RatesResponse);

  await enforceRateLimit(c.env.KV, `ratelimit:rates:${c.get('userId')}`, UPSTREAM_LIMIT, UPSTREAM_WINDOW_SECONDS);
  const rates = await fetchRates(query.base);
  await c.env.KV.put(cacheKey, JSON.stringify(rates), { expirationTtl: RATES_CACHE_SECONDS });
  return c.json({ ...rates, cached: false } satisfies RatesResponse);
});
