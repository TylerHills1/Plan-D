import { Hono } from 'hono';
import {
  createBookingSchema,
  parseInput,
  updateBookingSchema,
  type BookingListResponse,
} from '@plan-d/shared';
import type { AppEnv } from '../env';
import { requireSession, requireTripMember } from '../auth/middleware';
import { readJson, validated } from '../lib/validate';
import { createBooking, deleteBooking, listBookings, updateBooking } from '../services/bookings';

export const bookingRoutes = new Hono<AppEnv>();

/** Shared bookings plus the actor's own private bookings. The filter is applied in SQL. */
bookingRoutes.get('/trips/:tripId/bookings', requireSession, requireTripMember, async (c) => {
  const bookings = await listBookings(c.env.DB, c.get('actor'));
  return c.json({ bookings } satisfies BookingListResponse);
});

bookingRoutes.post('/trips/:tripId/bookings', requireSession, requireTripMember, async (c) => {
  const body = validated(parseInput(createBookingSchema, await readJson(c.req.raw)));
  const booking = await createBooking(c.env.DB, c.get('actor'), body);
  return c.json(booking, 201);
});

bookingRoutes.patch('/trips/:tripId/bookings/:id', requireSession, requireTripMember, async (c) => {
  const body = validated(parseInput(updateBookingSchema, await readJson(c.req.raw)));
  const booking = await updateBooking(c.env.DB, c.get('actor'), c.req.param('id') ?? '', body);
  return c.json(booking);
});

bookingRoutes.delete('/trips/:tripId/bookings/:id', requireSession, requireTripMember, async (c) => {
  const id = c.req.param('id') ?? '';
  await deleteBooking(c.env.DB, c.get('actor'), id);
  return c.json({ id, removed: true });
});
