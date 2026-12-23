import { useSyncExternalStore } from 'react';

export interface UserPreferences {
  showCurrencyConversions: boolean;
  defaultMap3d: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  showCurrencyConversions: true,
  defaultMap3d: true,
};

const STORAGE_KEY = 'pland:preferences';
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedPreferences: UserPreferences = DEFAULT_PREFERENCES;

function readRaw(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parsePreferences(raw: string | null): UserPreferences {
  if (!raw) return DEFAULT_PREFERENCES;
  try {
    const parsed = JSON.parse(raw) as Partial<UserPreferences> | null;
    return {
      showCurrencyConversions:
        typeof parsed?.showCurrencyConversions === 'boolean'
          ? parsed.showCurrencyConversions
          : DEFAULT_PREFERENCES.showCurrencyConversions,
      defaultMap3d:
        typeof parsed?.defaultMap3d === 'boolean' ? parsed.defaultMap3d : DEFAULT_PREFERENCES.defaultMap3d,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function getSnapshot(): UserPreferences {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPreferences = parsePreferences(raw);
  }
  return cachedPreferences;
}

function getServerSnapshot(): UserPreferences {
  return DEFAULT_PREFERENCES;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getPreferences(): UserPreferences {
  return getSnapshot();
}

export function updatePreferences(patch: Partial<UserPreferences>): void {
  const next = { ...getSnapshot(), ...patch };
  cachedPreferences = next;
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
  } catch {
    // Keep the in-memory value when storage is unavailable.
  }
  emit();
}

export function usePreferences(): [UserPreferences, (patch: Partial<UserPreferences>) => void] {
  const preferences = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return [preferences, updatePreferences];
}
