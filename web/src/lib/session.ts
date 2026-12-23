import { useSyncExternalStore } from 'react';
import type { SessionGrant } from '@plan-d/shared';

const STORAGE_KEY = 'plan-d.session';

const listeners = new Set<() => void>();

function readStored(): SessionGrant | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SessionGrant) : null;
  } catch {
    return null;
  }
}

let current: SessionGrant | null = readStored();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSession(): SessionGrant | null {
  return current;
}

export function setSession(session: SessionGrant | null): void {
  current = session;
  if (session) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
  emit();
}

export function useSession(): SessionGrant | null {
  return useSyncExternalStore(subscribe, getSession, () => null);
}
