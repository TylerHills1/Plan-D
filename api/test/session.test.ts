import { describe, expect, it } from 'vitest';
import { SESSION_TTL_SECONDS } from '../src/auth/session';

describe('session lifetime', () => {
  it('keeps guest sessions for 18 months', () => {
    expect(SESSION_TTL_SECONDS).toBe(47_304_000);
  });
});
