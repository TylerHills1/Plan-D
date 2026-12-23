import { describe, expect, it } from 'vitest';
import { call, setupTrip } from './helpers';

describe('places', () => {
  it('creates a place and finds it by name', async () => {
    const trip = await setupTrip();
    const created = await call('/api/v1/places', {
      method: 'POST',
      token: trip.owner.token,
      body: { level: 'city', name: 'Nara', lat: 34.685, lng: 135.805, bbox: [135.7, 34.6, 135.9, 34.75] },
    });
    expect(created.status).toBe(201);
    expect(created.json.bbox).toEqual([135.7, 34.6, 135.9, 34.75]);

    const found = await call('/api/v1/places?q=nar', { token: trip.member.token });
    expect(found.json.places.map((p: { name: string }) => p.name)).toEqual(['Nara']);
  });

  it('fills in the native name when a known provider place is added again', async () => {
    const trip = await setupTrip();
    const body = { level: 'region', name: 'Tokyo', lat: 35.68, lng: 139.76, providerRef: 'relation:1543125' };
    await call('/api/v1/places', { method: 'POST', token: trip.owner.token, body });

    const again = await call('/api/v1/places', {
      method: 'POST',
      token: trip.owner.token,
      body: { ...body, localName: '東京都', countryCode: 'JP' },
    });
    expect(again.status).toBe(200);
    expect(again.json).toMatchObject({ name: 'Tokyo', localName: '東京都', countryCode: 'JP' });
  });

  it('requires a session', async () => {
    const res = await call('/api/v1/places?q=nara');
    expect(res.status).toBe(401);
  });

  it('validates coordinates', async () => {
    const trip = await setupTrip();
    const res = await call('/api/v1/places', {
      method: 'POST',
      token: trip.owner.token,
      body: { level: 'city', name: 'Nowhere', lat: 120, lng: 0 },
    });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('invalid_request');
  });
});
