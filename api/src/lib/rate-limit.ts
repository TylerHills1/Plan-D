import { ApiError } from './errors';

/**
 * Soft fixed-window limit backed by KV. KV is eventually consistent, so this
 * stops bursts from one IP but is not an exact counter.
 */
export async function enforceRateLimit(
  kv: KVNamespace,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const current = Number((await kv.get(key)) ?? '0');
  if (current >= limit) {
    throw new ApiError(429, 'rate_limited', 'Too many attempts. Try again later.');
  }
  await kv.put(key, String(current + 1), { expirationTtl: windowSeconds });
}
