import { describe, expect, it } from 'vitest';
import { call, setupTrip } from './helpers';

describe('role changes', () => {
  it('lets only the owner change member roles', async () => {
    const trip = await setupTrip();
    const path = `/api/v1/trips/${trip.tripId}/members/${trip.member.userId}`;

    expect((await call(path, { method: 'PATCH', token: trip.admin.token, body: { role: 'admin' } })).status).toBe(403);

    const res = await call(path, { method: 'PATCH', token: trip.owner.token, body: { role: 'admin' } });
    expect(res.status).toBe(200);
    expect(res.json.member.role).toBe('admin');
  });

  it('never changes the owner role', async () => {
    const trip = await setupTrip();
    const path = `/api/v1/trips/${trip.tripId}/members/${trip.owner.userId}`;
    const res = await call(path, { method: 'PATCH', token: trip.owner.token, body: { role: 'member' } });
    expect(res.status).toBe(403);
    expect(res.json.error.code).toBe('owner_locked');
  });
});

describe('removals', () => {
  it('lets admins remove members', async () => {
    const trip = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}/members/${trip.member.userId}`, {
      method: 'DELETE',
      token: trip.admin.token,
    });
    expect(res.status).toBe(200);
  });

  it('stops admins removing other admins or the owner', async () => {
    const trip = await setupTrip();
    const adminPath = `/api/v1/trips/${trip.tripId}/members/${trip.admin.userId}`;
    const ownerPath = `/api/v1/trips/${trip.tripId}/members/${trip.owner.userId}`;

    await call(`/api/v1/trips/${trip.tripId}/members/${trip.member.userId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { role: 'admin' },
    });
    expect((await call(adminPath, { method: 'DELETE', token: trip.member.token })).status).toBe(403);
    expect((await call(ownerPath, { method: 'DELETE', token: trip.admin.token })).status).toBe(403);
  });

  it('stops members removing anyone', async () => {
    const trip = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}/members/${trip.admin.userId}`, {
      method: 'DELETE',
      token: trip.member.token,
    });
    expect(res.status).toBe(403);
  });

  it('removes access for a removed member', async () => {
    const trip = await setupTrip();
    await call(`/api/v1/trips/${trip.tripId}/members/${trip.member.userId}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    const res = await call(`/api/v1/trips/${trip.tripId}`, { token: trip.member.token });
    expect(res.status).toBe(404);
  });
});

describe('members list and personal travel', () => {
  it('does not expose personal travel in the members list', async () => {
    const trip = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}/members`, { token: trip.member.token });
    expect(res.status).toBe(200);
    expect(res.json.members).toHaveLength(3);
    for (const member of res.json.members) {
      expect(member).not.toHaveProperty('departurePlaceId');
      expect(member).not.toHaveProperty('arrivalPlaceId');
    }
  });

  it('lets a member set their own departure and arrival', async () => {
    const trip = await setupTrip();
    const place = await call('/api/v1/places', {
      method: 'POST',
      token: trip.member.token,
      body: { level: 'city', name: 'Auckland', lat: -36.85, lng: 174.76 },
    });
    const patch = await call(`/api/v1/trips/${trip.tripId}/me`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { departurePlaceId: place.json.id },
    });
    expect(patch.status).toBe(200);
    expect(patch.json.departure.id).toBe(place.json.id);

    const me = await call(`/api/v1/trips/${trip.tripId}/me`, { token: trip.member.token });
    expect(me.json.departure.name).toBe('Auckland');
    expect(me.json.arrival).toBeNull();
  });

  it('rejects unknown places for personal travel', async () => {
    const trip = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}/me`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { arrivalPlaceId: 'missing-place' },
    });
    expect(res.status).toBe(404);
    expect(res.json.error.code).toBe('place_not_found');
  });

  it('never changes trip framing when a member sets travel', async () => {
    const trip = await setupTrip();
    const destination = await call('/api/v1/places', {
      method: 'POST',
      token: trip.owner.token,
      body: { level: 'city', name: 'Tokyo', lat: 35.68, lng: 139.69 },
    });
    const bbox = [122.9, 24, 145.8, 45.6];
    await call(`/api/v1/trips/${trip.tripId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { initialBbox: bbox, startingPlaceId: destination.json.id },
    });

    const origin = await call('/api/v1/places', {
      method: 'POST',
      token: trip.member.token,
      body: { level: 'city', name: 'Auckland', lat: -36.85, lng: 174.76 },
    });
    const patch = await call(`/api/v1/trips/${trip.tripId}/me`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { departurePlaceId: origin.json.id, arrivalPlaceId: origin.json.id },
    });
    expect(patch.status).toBe(200);

    const after = await call(`/api/v1/trips/${trip.tripId}`, { token: trip.member.token });
    expect(after.json.trip.initialBbox).toEqual(bbox);
    expect(after.json.trip.startingPlaceId).toBe(destination.json.id);
  });
});
