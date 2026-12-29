import { Hono } from 'hono';
import {
  createItinerarySchema,
  itineraryListQuerySchema,
  parseInput,
  updateItinerarySchema,
  type ItineraryListResponse,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { adminViewer } from '../auth/adminViewer';
import { readJson, validated } from '../lib/validate';
import {
  createItineraryItem,
  deleteItineraryItem,
  listItinerary,
  updateItineraryItem,
} from '../services/itinerary';

export const itineraryRoutes = new Hono<AppEnv>();

/** Shared items plus the actor's own private items. The filter is applied in SQL. */
itineraryRoutes.get('/trips/:tripId/itinerary', requireSession, requireTripMember, adminViewer, async (c) => {
  const query = validated(parseInput(itineraryListQuerySchema, { destinationId: c.req.query('destinationId') }));
  const items = await listItinerary(c.env.DB, c.get('actor'), query.destinationId);
  return c.json({ items } satisfies ItineraryListResponse);
});

itineraryRoutes.post('/trips/:tripId/itinerary', requireSession, requireTripMember, adminViewer, async (c) => {
  const body = validated(parseInput(createItinerarySchema, await readJson(c.req.raw)));
  const item = await createItineraryItem(c.env.DB, c.get('actor'), body);
  return c.json(item, 201);
});

itineraryRoutes.patch('/trips/:tripId/itinerary/:id', requireSession, requireTripMember, adminViewer, async (c) => {
  const body = validated(parseInput(updateItinerarySchema, await readJson(c.req.raw)));
  const item = await updateItineraryItem(c.env.DB, c.get('actor'), c.req.param('id') ?? '', body);
  return c.json(item);
});

itineraryRoutes.delete('/trips/:tripId/itinerary/:id', requireSession, requireTripMember, async (c) => {
  const id = c.req.param('id') ?? '';
  await deleteItineraryItem(c.env.DB, c.get('actor'), id);
  return c.json({ id, removed: true });
});
