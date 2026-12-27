import { clientsClaim, skipWaiting } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import type { PushPayload } from '@plan-d/shared';

declare global {
  interface WorkerGlobalScope {
    __WB_MANIFEST: (string | { url: string; revision: string | null })[];
  }
}

const worker = self as unknown as ServiceWorkerGlobalScope;
const APP_ICON = '/icon-192.png';

skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }));

worker.addEventListener('push', (event: PushEvent) => {
  const payload = readPayload(event);
  event.waitUntil(
    worker.registration.showNotification(payload?.title ?? 'PLAN-D', {
      body: payload?.body,
      tag: payload?.tag,
      icon: APP_ICON,
      badge: APP_ICON,
      data: { url: payload?.url ?? '/' },
    }),
  );
});

worker.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  event.waitUntil(openTarget(String(event.notification.data?.url ?? '/')));
});

function readPayload(event: PushEvent): PushPayload | null {
  try {
    return (event.data?.json() as PushPayload | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Only same-origin paths are followed, so a payload can never send the user elsewhere. */
async function openTarget(path: string): Promise<void> {
  const origin = worker.location.origin;
  const parsed = new URL(path, origin);
  const url = parsed.origin === origin ? parsed.href : `${origin}/`;

  const windows = await worker.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const existing = windows.find((client): client is WindowClient => 'focus' in client);
  if (existing) {
    await existing.navigate(url).catch(() => null);
    await existing.focus();
    return;
  }
  await worker.clients.openWindow(url);
}
