/** Stored only after the server accepts the secret. Cleared by "Hide Dev Mode". Kept import-free so the API client can read it. */
const KEY = 'plan-d.adminSecret';

export function getDevSecret(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setDevSecret(secret: string | null): void {
  try {
    if (secret === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, secret);
  } catch {
    // Storage unavailable (private mode). Dev Mode simply stays locked.
  }
}
