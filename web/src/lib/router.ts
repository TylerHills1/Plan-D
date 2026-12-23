import { useSyncExternalStore } from 'react';

export const TABS = ['map', 'ideas', 'itinerary', 'bookings', 'group'] as const;
export type TabId = (typeof TABS)[number];

/** Contextual panels that can be opened directly through preserved deep links. */
export type TripPanel = 'stops' | 'settings';

export type Route =
  | { name: 'home' }
  | { name: 'invite'; token: string }
  | { name: 'trip'; tripId: string; tab: TabId; panel?: TripPanel };

export function parsePath(pathname: string): Route {
  const [first, second, third] = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  if (first === 'invite' && second) return { name: 'invite', token: second };
  if (first === 'trips' && second) {
    if (third === 'destinations') return { name: 'trip', tripId: second, tab: 'map', panel: 'stops' };
    if (third === 'info') return { name: 'trip', tripId: second, tab: 'group', panel: 'settings' };
    const tab = TABS.find((candidate) => candidate === third) ?? 'map';
    return { name: 'trip', tripId: second, tab };
  }
  return { name: 'home' };
}

const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', emit);
}

export function navigate(path: string): void {
  window.history.pushState(null, '', path);
  emit();
}

export function useRoute(): Route {
  const pathname = useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => '/',
  );
  return parsePath(pathname);
}
