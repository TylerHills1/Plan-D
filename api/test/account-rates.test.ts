import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { call, setupTrip } from './helpers';

describe('account home currency', () => {
  it('starts null, can be set, and appears on the trip detail', async () => {
    const trip = await setupTrip();

    const initial = await call('/api/v1/me', { token: trip.owner.token });
    expect(initial.status).toBe(200);
    expect(initial.json).toEqual({ homeCurrency: null });

    const updated = await call('/api/v1/me', {
      method: 'PATCH',
      token: trip.owner.token,
      body: { homeCurrency: 'AUD' },
    });
    expect(updated.status).toBe(200);
    expect(updated.json.homeCurrency).toBe('AUD');

    const tripDetail = await call(`/api/v1/trips/${trip.tripId}`, { token: trip.owner.token });
    expect(tripDetail.json.me.homeCurrency).toBe('AUD');

    const cleared = await call('/api/v1/me', {
      method: 'PATCH',
      token: trip.owner.token,
      body: { homeCurrency: null },
    });
    expect(cleared.json.homeCurrency).toBeNull();
  });

  it('rejects malformed currency codes and empty updates', async () => {
    const trip = await setupTrip();
    const malformed = await call('/api/v1/me', {
      method: 'PATCH',
      token: trip.owner.token,
      body: { homeCurrency: 'aud' },
    });
    expect(malformed.status).toBe(400);

    const empty = await call('/api/v1/me', {
      method: 'PATCH',
      token: trip.owner.token,
      body: {},
    });
    expect(empty.status).toBe(400);
  });

  it('requires a session', async () => {
    const res = await call('/api/v1/me');
    expect(res.status).toBe(401);
  });
});

describe('exchange rates endpoint', () => {
  it('serves cached rates from KV and reports a cache hit', async () => {
    const trip = await setupTrip();
    const cached = {
      base: 'JPY',
      date: '2026-12-18',
      rates: { AUD: 0.0096328, NZD: 0.0105, USD: 0.0064 },
    };
    await env.KV.put('rates:v1:JPY', JSON.stringify(cached));

    const res = await call('/api/v1/rates?base=JPY', { token: trip.owner.token });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ ...cached, cached: true });
  });

  it('validates the base currency and requires a session', async () => {
    const trip = await setupTrip();
    const bad = await call('/api/v1/rates?base=jpy', { token: trip.owner.token });
    expect(bad.status).toBe(400);

    const anonymous = await call('/api/v1/rates?base=JPY');
    expect(anonymous.status).toBe(401);
  });
});
