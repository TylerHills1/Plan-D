import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { addDestination, call, makePlace, makeSuggestion, setupTrip } from './helpers';

async function count(sql: string, ...binds: unknown[]): Promise<number> {
  const row = await env.DB.prepare(sql).bind(...binds).first<{ n: number }>();
  return row?.n ?? 0;
}

describe('trip deletion permissions', () => {
  it('lets only the owner delete the trip', async () => {
    const trip = await setupTrip();

    expect((await call(`/api/v1/trips/${trip.tripId}`, { method: 'DELETE', token: trip.member.token })).status).toBe(403);
    expect((await call(`/api/v1/trips/${trip.tripId}`, { method: 'DELETE', token: trip.admin.token })).status).toBe(403);

    const other = await setupTrip();
    const outsider = await call(`/api/v1/trips/${trip.tripId}`, { method: 'DELETE', token: other.owner.token });
    expect(outsider.status).toBe(404);

    expect((await call(`/api/v1/trips/${trip.tripId}`, { token: trip.owner.token })).status).toBe(200);
  });
});

describe('trip deletion', () => {
  it('removes the trip and all trip-scoped rows, and keeps shared places and users', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, { name: 'Tokyo', providerRef: 'relation:delete-test' });
    const destinationId = await addDestination(trip.owner.token, trip.tripId, tokyo.id);
    const suggestion = await makeSuggestion(trip.member.token, trip.tripId, {
      destinationId,
      placeId: tokyo.id,
    });
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/comments`, {
      method: 'POST',
      token: trip.member.token,
      body: { body: 'Good idea' },
    });
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/vote`, {
      method: 'PUT',
      token: trip.admin.token,
      body: { vote: 'approve' },
    });
    await call(`/api/v1/trips/${trip.tripId}/categories`, {
      method: 'POST',
      token: trip.owner.token,
      body: { name: 'Festivals' },
    });
    const item = await call(`/api/v1/trips/${trip.tripId}/itinerary`, {
      method: 'POST',
      token: trip.owner.token,
      body: { visibility: 'shared', kind: 'activity', title: 'Senso-ji', destinationId },
    });
    expect(item.status).toBe(201);
    const booking = await call(`/api/v1/trips/${trip.tripId}/bookings`, {
      method: 'POST',
      token: trip.owner.token,
      body: { visibility: 'shared_all', bookingType: 'stay', destinationId, reference: 'DEL-1' },
    });
    expect(booking.status).toBe(201);

    const usersBefore = await count('SELECT COUNT(*) AS n FROM users');
    const placesBefore = await count('SELECT COUNT(*) AS n FROM places');

    const res = await call(`/api/v1/trips/${trip.tripId}`, { method: 'DELETE', token: trip.owner.token });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ id: trip.tripId, removed: true });

    for (const table of [
      'bookings',
      'itinerary_items',
      'suggestion_votes',
      'suggestion_comments',
      'suggestions',
      'destinations',
      'trip_invites',
      'trip_members',
      'categories',
      'trips',
    ]) {
      const column = table === 'trips' ? 'id' : 'trip_id';
      expect(await count(`SELECT COUNT(*) AS n FROM ${table} WHERE ${column} = ?`, trip.tripId), table).toBe(0);
    }

    expect(await count('SELECT COUNT(*) AS n FROM places WHERE id = ?', tokyo.id)).toBe(1);
    expect(await count('SELECT COUNT(*) AS n FROM places')).toBe(placesBefore);
    expect(await count('SELECT COUNT(*) AS n FROM users')).toBe(usersBefore);
  });

  it('returns 404 for the deleted trip and removes it from every member list', async () => {
    const trip = await setupTrip();
    await call(`/api/v1/trips/${trip.tripId}`, { method: 'DELETE', token: trip.owner.token });

    expect((await call(`/api/v1/trips/${trip.tripId}`, { token: trip.owner.token })).status).toBe(404);
    expect((await call(`/api/v1/trips/${trip.tripId}`, { token: trip.member.token })).status).toBe(404);

    const list = await call('/api/v1/trips', { token: trip.owner.token });
    expect(list.json.trips.map((t: { id: string }) => t.id)).not.toContain(trip.tripId);
  });
});
