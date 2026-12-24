import { Hono } from 'hono';
import {
  can,
  createTripBodySchema,
  parseInput,
  tripDateOrderError,
  updateTripSchema,
  type CreateTripResponse,
  type SessionGrant,
  type TripDetail,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { createSession, sessionUserIdFrom } from '../auth/session';
import { insertMemberStatement } from '../db/members';
import {
  deleteTripRowsStatements,
  insertTripStatement,
  listTripsForUser,
  updateTripStatement,
  type TripRow,
} from '../db/trips';
import { findHomeCurrency, insertUserStatement } from '../db/users';
import { bookingFilesPrefix, deleteObjectsWithPrefix } from '../lib/attachments';
import { resolveInitialBbox } from '../lib/countryFrame';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { readJson, validated } from '../lib/validate';
import { applyTripUpdate, loadTrip } from '../services/trips';
import { toTripView } from '../db/mappers';

export const tripRoutes = new Hono<AppEnv>();

/** Creates a trip. Without a session, `displayName` creates the creator's user and session. */
tripRoutes.post('/trips', async (c) => {
  const body = validated(parseInput(createTripBodySchema, await readJson(c.req.raw)));
  const existingUserId = await sessionUserIdFrom(c.env, c.req.raw);
  const newUserName = existingUserId ? undefined : body.displayName;
  if (!existingUserId && newUserName === undefined) {
    throw new ApiError(400, 'display_name_required', 'Enter your name to create a trip');
  }

  const dateError = tripDateOrderError(body.startDate, body.endDate);
  if (dateError) throw new ApiError(400, 'invalid_dates', dateError);

  const at = nowIso();
  const userId = existingUserId ?? ulid();
  const tripId = ulid();
  const initialBbox = await resolveInitialBbox(c.env, body.countryCode, body.initialBbox);
  const trip: TripRow = {
    id: tripId,
    owner_id: userId,
    title: body.title,
    status: 'planning',
    start_date: body.startDate ?? null,
    end_date: body.endDate ?? null,
    initial_bbox: initialBbox ? JSON.stringify(initialBbox) : null,
    starting_place_id: body.startingPlaceId ?? null,
    approval_threshold_type: 'majority',
    approval_threshold_value: null,
    created_at: at,
    updated_at: at,
  };

  const statements: D1PreparedStatement[] = [];
  if (newUserName !== undefined) statements.push(insertUserStatement(c.env.DB, userId, newUserName, at));
  statements.push(insertTripStatement(c.env.DB, trip));
  statements.push(insertMemberStatement(c.env.DB, tripId, userId, 'owner', at));
  await c.env.DB.batch(statements);

  const session: SessionGrant | undefined =
    newUserName === undefined
      ? undefined
      : { token: await createSession(c.env, userId), userId, displayName: newUserName };

  const response: CreateTripResponse = {
    trip: { ...toTripView(trip), role: 'owner' },
    session,
  };
  return c.json(response, 201);
});

tripRoutes.get('/trips', requireSession, async (c) => {
  const rows = await listTripsForUser(c.env.DB, c.get('userId'));
  return c.json({ trips: rows.map((row) => ({ ...toTripView(row), role: row.role })) });
});

tripRoutes.get('/trips/:tripId', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const detail: TripDetail = {
    trip: toTripView(await loadTrip(c.env.DB, actor.tripId)),
    me: {
      userId: actor.userId,
      role: actor.role,
      homeCurrency: await findHomeCurrency(c.env.DB, actor.userId),
    },
  };
  return c.json(detail);
});

tripRoutes.patch('/trips/:tripId', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  if (!can(actor, 'trip.settings.edit')) {
    throw new ApiError(403, 'forbidden', 'Only owners and admins can change trip settings');
  }
  const body = validated(parseInput(updateTripSchema, await readJson(c.req.raw)));
  const current = await loadTrip(c.env.DB, actor.tripId);
  const initialBbox = await resolveInitialBbox(c.env, body.countryCode, body.initialBbox);
  const updated = applyTripUpdate(current, { ...body, initialBbox }, nowIso());
  const dateError = tripDateOrderError(updated.start_date, updated.end_date);
  if (dateError) throw new ApiError(400, 'invalid_dates', dateError);
  await updateTripStatement(c.env.DB, updated).run();
  return c.json({ trip: toTripView(updated) });
});

tripRoutes.delete('/trips/:tripId', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  if (!can(actor, 'trip.delete')) {
    throw new ApiError(403, 'forbidden', 'Only the owner can delete a trip');
  }
  await c.env.DB.batch(deleteTripRowsStatements(c.env.DB, actor.tripId));
  await deleteObjectsWithPrefix(c.env.BOOKING_FILES, bookingFilesPrefix(actor.tripId)).catch((error: unknown) => {
    console.error('trip file cleanup failed', error);
  });
  return c.json({ id: actor.tripId, removed: true });
});

tripRoutes.post('/trips/:tripId/complete', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  if (!can(actor, 'trip.complete')) {
    throw new ApiError(403, 'forbidden', 'Only the owner can complete a trip');
  }
  const current = await loadTrip(c.env.DB, actor.tripId);
  const completed: TripRow = { ...current, status: 'completed', updated_at: nowIso() };
  await updateTripStatement(c.env.DB, completed).run();
  return c.json({ trip: toTripView(completed) });
});
