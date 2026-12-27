import {
  bookingPushRecipients,
  tripPushRecipients,
  type Actor,
  type PushPayload,
} from '@plan-d/shared';
import type { Env } from '../env';
import { parseMemberIds, toBookingView } from '../db/booking-mappers';
import { findBookingRow } from '../db/bookings';
import { findDestination } from '../db/destinations';
import { findActiveMember, listActiveMemberIds } from '../db/members';
import {
  deletePushSubscriptionByIdStatement,
  listTripPushSubscriptions,
  type PushSubscriptionRow,
} from '../db/pushSubscriptions';
import { findPlace } from '../db/places';
import { findSuggestionRow } from '../db/suggestions';
import { findTrip } from '../db/trips';
import { sendWebPush, vapidConfigFrom } from '../lib/webPush/send';
import type { VapidConfig } from '../lib/webPush/vapid';

/**
 * Each push is one outbound subrequest. Free Workers allow 50 per request,
 * so a single event never sends more than this many.
 */
export const MAX_PUSHES_PER_EVENT = 40;

const EXPIRED_STATUSES = new Set([404, 410]);

async function fanOut(env: Env, tripId: string, recipientIds: string[], payload: PushPayload): Promise<void> {
  const config = vapidConfigFrom(env);
  if (!config || recipientIds.length === 0) return;

  const recipients = new Set(recipientIds);
  const subscriptions = (await listTripPushSubscriptions(env.DB, tripId)).filter((row) =>
    recipients.has(row.member_id),
  );
  if (subscriptions.length > MAX_PUSHES_PER_EVENT) {
    console.warn(`push capped at ${MAX_PUSHES_PER_EVENT} of ${subscriptions.length} devices for trip ${tripId}`);
  }

  const body = JSON.stringify(payload);
  await Promise.allSettled(
    subscriptions.slice(0, MAX_PUSHES_PER_EVENT).map((row) => sendOne(env, config, row, body)),
  );
}

async function sendOne(env: Env, config: VapidConfig, row: PushSubscriptionRow, body: string): Promise<void> {
  const status = await sendWebPush(config, row, body);
  if (EXPIRED_STATUSES.has(status)) {
    await deletePushSubscriptionByIdStatement(env.DB, row.id).run();
  } else if (status >= 400) {
    console.warn(`push to ${new URL(row.endpoint).origin} failed with status ${status}`);
  }
}

async function tripContext(env: Env, actor: Actor): Promise<{ tripTitle: string; actorName: string }> {
  const [trip, member] = await Promise.all([
    findTrip(env.DB, actor.tripId),
    findActiveMember(env.DB, actor.tripId, actor.userId),
  ]);
  return { tripTitle: trip?.title ?? 'PLAN-D', actorName: member?.display_name ?? 'A member' };
}

/** Runs in waitUntil. Failures are logged and never reach the API response. */
function background(label: string, task: Promise<void>): Promise<void> {
  return task.catch((error: unknown) => {
    console.error(`${label} push failed`, error);
  });
}

async function bookingPush(env: Env, actor: Actor, bookingId: string): Promise<void> {
  const row = await findBookingRow(env.DB, actor.tripId, actor.userId, bookingId);
  if (!row) return;
  const recipientIds = bookingPushRecipients(
    { visibility: row.visibility, sharedMemberIds: parseMemberIds(row.shared_member_ids) },
    actor.userId,
    await listActiveMemberIds(env.DB, actor.tripId),
  );
  if (recipientIds.length === 0) return;

  const { tripTitle, actorName } = await tripContext(env, actor);
  const booking = toBookingView(row, actor);
  await fanOut(env, actor.tripId, recipientIds, {
    title: `New booking · ${tripTitle}`,
    body: `${actorName} added ${booking.displayTitle}`,
    url: `/trips/${actor.tripId}/bookings`,
    tag: `booking:${bookingId}`,
  });
}

async function destinationPush(env: Env, actor: Actor, destinationId: string): Promise<void> {
  const destination = await findDestination(env.DB, actor.tripId, destinationId);
  if (!destination) return;
  const recipientIds = tripPushRecipients(actor.userId, await listActiveMemberIds(env.DB, actor.tripId));
  if (recipientIds.length === 0) return;

  const [{ tripTitle, actorName }, place] = await Promise.all([
    tripContext(env, actor),
    findPlace(env.DB, destination.place_id),
  ]);
  await fanOut(env, actor.tripId, recipientIds, {
    title: `New stop · ${tripTitle}`,
    body: `${actorName} added ${place?.name ?? 'a stop'}`,
    url: `/trips/${actor.tripId}/destinations`,
    tag: `destination:${destinationId}`,
  });
}

async function suggestionPush(env: Env, actor: Actor, suggestionId: string): Promise<void> {
  const suggestion = await findSuggestionRow(env.DB, actor.tripId, suggestionId);
  if (!suggestion) return;
  const recipientIds = tripPushRecipients(actor.userId, await listActiveMemberIds(env.DB, actor.tripId));
  if (recipientIds.length === 0) return;

  const { tripTitle, actorName } = await tripContext(env, actor);
  await fanOut(env, actor.tripId, recipientIds, {
    title: `New idea · ${tripTitle}`,
    body: `${actorName} suggested ${suggestion.title}`,
    url: `/trips/${actor.tripId}/ideas`,
    tag: `suggestion:${suggestionId}`,
  });
}

export function notifyBookingAdded(env: Env, actor: Actor, bookingId: string): Promise<void> {
  return background('booking', bookingPush(env, actor, bookingId));
}

export function notifyDestinationAdded(env: Env, actor: Actor, destinationId: string): Promise<void> {
  return background('destination', destinationPush(env, actor, destinationId));
}

export function notifySuggestionAdded(env: Env, actor: Actor, suggestionId: string): Promise<void> {
  return background('suggestion', suggestionPush(env, actor, suggestionId));
}
