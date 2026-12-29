import type { Env } from '../env';
import { ApiError } from './errors';

/**
 * Constant-time comparison. Both sides are hashed first, so the comparison
 * runs over equal-length digests and leaks neither the secret's length nor a prefix match.
 */
export async function adminSecretMatches(secret: string | undefined, provided: string | null | undefined): Promise<boolean> {
  if (!secret || !provided) return false;
  const encoder = new TextEncoder();
  const [expected, actual] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(secret)),
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
  ]);
  const a = new Uint8Array(expected);
  const b = new Uint8Array(actual);
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

/** Fails closed: an unset ADMIN_SECRET looks like a missing route. */
export async function requireAdminSecret(env: Env, provided: string | null | undefined): Promise<void> {
  if (!env.ADMIN_SECRET) throw new ApiError(404, 'not_found', 'Route not found');
  if (!(await adminSecretMatches(env.ADMIN_SECRET, provided))) {
    throw new ApiError(403, 'forbidden', 'Invalid admin secret');
  }
}
