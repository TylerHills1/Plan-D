/** Lightweight RFC 5322 / MIME reader for booking confirmations. Pure TypeScript, no Node APIs. */

export interface ParsedEmail {
  subject: string | null;
  /** Subject, then the plain-text body (or the HTML body converted to text). Capped for storage. */
  text: string;
}

export const EML_TEXT_MAX_CHARS = 20000;

const MAX_MIME_DEPTH = 6;
const HEADER_HINTS = ['from', 'to', 'subject', 'date', 'message-id', 'mime-version', 'received', 'return-path'];

interface Collected {
  plain: string[];
  html: string[];
}

/** Each char code is one byte. Keeps the raw bytes intact until a charset is known. */
function toBinary(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return out;
}

function bytesFromBinary(text: string): Uint8Array {
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

function decodeBytes(bytes: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

function base64ToBytes(text: string): Uint8Array {
  const clean = text.replace(/[^A-Za-z0-9+/]/g, '');
  try {
    return bytesFromBinary(atob(clean.padEnd(Math.ceil(clean.length / 4) * 4, '=')));
  } catch {
    return new Uint8Array();
  }
}

const SOFT_BREAK = /[ \t]*\n/y;

function quotedPrintableToBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  let length = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '=') {
      out[length++] = text.charCodeAt(i);
      continue;
    }
    const hex = text.slice(i + 1, i + 3);
    if (/^[0-9A-Fa-f]{2}$/.test(hex)) {
      out[length++] = parseInt(hex, 16);
      i += 2;
      continue;
    }
    SOFT_BREAK.lastIndex = i + 1;
    const soft = SOFT_BREAK.exec(text);
    if (soft) {
      i += soft[0].length;
      continue;
    }
    out[length++] = 0x3d;
  }
  return out.subarray(0, length);
}

/** Splits a header block or a MIME entity into its header block and body. */
function splitEntity(entity: string): { headerBlock: string; body: string } {
  const index = entity.indexOf('\n\n');
  if (index === -1) return { headerBlock: entity, body: '' };
  return { headerBlock: entity.slice(0, index), body: entity.slice(index + 2) };
}

/** First occurrence of each header wins. Names are lower-cased. Values are still raw bytes. */
function parseHeaders(headerBlock: string): Map<string, string> {
  const headers = new Map<string, string>();
  for (const line of headerBlock.replace(/\n[ \t]+/g, ' ').split('\n')) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    const name = line.slice(0, colon).trim().toLowerCase();
    if (!headers.has(name)) headers.set(name, line.slice(colon + 1).trim());
  }
  return headers;
}

function headerParam(value: string | undefined, name: string): string | null {
  if (!value) return null;
  const match = new RegExp(`(?:^|;)\\s*${name}\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))`, 'i').exec(value);
  return match ? (match[1] ?? match[2] ?? null) : null;
}

function mediaTypeOf(headers: Map<string, string>): string {
  return (headers.get('content-type') ?? 'text/plain').split(';')[0]!.trim().toLowerCase();
}

function charsetOf(headers: Map<string, string>): string {
  return headerParam(headers.get('content-type'), 'charset') ?? 'utf-8';
}

function decodeBody(body: string, headers: Map<string, string>): string {
  const encoding = (headers.get('content-transfer-encoding') ?? '7bit').toLowerCase();
  let bytes: Uint8Array;
  if (encoding === 'base64') bytes = base64ToBytes(body);
  else if (encoding === 'quoted-printable') bytes = quotedPrintableToBytes(body);
  else bytes = bytesFromBinary(body);
  return decodeBytes(bytes, charsetOf(headers));
}

/** Decodes a raw header value. Handles RFC 2047 encoded words such as =?UTF-8?B?...?=. */
function decodeHeaderValue(value: string | undefined): string {
  if (!value) return '';
  return decodeBytes(bytesFromBinary(value), 'utf-8')
    .replace(/(=\?[^?\s]+\?[bBqQ]\?[^?\s]*\?=)\s+(?==\?)/g, '$1')
    .replace(/=\?([^?\s]+)\?([bBqQ])\?([^?\s]*)\?=/g, (_match, charset: string, encoding: string, payload: string) => {
      const bytes = encoding.toUpperCase() === 'B' ? base64ToBytes(payload) : quotedPrintableToBytes(payload.replace(/_/g, ' '));
      return decodeBytes(bytes, charset.split('*')[0] ?? 'utf-8');
    })
    .trim();
}

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(text: string): string {
  return text.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code = entity[1]?.toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function htmlToText(html: string): string {
  const text = html
    .replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decodeEntities(text)
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n');
}

function splitParts(body: string, boundary: string): string[] {
  const delimiter = `\n--${boundary}`;
  const segments = `\n${body}`.split(delimiter).slice(1);
  const parts: string[] = [];
  for (const segment of segments) {
    if (segment.startsWith('--')) break;
    parts.push(segment.replace(/^[ \t]*\n/, ''));
  }
  return parts;
}

function collect(entity: string, depth: number, out: Collected): void {
  const { headerBlock, body } = splitEntity(entity);
  const headers = parseHeaders(headerBlock);
  const type = mediaTypeOf(headers);

  if (type.startsWith('multipart/')) {
    const boundary = headerParam(headers.get('content-type'), 'boundary');
    if (!boundary || depth >= MAX_MIME_DEPTH) return;
    for (const part of splitParts(body, boundary)) collect(part, depth + 1, out);
    return;
  }
  if ((headers.get('content-disposition') ?? '').toLowerCase().startsWith('attachment')) return;

  if (type === 'text/plain') out.plain.push(decodeBody(body, headers));
  else if (type === 'text/html') out.html.push(htmlToText(decodeBody(body, headers)));
}

/** Reads subject and body from a .eml file's raw bytes. Never throws on malformed input. */
export function parseEml(bytes: Uint8Array): ParsedEmail {
  const raw = toBinary(bytes).replace(/\r\n?/g, '\n');
  const { headerBlock } = splitEntity(raw);
  const subject = decodeHeaderValue(parseHeaders(headerBlock).get('subject')) || null;

  const collected: Collected = { plain: [], html: [] };
  collect(raw, 0, collected);
  const body = (collected.plain.length > 0 ? collected.plain : collected.html).join('\n\n').trim();

  const text = [subject, body].filter(Boolean).join('\n\n').slice(0, EML_TEXT_MAX_CHARS);
  return { subject, text };
}

/** Cheap check for the first 4 KB: no NUL bytes and a header block with a known header name. */
export function looksLikeEml(bytes: Uint8Array): boolean {
  if (bytes.indexOf(0) !== -1) return false;
  const head = toBinary(bytes.subarray(0, 4096)).replace(/\r\n?/g, '\n');
  const { headerBlock } = splitEntity(head);
  if (!/^[A-Za-z][A-Za-z0-9-]*:/.test(headerBlock)) return false;
  const names = [...parseHeaders(headerBlock).keys()];
  return names.some((name) => HEADER_HINTS.includes(name));
}
