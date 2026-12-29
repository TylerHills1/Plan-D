import type { Actor, PushPayload, PushSubscribeInput, PushTestResponse } from '@plan-d/shared';
import type { Env } from '../env';
import {
  deletePushSubscriptionStatement,
  findPushSubscription,
  listMemberPushSubscriptions,
  upsertPushSubscriptionStatement,
} from '../db/pushSubscriptions';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { sendWebPush, vapidConfigFrom } from '../lib/webPush/send';

export async function subscribeDevice(db: D1Database, actor: Actor, input: PushSubscribeInput): Promise<void> {
  await upsertPushSubscriptionStatement(db, {
    id: ulid(),
    trip_id: actor.tripId,
    member_id: actor.userId,
    endpoint: input.endpoint,
    p256dh: input.keys.p256dh,
    auth: input.keys.auth,
    created_at: nowIso(),
  }).run();
}

export async function unsubscribeDevice(db: D1Database, actor: Actor, endpoint: string): Promise<void> {
  await deletePushSubscriptionStatement(db, actor.tripId, actor.userId, endpoint).run();
}

export async function isDeviceSubscribed(db: D1Database, actor: Actor, endpoint: string): Promise<boolean> {
  return (await findPushSubscription(db, actor.tripId, actor.userId, endpoint)) !== null;
}

/** Sends to the caller's own devices in this trip only. Self-exclusion does not apply. Reports raw push service statuses. */
export async function sendTestPush(env: Env, actor: Actor): Promise<PushTestResponse> {
  const config = vapidConfigFrom(env);
  if (!config) throw new ApiError(503, 'push_not_configured', 'Push is not configured on the server');

  const payload = JSON.stringify({
    title: 'Plan-D Test Notification — Push is working!',
    body: 'Sent from Developer & Diagnostics.',
    url: '/',
    tag: 'plan-d-test',
  } satisfies PushPayload);
  const rows = await listMemberPushSubscriptions(env.DB, actor.tripId, actor.userId);
  const results = await Promise.all(
    rows.map(async (row) => ({
      endpointOrigin: new URL(row.endpoint).origin,
      status: await sendWebPush(config, row, payload),
    })),
  );
  return { results };
}
