import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { call, setupTrip } from './helpers';

async function createInvite(token: string, tripId: string, role: 'member' | 'admin') {
  return call(`/api/v1/trips/${tripId}/invites`, { method: 'POST', token, body: { role } });
}

async function join(token: string, displayName = 'Alex', ip = crypto.randomUUID()) {
  return call(`/api/v1/invites/${token}/join`, { method: 'POST', body: { displayName }, ip });
}

describe('invite join', () => {
  it('joins a member invite as a member with a session', async () => {
    const trip = await setupTrip();
    const invite = await createInvite(trip.owner.token, trip.tripId, 'member');
    const res = await join(invite.json.token);
    expect(res.status).toBe(201);
    expect(res.json.session.token).toBeTypeOf('string');
    expect(res.json.trip.role).toBe('member');
  });

  it('joins an admin invite as an admin', async () => {
    const trip = await setupTrip();
    const invite = await createInvite(trip.owner.token, trip.tripId, 'admin');
    const res = await join(invite.json.token);
    expect(res.json.trip.role).toBe('admin');
  });

  it('adds a trip to an existing session without creating a new user', async () => {
    const first = await setupTrip();
    const second = await setupTrip();
    const invite = await createInvite(second.owner.token, second.tripId, 'member');

    const res = await call(`/api/v1/invites/${invite.json.token}/join`, {
      method: 'POST',
      token: first.member.token,
      ip: crypto.randomUUID(),
    });
    expect(res.status).toBe(201);
    expect(res.json.session).toBeUndefined();

    const trips = await call('/api/v1/trips', { token: first.member.token });
    expect(trips.json.trips.map((t: { id: string }) => t.id).sort()).toEqual([first.tripId, second.tripId].sort());
  });

  it('returns the existing membership when already a member', async () => {
    const trip = await setupTrip();
    const invite = await createInvite(trip.owner.token, trip.tripId, 'member');
    const res = await call(`/api/v1/invites/${invite.json.token}/join`, {
      method: 'POST',
      token: trip.member.token,
      ip: crypto.randomUUID(),
    });
    expect(res.status).toBe(200);
    expect(res.json.trip.role).toBe('member');
  });

  it('lets a removed member rejoin through a valid invite', async () => {
    const trip = await setupTrip();
    const invite = await createInvite(trip.owner.token, trip.tripId, 'member');
    await call(`/api/v1/trips/${trip.tripId}/members/${trip.member.userId}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    const res = await call(`/api/v1/invites/${invite.json.token}/join`, {
      method: 'POST',
      token: trip.member.token,
      ip: crypto.randomUUID(),
    });
    expect(res.status).toBe(201);
    expect(res.json.trip.role).toBe('member');
  });

  it('returns 404 for an unknown token', async () => {
    const res = await join('made-up-token');
    expect(res.status).toBe(404);
    expect(res.json.error.code).toBe('invite_not_found');
  });

  it('rejects a revoked invite', async () => {
    const trip = await setupTrip();
    const invite = await createInvite(trip.owner.token, trip.tripId, 'member');
    await call(`/api/v1/trips/${trip.tripId}/invites/${invite.json.id}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    const res = await join(invite.json.token);
    expect(res.status).toBe(410);
    expect(res.json.error.code).toBe('invite_revoked');
  });

  it('rejects an expired invite', async () => {
    const trip = await setupTrip();
    const invite = await createInvite(trip.owner.token, trip.tripId, 'member');
    await env.DB.prepare('UPDATE trip_invites SET expires_at = ? WHERE id = ?')
      .bind('2000-01-01T00:00:00.000Z', invite.json.id)
      .run();
    const res = await join(invite.json.token);
    expect(res.status).toBe(410);
    expect(res.json.error.code).toBe('invite_expired');
  });

  it('rejects joins to a completed trip', async () => {
    const trip = await setupTrip();
    const invite = await createInvite(trip.owner.token, trip.tripId, 'member');
    await call(`/api/v1/trips/${trip.tripId}/complete`, { method: 'POST', token: trip.owner.token });
    const res = await join(invite.json.token);
    expect(res.status).toBe(410);
    expect(res.json.error.code).toBe('trip_closed');
  });

  it('rate limits join attempts per IP', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      statuses.push((await join('bogus-token', 'Alex', '203.0.113.9')).status);
    }
    expect(statuses.slice(0, 10).every((status) => status === 404)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});

describe('invite issuing', () => {
  it('lets the owner issue admin invites, but not admins', async () => {
    const trip = await setupTrip();
    expect((await createInvite(trip.owner.token, trip.tripId, 'admin')).status).toBe(201);
    expect((await createInvite(trip.admin.token, trip.tripId, 'admin')).status).toBe(403);
  });

  it('lets owners and admins issue member invites, but not members', async () => {
    const trip = await setupTrip();
    expect((await createInvite(trip.admin.token, trip.tripId, 'member')).status).toBe(201);
    expect((await createInvite(trip.member.token, trip.tripId, 'member')).status).toBe(403);
  });

  it('lets only the issuer or the owner revoke an invite', async () => {
    const trip = await setupTrip();
    const adminInvite = await createInvite(trip.admin.token, trip.tripId, 'member');
    const path = `/api/v1/trips/${trip.tripId}/invites/${adminInvite.json.id}`;

    expect((await call(path, { method: 'DELETE', token: trip.member.token })).status).toBe(403);
    expect((await call(path, { method: 'DELETE', token: trip.owner.token })).status).toBe(200);
  });
});
