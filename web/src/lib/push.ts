import { api } from '../api/endpoints';

export type PushState = 'loading' | 'on' | 'off' | 'blocked' | 'unsupported' | 'needs-home-screen';

/** Running from the Home Screen (iOS standalone or display-mode: standalone). */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** iOS only delivers web push to apps installed on the Home Screen, not to Safari tabs. */
export function needsHomeScreen(): boolean {
  return isIos() && !isStandalone();
}

function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function vapidKeyBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function readPushState(tripId: string): Promise<PushState> {
  if (needsHomeScreen()) return 'needs-home-screen';
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const subscription = await currentSubscription();
  if (!subscription) return 'off';
  const { subscribed } = await api.getPushStatus(tripId, subscription.endpoint);
  return subscribed ? 'on' : 'off';
}

/** Must run from a user tap, since Notification.requestPermission() requires a gesture. */
export async function enablePush(tripId: string): Promise<void> {
  const permission = await Notification.requestPermission();
  if (permission === 'denied') throw new Error('Notifications are blocked. Allow them in your device settings.');
  if (permission !== 'granted') throw new Error('Notifications weren’t allowed.');

  const { publicKey } = await api.getPushConfig(tripId);
  if (!publicKey) throw new Error('Notifications aren’t set up on the server yet.');

  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapidKeyBytes(publicKey),
    }));

  const keys = subscription.toJSON().keys;
  if (!keys?.p256dh || !keys.auth) throw new Error('This device didn’t return push keys. Try again.');
  await api.subscribePush(tripId, { endpoint: subscription.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } });
}

/** Removes this device from this trip only. The browser subscription stays for other trips. */
export async function disablePush(tripId: string): Promise<void> {
  const subscription = await currentSubscription();
  if (subscription) await api.unsubscribePush(tripId, subscription.endpoint);
}
