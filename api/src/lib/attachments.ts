import { looksLikeEml } from '@plan-d/shared';
import { ApiError } from './errors';

export type AttachmentExt = 'pdf' | 'eml';

export interface ValidAttachment {
  ext: AttachmentExt;
  mime: string;
  name: string;
}

const MIME_BY_EXT: Record<AttachmentExt, string> = {
  pdf: 'application/pdf',
  eml: 'message/rfc822',
};
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"
const MAX_NAME_LENGTH = 120;

/** Trip-scoped key prefix. Every booking file lives under trips/{tripId}/bookings/{bookingId}/. */
export function bookingFilesPrefix(tripId: string, bookingId?: string): string {
  return bookingId ? `trips/${tripId}/bookings/${bookingId}/` : `trips/${tripId}/`;
}

export function attachmentKey(tripId: string, bookingId: string, ext: AttachmentExt, unique: string): string {
  return `${bookingFilesPrefix(tripId, bookingId)}${unique}.${ext}`;
}

export function attachmentMime(ext: AttachmentExt): string {
  return MIME_BY_EXT[ext];
}

/** Keeps only the base name, without control characters, path separators or quotes. */
export function sanitizeFileName(raw: string, ext: AttachmentExt): string {
  const base = raw.split(/[\\/]/).pop() ?? '';
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f"<>:|?*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH)
    .trim();
  return cleaned.toLowerCase().endsWith(`.${ext}`) ? cleaned : `${cleaned || 'confirmation'}.${ext}`;
}

/** Checks the name, then the file's content. The client's declared MIME type is ignored. */
export function validateAttachment(fileName: string, bytes: Uint8Array): ValidAttachment {
  const match = /\.(pdf|eml)$/i.exec(fileName.trim());
  if (!match) throw new ApiError(400, 'attachment_type', 'Attach a .pdf or .eml file');
  const ext = match[1]!.toLowerCase() as AttachmentExt;

  if (bytes.byteLength === 0) throw new ApiError(400, 'attachment_empty', 'The file is empty');

  const valid = ext === 'pdf' ? startsWith(bytes, PDF_MAGIC) : looksLikeEml(bytes);
  if (!valid) throw new ApiError(400, 'attachment_invalid', `This file is not a valid .${ext} file`);

  return { ext, mime: MIME_BY_EXT[ext], name: sanitizeFileName(fileName, ext) };
}

function startsWith(bytes: Uint8Array, magic: number[]): boolean {
  return magic.every((byte, index) => bytes[index] === byte);
}

/** Deletes every object under a prefix. Lists and deletes in pages. */
export async function deleteObjectsWithPrefix(bucket: R2Bucket, prefix: string): Promise<void> {
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix, cursor });
    if (page.objects.length > 0) await bucket.delete(page.objects.map((object) => object.key));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
}
