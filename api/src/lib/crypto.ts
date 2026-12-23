/** URL-safe random token, 32 bytes by default. */
export function randomToken(byteLength = 32): string {
  let binary = '';
  for (const byte of crypto.getRandomValues(new Uint8Array(byteLength))) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
