const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Sortable 26-character ID: 10 characters of timestamp, then 16 random. */
export function ulid(now = Date.now()): string {
  let time = '';
  let rest = now;
  for (let i = 0; i < 10; i++) {
    time = ALPHABET.charAt(rest % 32) + time;
    rest = Math.floor(rest / 32);
  }
  let random = '';
  for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
    random += ALPHABET.charAt(byte % 32);
  }
  return time + random;
}
