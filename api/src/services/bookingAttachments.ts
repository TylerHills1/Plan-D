import { BOOKING_ATTACHMENT_MAX_BYTES, parseEml, type Actor, type BookingView } from '@plan-d/shared';
import { toBookingView } from '../db/booking-mappers';
import { setAttachmentStatement } from '../db/bookings';
import { attachmentKey, validateAttachment } from '../lib/attachments';
import { ApiError } from '../lib/errors';
import { ulid } from '../lib/ids';
import { nowIso } from '../lib/time';
import { assertCanEditBooking, requireVisibleBooking } from './bookings';

export interface BookingAttachmentFile {
  body: ReadableStream;
  size: number;
  name: string;
  mime: string;
}

function noFile(): ApiError {
  return new ApiError(404, 'attachment_not_found', 'This booking has no file');
}

/** Replaces any existing file. A .eml fills the confirmation text only when the booking has none. */
export async function uploadBookingAttachment(
  db: D1Database,
  bucket: R2Bucket,
  actor: Actor,
  bookingId: string,
  file: File,
): Promise<BookingView> {
  const row = await requireVisibleBooking(db, actor, bookingId);
  assertCanEditBooking(actor, row);
  if (file.size > BOOKING_ATTACHMENT_MAX_BYTES) {
    throw new ApiError(413, 'attachment_too_large', 'Files must be 5 MB or smaller');
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > BOOKING_ATTACHMENT_MAX_BYTES) {
    throw new ApiError(413, 'attachment_too_large', 'Files must be 5 MB or smaller');
  }
  const valid = validateAttachment(file.name, bytes);
  const parsed = valid.ext === 'eml' ? parseEml(bytes) : null;
  const key = attachmentKey(actor.tripId, row.id, valid.ext, ulid());

  await bucket.put(key, bytes, { httpMetadata: { contentType: valid.mime } });
  try {
    await setAttachmentStatement(db, {
      tripId: actor.tripId,
      id: row.id,
      key,
      name: valid.name,
      mime: valid.mime,
      confirmationText: row.confirmation_text || parsed?.text || null,
      updatedAt: nowIso(),
    }).run();
  } catch (error) {
    await bucket.delete(key);
    throw error;
  }
  if (row.attachment_key) await bucket.delete(row.attachment_key);

  return toBookingView(await requireVisibleBooking(db, actor, row.id), actor);
}

/** Visibility follows the booking: a row the viewer cannot see returns 404 before any file is read. */
export async function readBookingAttachment(
  db: D1Database,
  bucket: R2Bucket,
  actor: Actor,
  bookingId: string,
): Promise<BookingAttachmentFile> {
  const row = await requireVisibleBooking(db, actor, bookingId);
  if (!row.attachment_key || !row.attachment_name || !row.attachment_mime) throw noFile();

  const object = await bucket.get(row.attachment_key);
  if (!object) throw noFile();
  return {
    body: object.body,
    size: object.size,
    name: row.attachment_name,
    mime: row.attachment_mime,
  };
}

/** Clears the file reference. The confirmation text stays, since the user may still want it. */
export async function removeBookingAttachment(
  db: D1Database,
  bucket: R2Bucket,
  actor: Actor,
  bookingId: string,
): Promise<BookingView> {
  const row = await requireVisibleBooking(db, actor, bookingId);
  assertCanEditBooking(actor, row);
  if (!row.attachment_key) throw noFile();

  await setAttachmentStatement(db, {
    tripId: actor.tripId,
    id: row.id,
    key: null,
    name: null,
    mime: null,
    confirmationText: row.confirmation_text,
    updatedAt: nowIso(),
  }).run();
  await bucket.delete(row.attachment_key);

  return toBookingView(await requireVisibleBooking(db, actor, row.id), actor);
}
