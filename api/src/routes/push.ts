import { Hono } from 'hono';
import {
  parseInput,
  pushEndpointQuerySchema,
  pushSubscribeSchema,
  pushUnsubscribeSchema,
  type PushConfigResponse,
  type PushStatusResponse,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { readJson, validated } from '../lib/validate';
import { isDeviceSubscribed, subscribeDevice, unsubscribeDevice } from '../services/push';

export const pushRoutes = new Hono<AppEnv>();

const base = '/trips/:tripId/push';

pushRoutes.get(`${base}/config`, requireSession, requireTripMember, (c) => {
  return c.json({ publicKey: c.env.VAPID_PUBLIC_KEY || null } satisfies PushConfigResponse);
});

pushRoutes.get(`${base}/status`, requireSession, requireTripMember, async (c) => {
  const query = validated(parseInput(pushEndpointQuerySchema, c.req.query()));
  const subscribed = await isDeviceSubscribed(c.env.DB, c.get('actor'), query.endpoint);
  return c.json({ subscribed } satisfies PushStatusResponse);
});

pushRoutes.post(`${base}/subscription`, requireSession, requireTripMember, async (c) => {
  const body = validated(parseInput(pushSubscribeSchema, await readJson(c.req.raw)));
  await subscribeDevice(c.env.DB, c.get('actor'), body);
  return c.json({ subscribed: true } satisfies PushStatusResponse);
});

pushRoutes.delete(`${base}/subscription`, requireSession, requireTripMember, async (c) => {
  const body = validated(parseInput(pushUnsubscribeSchema, await readJson(c.req.raw)));
  await unsubscribeDevice(c.env.DB, c.get('actor'), body.endpoint);
  return c.json({ subscribed: false } satisfies PushStatusResponse);
});
