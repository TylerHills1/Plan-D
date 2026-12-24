import { env, SELF } from 'cloudflare:test';
import { BOOKING_ATTACHMENT_MAX_BYTES } from '@plan-d/shared';
import { describe, expect, it } from 'vitest';
import { call, setupTrip, type TripFixture } from './helpers';

const PDF = '%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF';
const EML = [
  'From: Qantas <noreply@qantas.example>',
  'To: Tyler <tyler@example.com>',
  'Subject: Your booking QF79 confirmed',
  'Date: Mon, 10 Jan 2027 08:00:00 +0000',
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=utf-8',
  '',
  'Booking reference: ABC123',
  'Flight QF79 departs Sydney 08:30.',
].join('\r\n');

function pdfFile(content = PDF, name = 'ticket.pdf'): File {
  return new File([content], name, { type: 'application/pdf' });
}

function emlFile(content = EML, name = 'confirmation.eml'): File {
  return new File([content], name, { type: 'message/rfc822' });
}

interface BookingJson {
  attachmentName: string | null;
  attachmentMime?: string | null;
  confirmationText: string | null;
  error?: { code: string };
}

async function jsonOf(res: Response): Promise<BookingJson> {
  return (await res.json()) as BookingJson;
}

function attachmentUrl(tripId: string, bookingId: string): string {
  return `http://localhost/api/v1/trips/${tripId}/bookings/${bookingId}/attachment`;
}

