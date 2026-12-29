import { useSyncExternalStore } from 'react';
import { api } from '../api/endpoints';
import { getDevSecret, setDevSecret } from './devSecret';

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

export function isDevUnlocked(): boolean {
  return getDevSecret() !== null;
}

export function useDevMode(): boolean {
  return useSyncExternalStore(subscribe, isDevUnlocked, () => false);
}

/** The server must accept the secret before it is stored. Throws ApiError when it is rejected. */
export async function unlockDevMode(secret: string): Promise<void> {
  await api.verifyAdminSecret(secret);
  setDevSecret(secret);
  emit();
}

export function lockDevMode(): void {
  setDevSecret(null);
  emit();
}

/** Reads ?dev=<secret> once, strips it from the address bar before verifying, then unlocks if accepted. */
export function captureDevParam(): void {
  const url = new URL(window.location.href);
  const secret = url.searchParams.get('dev');
  if (secret === null) return;
  url.searchParams.delete('dev');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  void unlockDevMode(secret).catch(() => console.warn('Dev Mode: secret not accepted'));
}
