import type { Env } from '../env';
import { ApiError } from '../lib/errors';
import { randomToken, sha256Hex } from '../lib/crypto';

/** 18 months. */
export const SESSION_TTL_SECONDS = 47_304_000;

const sessionKey = async (token: string): Promise<string> => `session:${await sha256Hex(token)}`;

export async function createSession(env: Env, userId: string): Promise<string> {
  const token = randomToken();
  await env.KV.put(await sessionKey(token), JSON.stringify({ userId }), {
    expirationTtl: SESSION_TTL_SECONDS,
  });
  return token;
}

/** Returns null when no Authorization header is sent. Throws when a header is present but invalid. */
export async function sessionUserIdFrom(env: Env, request: Request): Promise<string | null> {
  const header = request.headers.get('Authorization');
  if (!header) return null;

  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const raw = token ? await env.KV.get(await sessionKey(token)) : null;
  if (!raw) throw new ApiError(401, 'invalid_session', 'Session is invalid or expired');

  return (JSON.parse(raw) as { userId: string }).userId;
}
