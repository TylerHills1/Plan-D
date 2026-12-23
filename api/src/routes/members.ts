import { Hono } from 'hono';
import {
  can,
  changeRoleSchema,
  parseInput,
  updateTravelSchema,
  type MyTravel,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { toMemberView, toPlaceView } from '../db/mappers';
import { findPlace } from '../db/places';
import {
  findActiveMember,
  listActiveMembers,
  setMemberRoleStatement,
  setTravelStatement,
  softRemoveMemberStatement,
} from '../db/members';
import { ApiError } from '../lib/errors';
import { nowIso } from '../lib/time';
import { readJson, validated } from '../lib/validate';

export const memberRoutes = new Hono<AppEnv>();

async function travelView(db: D1Database, departureId: string | null, arrivalId: string | null): Promise<MyTravel> {
  const [departure, arrival] = await Promise.all([
    departureId ? findPlace(db, departureId) : null,
    arrivalId ? findPlace(db, arrivalId) : null,
  ]);
  return {
    departure: departure ? toPlaceView(departure) : null,
    arrival: arrival ? toPlaceView(arrival) : null,
  };
}

memberRoutes.get('/trips/:tripId/members', requireSession, requireTripMember, async (c) => {
  const rows = await listActiveMembers(c.env.DB, c.get('actor').tripId);
  return c.json({ members: rows.map(toMemberView) });
});

memberRoutes.patch('/trips/:tripId/members/:userId', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const body = validated(parseInput(changeRoleSchema, await readJson(c.req.raw)));
  const target = await findActiveMember(c.env.DB, actor.tripId, c.req.param('userId') ?? '');
  if (!target) throw new ApiError(404, 'not_found', 'Member not found');
  if (target.role === 'owner') throw new ApiError(403, 'owner_locked', 'The owner’s role cannot be changed');
  if (!can(actor, 'member.role.change')) throw new ApiError(403, 'forbidden', 'Only the owner can change roles');

  await setMemberRoleStatement(c.env.DB, actor.tripId, target.user_id, body.role).run();
  return c.json({ member: toMemberView({ ...target, role: body.role }) });
});

memberRoutes.delete('/trips/:tripId/members/:userId', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const target = await findActiveMember(c.env.DB, actor.tripId, c.req.param('userId') ?? '');
  if (!target) throw new ApiError(404, 'not_found', 'Member not found');
  if (!can(actor, 'member.remove', { targetRole: target.role })) {
    throw new ApiError(403, 'forbidden', 'You cannot remove this member');
  }

  await softRemoveMemberStatement(c.env.DB, actor.tripId, target.user_id, nowIso()).run();
  return c.json({ userId: target.user_id, removed: true });
});

/** Personal travel details. Only the member themselves can read or change them. */
memberRoutes.get('/trips/:tripId/me', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const me = await findActiveMember(c.env.DB, actor.tripId, actor.userId);
  if (!me) throw new ApiError(404, 'not_found', 'Trip not found');
  return c.json(await travelView(c.env.DB, me.departure_place_id, me.arrival_place_id));
});

memberRoutes.patch('/trips/:tripId/me', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const body = validated(parseInput(updateTravelSchema, await readJson(c.req.raw)));
  const me = await findActiveMember(c.env.DB, actor.tripId, actor.userId);
  if (!me) throw new ApiError(404, 'not_found', 'Trip not found');

  const departurePlaceId = body.departurePlaceId === undefined ? me.departure_place_id : body.departurePlaceId;
  const arrivalPlaceId = body.arrivalPlaceId === undefined ? me.arrival_place_id : body.arrivalPlaceId;
  for (const placeId of [departurePlaceId, arrivalPlaceId]) {
    if (placeId && !(await findPlace(c.env.DB, placeId))) {
      throw new ApiError(404, 'place_not_found', 'Place not found');
    }
  }

  await setTravelStatement(c.env.DB, actor.tripId, actor.userId, departurePlaceId, arrivalPlaceId).run();
  return c.json(await travelView(c.env.DB, departurePlaceId, arrivalPlaceId));
});
