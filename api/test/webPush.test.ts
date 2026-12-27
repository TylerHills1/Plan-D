import { afterEach, describe, expect, it, vi } from 'vitest';
import { bookingPushRecipients, tripPushRecipients } from '@plan-d/shared';
import { base64urlToBytes, bytesToBase64url } from '../src/lib/base64url';
import { ecdhDeriveParams, encryptPayload } from '../src/lib/webPush/encrypt';
import { sendWebPush } from '../src/lib/webPush/send';
import { vapidAuthorization, type VapidConfig } from '../src/lib/webPush/vapid';

const encoder = new TextEncoder();

async function rawPublic(key: CryptoKey): Promise<Uint8Array> {
  return new Uint8Array((await crypto.subtle.exportKey('raw', key)) as ArrayBuffer);
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** Receiver side of RFC 8291, used only to prove the encrypted body round-trips. */
async function decryptPayload(body: Uint8Array, clientPrivate: CryptoKey, clientPublic: Uint8Array, auth: Uint8Array) {
  const salt = body.slice(0, 16);
  const idLength = body[20] ?? 0;
  const serverPublic = body.slice(21, 21 + idLength);
  const ciphertext = body.slice(21 + idLength);

  const serverKey = await crypto.subtle.importKey('raw', serverPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits(ecdhDeriveParams(serverKey), clientPrivate, 256),
  );
  const ikm = await hkdf(auth, shared, concat(encoder.encode('WebPush: info\0'), clientPublic, serverPublic), 32);
  const cek = await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const padded = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aesKey, ciphertext));
  expect(padded[padded.length - 1]).toBe(2);
  return padded.slice(0, -1);
}

async function makeVapid(): Promise<VapidConfig> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
  const raw = await rawPublic(pair.publicKey);
  return { publicKey: bytesToBase64url(raw), privateKey: jwk.d!, subject: 'mailto:test@example.com' };
}

describe('Web Push payload encryption (RFC 8291)', () => {
  it('round-trips a payload through aes128gcm', async () => {
    const client = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
    const clientPublic = await rawPublic(client.publicKey);
    const auth = crypto.getRandomValues(new Uint8Array(16));

    const message = JSON.stringify({ title: 'New idea · Japan', body: 'Tyler suggested Senso-ji', url: '/trips/t/ideas', tag: 'x' });
    const body = await encryptPayload(encoder.encode(message), {
      p256dh: bytesToBase64url(clientPublic),
      auth: bytesToBase64url(auth),
    });

    const plain = await decryptPayload(body, client.privateKey, clientPublic, auth);
    expect(new TextDecoder().decode(plain)).toBe(message);
  });

  it('rejects oversized payloads instead of sending a truncated record', async () => {
    const client = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
    const clientPublic = await rawPublic(client.publicKey);
    await expect(
      encryptPayload(new Uint8Array(5000), {
        p256dh: bytesToBase64url(clientPublic),
        auth: bytesToBase64url(crypto.getRandomValues(new Uint8Array(16))),
      }),
    ).rejects.toThrow('too large');
  });
});

describe('VAPID authorization', () => {
  afterEach(() => vi.restoreAllMocks());

  it('signs an ES256 JWT scoped to the push service origin', async () => {
    const config = await makeVapid();
    const endpoint = 'https://web.push.apple.com/QWERTY123';
    const header = await vapidAuthorization(endpoint, config, 1_700_000_000_000);

    const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header);
    expect(match).not.toBeNull();
    const [, headerPart = '', claimsPart = '', signaturePart = '', publicKey = ''] = match!;
    expect(publicKey).toBe(config.publicKey);

    const claims = JSON.parse(new TextDecoder().decode(base64urlToBytes(claimsPart)));
    expect(claims).toEqual({ aud: 'https://web.push.apple.com', exp: 1_700_000_000 + 12 * 60 * 60, sub: config.subject });

    const publicKeyObject = await crypto.subtle.importKey(
      'raw',
      base64urlToBytes(config.publicKey),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKeyObject,
      base64urlToBytes(signaturePart),
      encoder.encode(`${headerPart}.${claimsPart}`),
    );
    expect(valid).toBe(true);
  });

  it('sends the encrypted body with aes128gcm headers and returns the status', async () => {
    const config = await makeVapid();
    const client = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
    const clientPublic = bytesToBase64url(await rawPublic(client.publicKey));
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 410 }));

    const status = await sendWebPush(
      config,
      {
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
        p256dh: clientPublic,
        auth: bytesToBase64url(crypto.getRandomValues(new Uint8Array(16))),
      },
      '{"title":"t"}',
    );

    expect(status).toBe(410);
    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://fcm.googleapis.com/fcm/send/abc');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization?.startsWith('vapid t=')).toBe(true);
    expect(headers['Content-Encoding']).toBe('aes128gcm');
    expect(headers.TTL).toBe(String(24 * 60 * 60));
  });
});

describe('push recipients', () => {
  const members = ['owner', 'admin', 'member'];

  it('never pushes private bookings', () => {
    expect(bookingPushRecipients({ visibility: 'private', sharedMemberIds: [] }, 'owner', members)).toEqual([]);
  });

  it('pushes shared_all to everyone except the actor', () => {
    expect(bookingPushRecipients({ visibility: 'shared_all', sharedMemberIds: [] }, 'admin', members)).toEqual([
      'owner',
      'member',
    ]);
  });

  it('pushes selected bookings only to the chosen active members', () => {
    expect(
      bookingPushRecipients({ visibility: 'shared_selected', sharedMemberIds: ['member', 'removed-user'] }, 'owner', members),
    ).toEqual(['member']);
  });

  it('pushes ideas and stops to all other members', () => {
    expect(tripPushRecipients('member', members)).toEqual(['owner', 'admin']);
  });
});
