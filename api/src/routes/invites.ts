import { Hono } from 'hono';
import {
  can,
  createInviteSchema,
  joinInviteSchema,
  parseInput,
  type CreatedInvite,
  type JoinTripResponse,
  type SessionGrant,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { createSession, sessionUserIdFrom } from '../auth/session';
import { toInviteView, toTripView } from '../db/mappers';
import { insertInviteStatement, findInviteByHash, findInviteInTrip, listInvites, revokeInviteStatement } from '../db/invites';
import { findActiveMember, insertMemberStatement } from '../db/members';
import { insertUserStatement } from '../db/users';
import { ApiError } from '../lib/errors';
import { randomToken, sha256Hex } from '../lib/crypto';
import { enforceRateLimit } from '../lib/rate-limit';
import { ulid } from '../lib/ids';
import { nowIso, plusSeconds } from '../lib/time';
import { readJson, validated } from '../lib/validate';
import { loadTrip } from '../services/trips';

const INVITE_TTL_SECONDS = 60 * 60 * 24 * 90;
const JOIN_LIMIT = 10;
const JOIN_WINDOW_SECONDS = 15 * 60;

export const inviteRoutes = new Hono<AppEnv>();

inviteRoutes.post('/trips/:tripId/invites', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const body = validated(parseInput(createInviteSchema, await readJson(c.req.raw)));
  const permission = body.role === 'admin' ? 'invite.create.admin' : 'invite.create.member';
  if (!can(actor, permission)) throw new ApiError(403, 'forbidden', 'You cannot create this kind of invite');

  const token = randomToken();
  const createdAt = nowIso();
  const row = {
    id: ulid(),
    trip_id: actor.tripId,
    token_hash: await sha256Hex(token),
    role: body.role,
    created_by: actor.userId,
    expires_at: plusSeconds(createdAt, INVITE_TTL_SECONDS),
    revoked_at: null,
    created_at: createdAt,
  };
  await insertInviteStatement(c.env.DB, row).run();

  const invite: CreatedInvite = { ...toInviteView(row), token, path: `/invite/${token}` };
  return c.json(invite, 201);
});

inviteRoutes.get('/trips/:tripId/invites', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  if (!can(actor, 'invite.create.member')) throw new ApiError(403, 'forbidden', 'Only owners and admins can view invites');
  const rows = await listInvites(c.env.DB, actor.tripId);
  return c.json({ invites: rows.map(toInviteView) });
});

inviteRoutes.delete('/trips/:tripId/invites/:inviteId', requireSession, requireTripMember, async (c) => {
  const actor = c.get('actor');
  const invite = await findInviteInTrip(c.env.DB, actor.tripId, c.req.param('inviteId') ?? '');
  if (!invite) throw new ApiError(404, 'not_found', 'Invite not found');
  if (!can(actor, 'invite.revoke', { createdBy: invite.created_by })) {
    throw new ApiError(403, 'forbidden', 'Only the issuer or the owner can revoke this invite');
  }
  const revokedAt = invite.revoked_at ?? nowIso();
  await revokeInviteStatement(c.env.DB, invite.id, revokedAt).run();
  return c.json({ ...toInviteView({ ...invite, revoked_at: revokedAt }) });
});

/**
 * Public join. The token is the only credential and is hashed before lookup.
 * With a session, the existing user joins (multi-trip). Without one, a new user is created.
 */
inviteRoutes.post('/invites/:token/join', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';
  await enforceRateLimit(c.env.KV, `ratelimit:join:${ip}`, JOIN_LIMIT, JOIN_WINDOW_SECONDS);

  const body = validated(parseInput(joinInviteSchema, await readJson(c.req.raw)));
  const invite = await findInviteByHash(c.env.DB, await sha256Hex(c.req.param('token') ?? ''));
  if (!invite) throw new ApiError(404, 'invite_not_found', 'This invite link is not valid');
  if (invite.revoked_at) throw new ApiError(410, 'invite_revoked', 'This invite link has been revoked');
  if (invite.expires_at && invite.expires_at <= nowIso()) {
    throw new ApiError(410, 'invite_expired', 'This invite link has expired');
  }

  const trip = await loadTrip(c.env.DB, invite.trip_id);
  if (trip.status === 'completed') throw new ApiError(410, 'trip_closed', 'This trip is closed to new members');

  const existingUserId = await sessionUserIdFrom(c.env, c.req.raw);
  if (existingUserId) {
    const existing = await findActiveMember(c.env.DB, trip.id, existingUserId);
    if (existing) {
      return c.json({ trip: { ...toTripView(trip), role: existing.role } } satisfies JoinTripResponse, 200);
    }
    await insertMemberStatement(c.env.DB, trip.id, existingUserId, invite.role, nowIso()).run();
    return c.json({ trip: { ...toTripView(trip), role: invite.role } } satisfies JoinTripResponse, 201);
  }

  if (body.displayName === undefined) {
    throw new ApiError(400, 'display_name_required', 'Enter your name to join this trip');
  }
  const at = nowIso();
  const userId = ulid();
  await c.env.DB.batch([
    insertUserStatement(c.env.DB, userId, body.displayName, at),
    insertMemberStatement(c.env.DB, trip.id, userId, invite.role, at),
  ]);

  const session: SessionGrant = {
    token: await createSession(c.env, userId),
    userId,
    displayName: body.displayName,
  };
  return c.json({ session, trip: { ...toTripView(trip), role: invite.role } } satisfies JoinTripResponse, 201);
});
