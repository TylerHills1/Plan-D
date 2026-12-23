import { describe, expect, it } from 'vitest';
import { addDestination, call, makePlace, setupTrip } from './helpers';

describe('trip dates', () => {
  it('accepts start and end dates when creating a trip', async () => {
    const res = await call('/api/v1/trips', {
      method: 'POST',
      body: { title: 'Japan', displayName: 'Tyler', startDate: '2027-03-01', endDate: '2027-03-14' },
    });
    expect(res.status).toBe(201);
    expect(res.json.trip.startDate).toBe('2027-03-01');
    expect(res.json.trip.endDate).toBe('2027-03-14');
  });

  it('rejects an end date before the start date on create', async () => {
    const res = await call('/api/v1/trips', {
      method: 'POST',
      body: { title: 'Japan', displayName: 'Tyler', startDate: '2027-03-10', endDate: '2027-03-01' },
    });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('invalid_dates');
  });

  it('checks the merged dates on PATCH, and clears dates with null', async () => {
    const trip = await setupTrip();
    const started = await call(`/api/v1/trips/${trip.tripId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { startDate: '2027-03-10' },
    });
    expect(started.status).toBe(200);

    const endsBefore = await call(`/api/v1/trips/${trip.tripId}`, {
      method: 'PATCH',
      token: trip.admin.token,
      body: { endDate: '2027-03-01' },
    });
    expect(endsBefore.status).toBe(400);
    expect(endsBefore.json.error.code).toBe('invalid_dates');

    const cleared = await call(`/api/v1/trips/${trip.tripId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { startDate: null, endDate: null },
    });
    expect(cleared.json.trip.startDate).toBeNull();
    expect(cleared.json.trip.endDate).toBeNull();
  });

  it('forbids members from changing trip dates', async () => {
    const trip = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { startDate: '2027-03-01' },
    });
    expect(res.status).toBe(403);
  });
});

describe('destination journey order', () => {
  it('keeps manual order when no destination has an arrival date', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, { name: 'Tokyo' });
    const hakuba = await makePlace(trip.owner.token, { name: 'Hakuba', lat: 36.7, lng: 137.85 });
    await addDestination(trip.owner.token, trip.tripId, tokyo.id);
    await addDestination(trip.owner.token, trip.tripId, hakuba.id);

    const res = await call(`/api/v1/trips/${trip.tripId}/destinations`, { token: trip.member.token });
    expect(res.json.destinations.map((d: { place: { name: string } }) => d.place.name)).toEqual(['Tokyo', 'Hakuba']);
  });

  it('sorts by arrival date once dates are set, and restores manual order when they are cleared', async () => {
    const trip = await setupTrip();
    const tokyo = await makePlace(trip.owner.token, { name: 'Tokyo' });
    const hakuba = await makePlace(trip.owner.token, { name: 'Hakuba', lat: 36.7, lng: 137.85 });
    const tokyoId = await addDestination(trip.owner.token, trip.tripId, tokyo.id);
    await addDestination(trip.owner.token, trip.tripId, hakuba.id);

    await call(`/api/v1/trips/${trip.tripId}/destinations/${tokyoId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { arriveOn: '2027-03-08' },
    });
    const hakubaList = await call(`/api/v1/trips/${trip.tripId}/destinations`, { token: trip.owner.token });
    const hakubaId = hakubaList.json.destinations.find((d: { place: { name: string } }) => d.place.name === 'Hakuba').id;
    await call(`/api/v1/trips/${trip.tripId}/destinations/${hakubaId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { arriveOn: '2027-03-03' },
    });

    const dated = await call(`/api/v1/trips/${trip.tripId}/destinations`, { token: trip.owner.token });
    expect(dated.json.destinations.map((d: { place: { name: string } }) => d.place.name)).toEqual(['Hakuba', 'Tokyo']);

    await call(`/api/v1/trips/${trip.tripId}/destinations/${tokyoId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { arriveOn: null },
    });
    await call(`/api/v1/trips/${trip.tripId}/destinations/${hakubaId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { arriveOn: null },
    });
    const undated = await call(`/api/v1/trips/${trip.tripId}/destinations`, { token: trip.owner.token });
    expect(undated.json.destinations.map((d: { place: { name: string } }) => d.place.name)).toEqual(['Tokyo', 'Hakuba']);
  });
});
