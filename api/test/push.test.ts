import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import type { Env } from '../src/env';
import { call, setupTrip } from './helpers';

const endpoint = 'https://fcm.googleapis.com/fcm/send/device-a';
const keys = { p256dh: 'BPlaceholderPublicKeyBase64url', auth: 'AuthSecretBase64url' };

function pushPath(tripId: string, suffix: string): string {
  return `/api/v1/trips/${tripId}/push/${suffix}`;
}

/** wrangler.toml may hold a live key, so the VAPID value is set explicitly per test. */
async function readConfig(tripId: string, token: string, publicKey: string | undefined) {
  const testEnv = Object.assign(Object.create(env), { VAPID_PUBLIC_KEY: publicKey }) as Env;
  const res = await app.fetch(
    new Request(`http://localhost${pushPath(tripId, 'config')}`, { headers: { Authorization: `Bearer ${token}` } }),
    testEnv,
  );
  return { status: res.status, json: await res.json() };
}

describe('push subscriptions', () => {
  it('reports the configured VAPID public key', async () => {
    const trip = await setupTrip();
    const res = await readConfig(trip.tripId, trip.member.token, 'BTestVapidPublicKey');
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ publicKey: 'BTestVapidPublicKey' });
  });

  it('reports no public key while VAPID is unset', async () => {
    const trip = await setupTrip();
    const res = await readConfig(trip.tripId, trip.member.token, undefined);
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ publicKey: null });
  });

  it('subscribes, reports status, and unsubscribes one device for one trip', async () => {
    const trip = await setupTrip();
    const token = trip.member.token;

    const before = await call(`${pushPath(trip.tripId, 'status')}?endpoint=${encodeURIComponent(endpoint)}`, { token });
    expect(before.json).toEqual({ subscribed: false });

    const subscribed = await call(pushPath(trip.tripId, 'subscription'), {
      method: 'POST',
      token,
      body: { endpoint, keys },
    });
    expect(subscribed.status).toBe(200);
    expect(subscribed.json).toEqual({ subscribed: true });

    const again = await call(pushPath(trip.tripId, 'subscription'), {
      method: 'POST',
      token,
      body: { endpoint, keys: { ...keys, auth: 'RotatedAuthSecret' } },
    });
    expect(again.status).toBe(200);

    const after = await call(`${pushPath(trip.tripId, 'status')}?endpoint=${encodeURIComponent(endpoint)}`, { token });
    expect(after.json).toEqual({ subscribed: true });

    const removed = await call(pushPath(trip.tripId, 'subscription'), {
      method: 'DELETE',
      token,
      body: { endpoint },
    });
    expect(removed.json).toEqual({ subscribed: false });
  });

  it('keeps a device subscribed to other trips when one trip is unsubscribed', async () => {
    const first = await setupTrip();
    const second = await setupTrip();
    const shared = 'https://updates.push.services.mozilla.com/wpush/v2/device-b';

    await call(pushPath(first.tripId, 'subscription'), { method: 'POST', token: first.owner.token, body: { endpoint: shared, keys } });
    await call(pushPath(second.tripId, 'subscription'), { method: 'POST', token: second.owner.token, body: { endpoint: shared, keys } });

    await call(pushPath(first.tripId, 'subscription'), { method: 'DELETE', token: first.owner.token, body: { endpoint: shared } });

    const stillOnSecond = await call(`${pushPath(second.tripId, 'status')}?endpoint=${encodeURIComponent(shared)}`, {
      token: second.owner.token,
    });
    expect(stillOnSecond.json).toEqual({ subscribed: true });
  });

  it('lets the owner delete a trip that still has push subscriptions', async () => {
    const trip = await setupTrip();
    await call(pushPath(trip.tripId, 'subscription'), {
      method: 'POST',
      token: trip.owner.token,
      body: { endpoint, keys },
    });

    const res = await call(`/api/v1/trips/${trip.tripId}`, { method: 'DELETE', token: trip.owner.token });
    expect(res.status).toBe(200);
  });

  it('rejects non-https endpoints and requests without a session', async () => {
    const trip = await setupTrip();
    const insecure = await call(pushPath(trip.tripId, 'subscription'), {
      method: 'POST',
      token: trip.member.token,
      body: { endpoint: 'http://push.example/abc', keys },
    });
    expect(insecure.status).toBe(400);

    const anonymous = await call(pushPath(trip.tripId, 'config'));
    expect(anonymous.status).toBe(401);
  });
});
