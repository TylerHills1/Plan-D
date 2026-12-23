import { z } from 'zod';
import { isoDateSchema } from './common';
import { scheduleError } from '../itinerary/schedule';

export const itineraryKindSchema = z.enum([
  'activity',
  'transport',
  'stay',
  'free_time',
  'detour',
  'arrival',
  'departure',
]);

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected HH:MM');
const tzSchema = z.string().trim().min(1).max(64);

const itineraryBase = z.object({
  kind: itineraryKindSchema,
  title: z.string().trim().min(1).max(200),
  destinationId: z.string().min(1).nullable().optional(),
  placeId: z.string().min(1).nullable().optional(),
  dayDate: isoDateSchema.nullable().optional(),
  startTime: timeSchema.nullable().optional(),
  endTime: timeSchema.nullable().optional(),
  tz: tzSchema.nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  sourceUrl: z.url().nullable().optional(),
});

export const createItinerarySchema = itineraryBase
  .extend({
    visibility: z.enum(['shared', 'private']).default('private'),
    /** Copies the suggestion's title, destination and place. Only approved or pre_agreed ideas qualify. */
    suggestionId: z.string().min(1).optional(),
  })
  .refine((value) => scheduleError(value) === null, { message: 'Check the day and times' });

/** Visibility and suggestion links cannot change after creation. */
export const updateItinerarySchema = itineraryBase
  .partial()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });

export const itineraryListQuerySchema = z.object({
  destinationId: z.string().min(1).optional(),
});

export type CreateItineraryInput = z.infer<typeof createItinerarySchema>;
export type UpdateItineraryInput = z.infer<typeof updateItinerarySchema>;
export type ItineraryListQuery = z.infer<typeof itineraryListQuerySchema>;