function upload(token: string, tripId: string, bookingId: string, file: File): Promise<Response> {
  const body = new FormData();
  body.append('file', file);
  return SELF.fetch(attachmentUrl(tripId, bookingId), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
}

async function createBooking(token: string, tripId: string, body: Record<string, unknown> = {}) {
  const res = await call(`/api/v1/trips/${tripId}/bookings`, {
    method: 'POST',
    token,
    body: { bookingType: 'stay', visibility: 'shared_all', ...body },
  });
  expect(res.status).toBe(201);
  return res.json;
}

async function storedObjects(tripId: string, bookingId?: string): Promise<number> {
  const prefix = bookingId ? `trips/${tripId}/bookings/${bookingId}/` : `trips/${tripId}/`;
  const listed = await env.BOOKING_FILES.list({ prefix });
  return listed.objects.length;
}

describe('booking attachments', () => {
  it('stores a PDF, serves it as a sandboxed download, and removes it', async () => {
    const trip: TripFixture = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId);

    const res = await upload(trip.admin.token, trip.tripId, booking.id, pdfFile());
    expect(res.status).toBe(200);
    const uploaded = await jsonOf(res);
    expect(uploaded).toMatchObject({ attachmentName: 'ticket.pdf', attachmentMime: 'application/pdf' });
    expect(uploaded).not.toHaveProperty('attachmentKey');
    expect(await storedObjects(trip.tripId, booking.id)).toBe(1);

    const download = await SELF.fetch(attachmentUrl(trip.tripId, booking.id), {
      headers: { Authorization: `Bearer ${trip.member.token}` },
    });
    expect(download.status).toBe(200);
    expect(download.headers.get('content-type')).toBe('application/pdf');
    expect(download.headers.get('content-security-policy')).toBe('sandbox');
    expect(download.headers.get('x-content-type-options')).toBe('nosniff');
    expect(download.headers.get('content-disposition')).toContain("filename*=UTF-8''ticket.pdf");
    expect(new TextDecoder().decode(await download.arrayBuffer())).toBe(PDF);

    const removed = await SELF.fetch(attachmentUrl(trip.tripId, booking.id), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${trip.admin.token}` },
    });
    expect(removed.status).toBe(200);
    expect((await jsonOf(removed)).attachmentName).toBeNull();
    expect(await storedObjects(trip.tripId, booking.id)).toBe(0);
  });

  it('fills the confirmation text from an .eml and keeps the original file downloadable', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId);

    const res = await upload(trip.admin.token, trip.tripId, booking.id, emlFile());
    expect(res.status).toBe(200);
    const uploaded = await jsonOf(res);
    expect(uploaded.attachmentMime).toBe('message/rfc822');
    expect(uploaded.confirmationText).toContain('Your booking QF79 confirmed');
    expect(uploaded.confirmationText).toContain('Booking reference: ABC123');

    const download = await SELF.fetch(attachmentUrl(trip.tripId, booking.id), {
      headers: { Authorization: `Bearer ${trip.admin.token}` },
    });
    expect(new TextDecoder().decode(await download.arrayBuffer())).toBe(EML);
  });

  it('keeps pasted confirmation text when an .eml is attached', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId, { confirmationText: 'Pasted by hand' });

    const res = await upload(trip.admin.token, trip.tripId, booking.id, emlFile());
    expect((await jsonOf(res)).confirmationText).toBe('Pasted by hand');
  });

  it('rejects files by name, content, and size', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId);

    const wrongName = await upload(trip.admin.token, trip.tripId, booking.id, pdfFile(PDF, 'ticket.txt'));
    expect(wrongName.status).toBe(400);
    expect((await jsonOf(wrongName)).error?.code).toBe('attachment_type');

    const fakePdf = await upload(trip.admin.token, trip.tripId, booking.id, pdfFile('hello', 'ticket.pdf'));
    expect(fakePdf.status).toBe(400);
    expect((await jsonOf(fakePdf)).error?.code).toBe('attachment_invalid');

    const fakeEml = await upload(trip.admin.token, trip.tripId, booking.id, emlFile('\u0000\u0001binary', 'x.eml'));
    expect(fakeEml.status).toBe(400);

    const empty = await upload(trip.admin.token, trip.tripId, booking.id, pdfFile('', 'empty.pdf'));
    expect(empty.status).toBe(400);
    expect((await jsonOf(empty)).error?.code).toBe('attachment_empty');

    const big = new Uint8Array(BOOKING_ATTACHMENT_MAX_BYTES + 1);
    big.set(new TextEncoder().encode('%PDF-'));
    const tooLarge = await upload(trip.admin.token, trip.tripId, booking.id, new File([big], 'big.pdf'));
    expect(tooLarge.status).toBe(413);
    expect((await jsonOf(tooLarge)).error?.code).toBe('attachment_too_large');

    expect(await storedObjects(trip.tripId, booking.id)).toBe(0);
  });

  it('hides files on private bookings from everyone but the creator', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.member.token, trip.tripId, { visibility: 'private' });

    const uploaded = await upload(trip.member.token, trip.tripId, booking.id, pdfFile());
    expect(uploaded.status).toBe(200);

    for (const session of [trip.owner, trip.admin]) {
      const read = await SELF.fetch(attachmentUrl(trip.tripId, booking.id), {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      expect(read.status).toBe(404);

      const write = await upload(session.token, trip.tripId, booking.id, pdfFile());
      expect(write.status).toBe(404);
    }
  });

  it('blocks members from changing files on bookings they did not create', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId);

    const res = await upload(trip.member.token, trip.tripId, booking.id, pdfFile());
    expect(res.status).toBe(403);
  });

  it('deletes stored files when the booking is deleted', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId);
    await upload(trip.admin.token, trip.tripId, booking.id, pdfFile());
    expect(await storedObjects(trip.tripId, booking.id)).toBe(1);

    const res = await call(`/api/v1/trips/${trip.tripId}/bookings/${booking.id}`, {
      method: 'DELETE',
      token: trip.admin.token,
    });
    expect(res.status).toBe(200);
    expect(await storedObjects(trip.tripId, booking.id)).toBe(0);
  });

  it('deletes stored files when the trip is deleted', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId);
    await upload(trip.admin.token, trip.tripId, booking.id, pdfFile());

    const res = await call(`/api/v1/trips/${trip.tripId}`, { method: 'DELETE', token: trip.owner.token });
    expect(res.status).toBe(200);
    expect(await storedObjects(trip.tripId)).toBe(0);
  });

  it('lets PATCH set and clear confirmation text without touching the file', async () => {
    const trip = await setupTrip();
    const booking = await createBooking(trip.admin.token, trip.tripId, { confirmationText: 'abc' });
    expect(booking.confirmationText).toBe('abc');

    const cleared = await call(`/api/v1/trips/${trip.tripId}/bookings/${booking.id}`, {
      method: 'PATCH',
      token: trip.admin.token,
      body: { confirmationText: null },
    });
    expect(cleared.json.confirmationText).toBeNull();
  });

  it('returns 404 for an unknown booking', async () => {
    const trip = await setupTrip();
    const res = await upload(trip.admin.token, trip.tripId, 'missing', pdfFile());
    expect(res.status).toBe(404);
  });
});
