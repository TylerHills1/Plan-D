import { base64urlToBytes, bytesToBase64url } from '../base64url';

/** Push services accept VAPID tokens valid for up to 24 hours. */
const TOKEN_TTL_SECONDS = 12 * 60 * 60;

export interface VapidConfig {
  /** Uncompressed P-256 public key, 65 bytes, base64url. */
  publicKey: string;
  /** Raw P-256 private scalar, 32 bytes, base64url. */
  privateKey: string;
  subject: string;
}

const encoder = new TextEncoder();

async function importSigningKey(config: VapidConfig): Promise<CryptoKey> {
  const publicBytes = base64urlToBytes(config.publicKey);
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      d: config.privateKey,
      x: bytesToBase64url(publicBytes.slice(1, 33)),
      y: bytesToBase64url(publicBytes.slice(33, 65)),
      ext: true,
      key_ops: ['sign'],
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
}

/** Builds the Authorization header value (RFC 8292) for one push endpoint. */
export async function vapidAuthorization(endpoint: string, config: VapidConfig, now = Date.now()): Promise<string> {
  const header = bytesToBase64url(encoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = bytesToBase64url(
    encoder.encode(
      JSON.stringify({
        aud: new URL(endpoint).origin,
        exp: Math.floor(now / 1000) + TOKEN_TTL_SECONDS,
        sub: config.subject,
      }),
    ),
  );
  const signingInput = `${header}.${claims}`;
  const key = await importSigningKey(config);
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(signingInput));
  return `vapid t=${signingInput}.${bytesToBase64url(new Uint8Array(signature))}, k=${config.publicKey}`;
}
