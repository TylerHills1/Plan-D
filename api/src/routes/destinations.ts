import { Hono } from 'hono';
import {
  can,
  createDestinationSchema,
  orderDestinations,
  parseInput,
  reorderDestinationsSchema,
  updateDestinationSchema,
  type Actor,
  type DestinationView,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { toDestinationView } from '../db/mappers';
import {
  countDestinationReferences,
  deleteDestinationStatement,
  findDestination,
  insertDestinationStatement,
  listDestinations,
  setSortOrderStatement,
  updateDestinationDatesStatement,
} from '../db/destinations';
import { findPlace } from '../db/places';
import { notifyDestinationAdded } from '../services/notifications';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { readJson, validated } from '../lib/validate';

export const destinationRoutes = new Hono<AppEnv>();

function assertCanManage(actor: Actor): void {
  if (!can(actor, 'destination.manage')) {
    throw new ApiError(403, 'forbidden', 'Only owners and admins can change destinations');
  }
}

function assertDateOrder(arriveOn: string | null | undefined, departOn: string | null | undefined): void {
  if (arriveOn && departOn && departOn < arriveOn) {
    throw new ApiError(400, 'invalid_dates', 'Departure must be on or after arrival');
  }
}

destinationRoutes.get('/trips/:tripId/destinations', requireSession, requireTripMember, async (c) => {
  const rows = await listDestinations(c.env.DB, c.get('actor').tripId);
  return c.json({ destinations: orderDestinations(rows.map(toDestinationView)) });
});

destinationRoutes.post('/trips/:tripId/destinations', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  assertCanManage(actor);
  const body = validated(parseInput(createDestinationSchema, await readJson(c.req.raw)));
  assertDateOrder(body.arriveOn, body.departOn);

  if (!(await findPlace(c.env.DB, body.placeId))) throw new ApiError(404, 'place_not_found', 'Place not found');

  const existing = await listDestinations(c.env.DB, actor.tripId);
  if (existing.some((row) => row.place_id === body.placeId)) {
    throw new ApiError(409, 'destination_exists', 'This place is already a destination');
  }
  const sortOrder = existing.reduce((max, row) => Math.max(max, row.sort_order + 1), 0);

  const id = ulid();
  await insertDestinationStatement(c.env.DB, {
    id,
    trip_id: actor.tripId,
    place_id: body.placeId,
    sort_order: sortOrder,
    arrive_on: body.arriveOn ?? null,
    depart_on: body.departOn ?? null,
    created_at: nowIso(),
  }).run();

  const created = await findDestination(c.env.DB, actor.tripId, id);
  if (!created) throw new ApiError(404, 'not_found', 'Destination not found');
  c.executionCtx.waitUntil(notifyDestinationAdded(c.env, actor, id));
  return c.json(toDestinationView(created), 201);
});

destinationRoutes.patch(
  '/trips/:tripId/destinations/:destinationId',
  requireSession,
  requireTripMember,
  async (c) => {
    const actor = c.get('actor');
    assertCanManage(actor);
    const body = validated(parseInput(updateDestinationSchema, await readJson(c.req.raw)));

    const current = await findDestination(c.env.DB, actor.tripId, c.req.param('destinationId') ?? '');
    if (!current) throw new ApiError(404, 'not_found', 'Destination not found');

    const arriveOn = body.arriveOn === undefined ? current.arrive_on : body.arriveOn;
    const departOn = body.departOn === undefined ? current.depart_on : body.departOn;
    assertDateOrder(arriveOn, departOn);

    await updateDestinationDatesStatement(c.env.DB, current.id, arriveOn, departOn).run();
    const updated = await findDestination(c.env.DB, actor.tripId, current.id);
    if (!updated) throw new ApiError(404, 'not_found', 'Destination not found');
    return c.json(toDestinationView(updated));
  },
);

destinationRoutes.delete(
  '/trips/:tripId/destinations/:destinationId',
  requireSession,
  requireTripMember,
  async (c) => {
    const actor = c.get('actor');
    assertCanManage(actor);
    const id = c.req.param('destinationId') ?? '';
    if (!(await findDestination(c.env.DB, actor.tripId, id))) {
      throw new ApiError(404, 'not_found', 'Destination not found');
    }
    if ((await countDestinationReferences(c.env.DB, id)) > 0) {
      throw new ApiError(
        409,
        'destination_in_use',
        'Suggestions, itinerary items or bookings still use this destination',
      );
    }
    await deleteDestinationStatement(c.env.DB, actor.tripId, id).run();
    return c.json({ id, removed: true });
  },
);

destinationRoutes.put('/trips/:tripId/destinations/order', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  assertCanManage(actor);
  const body = validated(parseInput(reorderDestinationsSchema, await readJson(c.req.raw)));

  const current = await listDestinations(c.env.DB, actor.tripId);
  const currentIds = new Set(current.map((row) => row.id));
  const requested = new Set(body.order);
  const matches =
    body.order.length === current.length && requested.size === body.order.length && body.order.every((id) => currentIds.has(id));
  if (!matches) {
    throw new ApiError(400, 'order_mismatch', 'The order must list every destination exactly once');
  }

  await c.env.DB.batch(
    body.order.map((id, index) => setSortOrderStatement(c.env.DB, actor.tripId, id, index)),
  );

  const reordered: DestinationView[] = orderDestinations(
    (await listDestinations(c.env.DB, actor.tripId)).map(toDestinationView),
  );
  return c.json({ destinations: reordered });
});
