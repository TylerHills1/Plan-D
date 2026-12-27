import { base64urlToBytes } from '../base64url';

/** Largest single aes128gcm record (RFC 8188). Push payloads here are far smaller. */
const RECORD_SIZE = 4096;
const TAG_BYTES = 16;
const HEADER_FIXED_BYTES = 21;

const encoder = new TextEncoder();

/** The runtime reads `public`; workers-types spells the field `$public`. */
export function ecdhDeriveParams(publicKey: CryptoKey): SubtleCryptoDeriveKeyAlgorithm {
  return { name: 'ECDH', public: publicKey } as unknown as SubtleCryptoDeriveKeyAlgorithm;
}

export interface PushKeys {
  /** Client public key, uncompressed P-256, base64url. */
  p256dh: string;
  /** 16-byte client auth secret, base64url. */
  auth: string;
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
  const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8);
  return new Uint8Array(bits);
}

/** RFC 8291 aes128gcm encryption of one push payload, returning the full request body. */
export async function encryptPayload(plaintext: Uint8Array, keys: PushKeys): Promise<Uint8Array> {
  if (plaintext.length > RECORD_SIZE - TAG_BYTES - 1 - HEADER_FIXED_BYTES) {
    throw new Error('Push payload is too large for a single record');
  }
  const clientPublic = base64urlToBytes(keys.p256dh);
  const authSecret = base64urlToBytes(keys.auth);

  const clientKey = await crypto.subtle.importKey(
    'raw',
    clientPublic,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );
  const ephemeral = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])) as CryptoKeyPair;
  const serverPublic = new Uint8Array((await crypto.subtle.exportKey('raw', ephemeral.publicKey)) as ArrayBuffer);
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(ecdhDeriveParams(clientKey), ephemeral.privateKey, 256),
  );

  const keyInfo = concat(encoder.encode('WebPush: info\0'), clientPublic, serverPublic);
  const ikm = await hkdf(authSecret, sharedSecret, keyInfo, 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const padded = concat(plaintext, new Uint8Array([2]));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, padded),
  );

  const recordSize = new Uint8Array([0, 0, RECORD_SIZE >> 8, RECORD_SIZE & 0xff]);
  return concat(salt, recordSize, new Uint8Array([serverPublic.length]), serverPublic, ciphertext);
}
