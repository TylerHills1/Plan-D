import type { Actor, PushSubscribeInput } from '@plan-d/shared';
import {
  deletePushSubscriptionStatement,
  findPushSubscription,
  upsertPushSubscriptionStatement,
} from '../db/pushSubscriptions';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';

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
