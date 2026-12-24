import { Hono } from 'hono';
import { geocodeQuerySchema, parseInput, type GeocodeResult } from '@plan-d/shared';
import type { AppEnv } from '../env';
import { sha256Hex } from '../lib/crypto';
import { GEOCODE_CACHE_SECONDS, searchGeocoder } from '../lib/geocode';
import { enforceRateLimit } from '../lib/rate-limit';
import { validated } from '../lib/validate';

const UPSTREAM_LIMIT = 10;
const UPSTREAM_WINDOW_SECONDS = 60;

export const geocodeRoutes = new Hono<AppEnv>();

/**
 * Place search by name. Results are cached in KV by normalised query.
 * Works without a session so users can search for a destination before creating a trip.
 * Only cache misses count against the per-client limit (keyed by IP), so repeat searches are free.
 */
geocodeRoutes.get('/geocode', async (c) => {
  const query = validated(parseInput(geocodeQuerySchema, { q: c.req.query('q') }));
  const cacheKey = `geocode:v3:${await sha256Hex(query.q.toLowerCase())}`;

  const cached = await c.env.KV.get<GeocodeResult[]>(cacheKey, 'json');
  if (cached) return c.json({ results: cached, cached: true });

  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';
  await enforceRateLimit(c.env.KV, `ratelimit:geocode:ip:${ip}`, UPSTREAM_LIMIT, UPSTREAM_WINDOW_SECONDS);
  const results = await searchGeocoder(c.env, query.q);
  await c.env.KV.put(cacheKey, JSON.stringify(results), { expirationTtl: GEOCODE_CACHE_SECONDS });
  return c.json({ results, cached: false });
});
