import { Hono } from 'hono';
import {
  BOOKING_ATTACHMENT_MAX_BYTES,
  createBookingSchema,
  parseInput,
  updateBookingSchema,
  type BookingListResponse,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { adminViewer } from '../auth/adminViewer';
import { ApiError } from '../lib/errors';
import { readJson, validated } from '../lib/validate';
import { createBooking, deleteBooking, listBookings, updateBooking } from '../services/bookings';
import { notifyBookingAdded } from '../services/notifications';
import {
  readBookingAttachment,
  removeBookingAttachment,
  uploadBookingAttachment,
} from '../services/bookingAttachments';

export const bookingRoutes = new Hono<AppEnv>();

/** Allows for multipart boundaries and headers on top of the file itself. */
const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

/** RFC 5987 encoding, so any name survives in the header. */
function attachmentDisposition(name: string): string {
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename*=UTF-8''${encoded}`;
}

/** Shared bookings plus the actor's own private bookings. The filter is applied in SQL. */
bookingRoutes.get('/trips/:tripId/bookings', requireSession, requireTripMember, adminViewer, async (c) => {
  const bookings = await listBookings(c.env.DB, c.get('actor'));
  return c.json({ bookings } satisfies BookingListResponse);
});

bookingRoutes.post('/trips/:tripId/bookings', requireSession, requireTripMember, adminViewer, async (c) => {
  const body = validated(parseInput(createBookingSchema, await readJson(c.req.raw)));
  const booking = await createBooking(c.env.DB, c.get('actor'), body);
  c.executionCtx.waitUntil(notifyBookingAdded(c.env, c.get('actor'), booking.id));
  return c.json(booking, 201);
});

bookingRoutes.patch('/trips/:tripId/bookings/:id', requireSession, requireTripMember, adminViewer, async (c) => {
  const body = validated(parseInput(updateBookingSchema, await readJson(c.req.raw)));
  const booking = await updateBooking(c.env.DB, c.get('actor'), c.req.param('id') ?? '', body);
  return c.json(booking);
});

bookingRoutes.delete('/trips/:tripId/bookings/:id', requireSession, requireTripMember, async (c) => {
  const id = c.req.param('id') ?? '';
  await deleteBooking(c.env.DB, c.env.BOOKING_FILES, c.get('actor'), id);
  return c.json({ id, removed: true });
});

bookingRoutes.post('/trips/:tripId/bookings/:bookingId/attachment', requireSession, requireTripMember, adminViewer, async (c) => {
  const length = Number(c.req.header('Content-Length') ?? 0);
  if (length > BOOKING_ATTACHMENT_MAX_BYTES + MULTIPART_OVERHEAD_BYTES) {
    throw new ApiError(413, 'attachment_too_large', 'Files must be 5 MB or smaller');
  }
  const form = await c.req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) throw new ApiError(400, 'attachment_required', 'Choose a .pdf or .eml file to upload');

  const booking = await uploadBookingAttachment(
    c.env.DB,
    c.env.BOOKING_FILES,
    c.get('actor'),
    c.req.param('bookingId') ?? '',
    file,
  );
  return c.json(booking);
});

/** Served as a download with a sandboxed, non-sniffed type. The web app opens it from a blob URL. */
bookingRoutes.get('/trips/:tripId/bookings/:bookingId/attachment', requireSession, requireTripMember, async (c) => {
  const file = await readBookingAttachment(c.env.DB, c.env.BOOKING_FILES, c.get('actor'), c.req.param('bookingId') ?? '');
  return c.body(file.body as ReadableStream<Uint8Array>, 200, {
    'Content-Type': file.mime,
    'Content-Length': String(file.size),
    'Content-Disposition': attachmentDisposition(file.name),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': 'sandbox',
    'Cache-Control': 'private, no-store',
  });
});

bookingRoutes.delete('/trips/:tripId/bookings/:bookingId/attachment', requireSession, requireTripMember, adminViewer, async (c) => {
  const booking = await removeBookingAttachment(
    c.env.DB,
    c.env.BOOKING_FILES,
    c.get('actor'),
    c.req.param('bookingId') ?? '',
  );
  return c.json(booking);
});
