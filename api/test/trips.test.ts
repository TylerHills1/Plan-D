import { describe, expect, it } from 'vitest';
import { call, setupTrip } from './helpers';

describe('trip bootstrap', () => {
  it('creates a trip and owner session in one step', async () => {
    const res = await call('/api/v1/trips', {
      method: 'POST',
      body: { title: 'Japan', displayName: 'Tyler' },
    });
    expect(res.status).toBe(201);
    expect(res.json.session.token).toBeTypeOf('string');
    expect(res.json.trip.role).toBe('owner');
    expect(res.json.trip.threshold).toEqual({ type: 'majority', value: undefined });
  });

  it('requires a display name when there is no session', async () => {
    const res = await call('/api/v1/trips', { method: 'POST', body: { title: 'Japan' } });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('display_name_required');
  });

  it('rejects an invalid session token', async () => {
    const res = await call('/api/v1/trips', { token: 'not-a-real-token' });
    expect(res.status).toBe(401);
    expect(res.json.error.code).toBe('invalid_session');
  });
});

describe('trip access', () => {
  it('lists only the trips the caller belongs to', async () => {
    const first = await setupTrip();
    await setupTrip();
    const res = await call('/api/v1/trips', { token: first.owner.token });
    expect(res.status).toBe(200);
    expect(res.json.trips.map((t: { id: string }) => t.id)).toEqual([first.tripId]);
  });

  it('hides trips from non-members', async () => {
    const mine = await setupTrip();
    const other = await setupTrip();
    const res = await call(`/api/v1/trips/${other.tripId}`, { token: mine.owner.token });
    expect(res.status).toBe(404);
  });

  it('returns the trip detail with the caller’s role and home currency', async () => {
    const trip = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}`, { token: trip.member.token });
    expect(res.status).toBe(200);
    expect(res.json.trip.id).toBe(trip.tripId);
    expect(res.json.me).toEqual({ userId: trip.member.userId, role: 'member', homeCurrency: null });
  });

  it('lets owner and admin change settings, but not members', async () => {
    const trip = await setupTrip();
    const body = { title: 'Japan 2027', startDate: '2027-03-01' };

    const member = await call(`/api/v1/trips/${trip.tripId}`, { method: 'PATCH', token: trip.member.token, body });
    expect(member.status).toBe(403);

    const admin = await call(`/api/v1/trips/${trip.tripId}`, { method: 'PATCH', token: trip.admin.token, body });
    expect(admin.status).toBe(200);
    expect(admin.json.trip.title).toBe('Japan 2027');
  });

  it('lets only the owner complete a trip', async () => {
    const trip = await setupTrip();

    const admin = await call(`/api/v1/trips/${trip.tripId}/complete`, { method: 'POST', token: trip.admin.token });
    expect(admin.status).toBe(403);

    const owner = await call(`/api/v1/trips/${trip.tripId}/complete`, { method: 'POST', token: trip.owner.token });
    expect(owner.status).toBe(200);
    expect(owner.json.trip.status).toBe('completed');
  });
});
