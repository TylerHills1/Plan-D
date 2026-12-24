import { z } from 'zod';
import { parseFlightNumber } from '../flights/number';

export const bookingTypeSchema = z.enum([
  'flight',
  'train',
  'bus',
  'stay',
  'activity',
  'restaurant',
  'transfer',
  'other',
]);

/** Local date-time without offset, for example 2027-01-10T08:30. The booking's tz gives the zone. */
const localDateTimeSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, 'Expected YYYY-MM-DDTHH:MM');
const priceSchema = z.object({
  minor: z.number().int().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Expected ISO 4217 code'),
});

const bookingBase = z.object({
  bookingType: bookingTypeSchema,
  title: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .transform((value) => value.replace(/\s+/g, ' '))
    .nullable()
    .optional(),
  provider: z.string().trim().min(1).max(120).nullable().optional(),
  reference: z.string().trim().min(1).max(120).nullable().optional(),
  flightNumber: z
    .string()
    .trim()
    .refine((value) => parseFlightNumber(value) !== null, 'Expected a flight number such as QF79')
    .transform((value) => parseFlightNumber(value)?.code ?? value)
    .nullable()
    .optional(),
  itineraryItemId: z.string().min(1).nullable().optional(),
  suggestionId: z.string().min(1).nullable().optional(),
  destinationId: z.string().min(1).nullable().optional(),
  placeId: z.string().min(1).nullable().optional(),
  /** Arrival airport for flight bookings. Departure uses placeId. */
  arrivalPlaceId: z.string().min(1).nullable().optional(),
  startsAt: localDateTimeSchema.nullable().optional(),
  endsAt: localDateTimeSchema.nullable().optional(),
  tz: z.string().trim().min(1).max(64).nullable().optional(),
  price: priceSchema.nullable().optional(),
  confirmationUrl: z.url().nullable().optional(),
  documentUrl: z.url().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  confirmationText: z.string().max(20000).nullable().optional(),
});

export const BOOKING_ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;

export const bookingVisibilitySchema = z.enum(['private', 'shared_all', 'shared_current', 'shared_selected']);

/** Member IDs for a 'shared_selected' booking. Ignored for other visibilities. */
const sharedMemberIdsSchema = z.array(z.string().min(1)).min(1).max(100).nullable().optional();

export const createBookingSchema = bookingBase.extend({
  visibility: bookingVisibilitySchema.default('private'),
  sharedMemberIds: sharedMemberIdsSchema,
});

/** Visibility changes are checked in the service, because only the creator may make them. */
export const updateBookingSchema = bookingBase
  .extend({
    visibility: bookingVisibilitySchema.optional(),
    sharedMemberIds: sharedMemberIdsSchema,
  })
  .partial()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
