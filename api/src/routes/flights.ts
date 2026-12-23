import { Hono } from 'hono';
import { flightStatusQuerySchema, parseInput, type FlightStatusView } from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession } from '../auth/middleware';
import { FLIGHT_STATUS_CACHE_SECONDS, resolveFlightStatus } from '../lib/flight-status';
import { validated } from '../lib/validate';

export const flightRoutes = new Hono<AppEnv>();

/** Flight status for a date. Outside the 48-hour window this returns "scheduled" without any outbound call. */
flightRoutes.get('/flights/status', requireSession, async (c) => {
  const query = validated(parseInput(flightStatusQuerySchema, { flight: c.req.query('flight'), date: c.req.query('date') }));
  const cacheKey = `flight-status:v1:${query.flight}:${query.date}`;

  const cached = await c.env.KV.get<FlightStatusView>(cacheKey, 'json');
  if (cached) return c.json(cached);

  const { view, cacheable } = await resolveFlightStatus(c.env.FLIGHT_STATUS_URL, query.flight, query.date, Date.now());
  if (cacheable) {
    await c.env.KV.put(cacheKey, JSON.stringify(view), { expirationTtl: FLIGHT_STATUS_CACHE_SECONDS });
  }
  return c.json(view);
});
