import type { Env } from '../../env';
import { vapidAuthorization, type VapidConfig } from './vapid';
import { encryptPayload, type PushKeys } from './encrypt';

const TTL_SECONDS = 24 * 60 * 60;

export interface PushTarget extends PushKeys {
  endpoint: string;
}

/** Null when either key is unset, which disables push without failing requests. */
export function vapidConfigFrom(env: Env): VapidConfig | null {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT) return null;
  return { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT };
}

/** Returns the push service's HTTP status. 404 and 410 mean the subscription has expired. */
export async function sendWebPush(config: VapidConfig, target: PushTarget, payload: string): Promise<number> {
  const body = await encryptPayload(new TextEncoder().encode(payload), target);
  const res = await fetch(target.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidAuthorization(target.endpoint, config),
      TTL: String(TTL_SECONDS),
      Urgency: 'normal',
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
    },
    body,
  });
  await res.body?.cancel();
  return res.status;
}
