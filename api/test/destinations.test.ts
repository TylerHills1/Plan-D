import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { call, setupTrip } from './helpers';

async function makePlace(token: string, name: string, lat = 35.68, lng = 139.76) {
  const res = await call('/api/v1/places', {
    method: 'POST',
    token,
    body: { level: 'city', name, lat, lng },
  });
  return res.json.id as string;
}

async function addDestination(token: string, tripId: string, placeId: string, extra: object = {}) {
  return call(`/api/v1/trips/${tripId}/destinations`, { method: 'POST', token, body: { placeId, ...extra } });
}

describe('destination permissions', () => {
  it('lets owners and admins add destinations, but not members', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, 'Tokyo');
    const hakuba = await makePlace(trip.owner.token, 'Hakuba', 36.7, 137.85);

    expect((await addDestination(trip.member.token, trip.tripId, tokyo)).status).toBe(403);
    expect((await addDestination(trip.admin.token, trip.tripId, tokyo)).status).toBe(201);
    expect((await addDestination(trip.owner.token, trip.tripId, hakuba)).status).toBe(201);
  });

  it('lets members read destinations', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, 'Tokyo');
    await addDestination(trip.owner.token, trip.tripId, tokyo);

    const res = await call(`/api/v1/trips/${trip.tripId}/destinations`, { token: trip.member.token });
    expect(res.status).toBe(200);
    expect(res.json.destinations).toHaveLength(1);
    expect(res.json.destinations[0].place.name).toBe('Tokyo');
  });

  it('hides destinations from non-members', async () => {
    const trip = await setupTrip();
    const other = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}/destinations`, { token: other.owner.token });
    expect(res.status).toBe(404);
  });
});

describe('destination rules', () => {
  it('appends new destinations in order', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, 'Tokyo');
    const hakuba = await makePlace(trip.owner.token, 'Hakuba', 36.7, 137.85);
    await addDestination(trip.owner.token, trip.tripId, tokyo);
    await addDestination(trip.owner.token, trip.tripId, hakuba);

    const res = await call(`/api/v1/trips/${trip.tripId}/destinations`, { token: trip.owner.token });
    expect(res.json.destinations.map((d: { place: { name: string } }) => d.place.name)).toEqual(['Tokyo', 'Hakuba']);
  });

  it('rejects the same place twice', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, 'Tokyo');
    await addDestination(trip.owner.token, trip.tripId, tokyo);
    const res = await addDestination(trip.owner.token, trip.tripId, tokyo);
    expect(res.status).toBe(409);
    expect(res.json.error.code).toBe('destination_exists');
  });

  it('rejects unknown places', async () => {
    const trip = await setupTrip();
    const res = await addDestination(trip.owner.token, trip.tripId, 'missing');
    expect(res.status).toBe(404);
    expect(res.json.error.code).toBe('place_not_found');
  });

  it('rejects departure before arrival', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, 'Tokyo');
    const created = await addDestination(trip.owner.token, trip.tripId, tokyo, {
      arriveOn: '2027-03-10',
      departOn: '2027-03-05',
    });
    expect(created.status).toBe(400);
    expect(created.json.error.code).toBe('invalid_dates');
  });

  it('updates dates', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, 'Tokyo');
    const created = await addDestination(trip.owner.token, trip.tripId, tokyo);
    const res = await call(`/api/v1/trips/${trip.tripId}/destinations/${created.json.id}`, {
      method: 'PATCH',
      token: trip.admin.token,
      body: { arriveOn: '2027-03-01', departOn: '2027-03-04' },
    });
    expect(res.status).toBe(200);
    expect(res.json.arriveOn).toBe('2027-03-01');
    expect(res.json.departOn).toBe('2027-03-04');
  });
});

describe('destination ordering', () => {
  it('reorders destinations', async () => {
    const trip = await setupTrip();
    const tokyo = await addDestination(trip.owner.token, trip.tripId, await makePlace(trip.owner.token, 'Tokyo'));
    const hakuba = await addDestination(
      trip.owner.token,
      trip.tripId,
      await makePlace(trip.owner.token, 'Hakuba', 36.7, 137.85),
    );

    const res = await call(`/api/v1/trips/${trip.tripId}/destinations/order`, {
      method: 'PUT',
      token: trip.owner.token,
      body: { order: [hakuba.json.id, tokyo.json.id] },
    });
    expect(res.status).toBe(200);
    expect(res.json.destinations.map((d: { place: { name: string } }) => d.place.name)).toEqual(['Hakuba', 'Tokyo']);
  });

  it('rejects an order that is missing a destination or repeats one', async () => {
    const trip = await setupTrip();
    const tokyo = await addDestination(trip.owner.token, trip.tripId, await makePlace(trip.owner.token, 'Tokyo'));
    await addDestination(trip.owner.token, trip.tripId, await makePlace(trip.owner.token, 'Hakuba', 36.7, 137.85));

    const partial = await call(`/api/v1/trips/${trip.tripId}/destinations/order`, {
      method: 'PUT',
      token: trip.owner.token,
      body: { order: [tokyo.json.id] },
    });
    expect(partial.status).toBe(400);

    const repeated = await call(`/api/v1/trips/${trip.tripId}/destinations/order`, {
      method: 'PUT',
      token: trip.owner.token,
      body: { order: [tokyo.json.id, tokyo.json.id] },
    });
    expect(repeated.status).toBe(400);
  });

  it('forbids members from reordering', async () => {
    const trip = await setupTrip();
    const tokyo = await addDestination(trip.owner.token, trip.tripId, await makePlace(trip.owner.token, 'Tokyo'));
    const res = await call(`/api/v1/trips/${trip.tripId}/destinations/order`, {
      method: 'PUT',
      token: trip.member.token,
      body: { order: [tokyo.json.id] },
    });
    expect(res.status).toBe(403);
  });
});

describe('destination deletion', () => {
  it('blocks deletion while a suggestion uses the destination', async () => {
    const trip = await setupTrip();
    const tokyo = await addDestination(trip.owner.token, trip.tripId, await makePlace(trip.owner.token, 'Tokyo'));
    const destinationId: string = tokyo.json.id;

    await env.DB.prepare(
      `INSERT INTO categories (id, trip_id, parent_id, name, sort_order) VALUES ('cat-food', NULL, NULL, 'Food', 0)`,
    ).run();
    await env.DB.prepare(
      `INSERT INTO suggestions (id, trip_id, contributor_id, destination_id, category_id, title, created_at, updated_at)
       VALUES ('sug-1', ?, ?, ?, 'cat-food', 'Ramen', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z')`,
    )
      .bind(trip.tripId, trip.member.userId, destinationId)
      .run();

    const blocked = await call(`/api/v1/trips/${trip.tripId}/destinations/${destinationId}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    expect(blocked.status).toBe(409);
    expect(blocked.json.error.code).toBe('destination_in_use');

    await env.DB.prepare(`DELETE FROM suggestions WHERE id = 'sug-1'`).run();
    const removed = await call(`/api/v1/trips/${trip.tripId}/destinations/${destinationId}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    expect(removed.status).toBe(200);
  });
});

describe('place provider references', () => {
  it('reuses an existing place with the same provider reference', async () => {
    const trip = await setupTrip();
    const body = {
      level: 'city',
      name: 'Nara',
      lat: 34.685,
      lng: 135.805,
      providerRef: 'relation:1234',
    };
    const first = await call('/api/v1/places', { method: 'POST', token: trip.owner.token, body });
    const second = await call('/api/v1/places', { method: 'POST', token: trip.member.token, body });
    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.json.id).toBe(first.json.id);
  });
});
