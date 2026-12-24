import { z } from 'zod';
import { bboxSchema, isoDateSchema, thresholdSchema } from './common';

export const createTripSchema = z.object({
  title: z.string().trim().min(1).max(120),
  startDate: isoDateSchema.nullable().optional(),
  endDate: isoDateSchema.nullable().optional(),
  initialBbox: bboxSchema.optional(),
  /** ISO 3166-1 alpha-2 of the destination. The server frames its country around initialBbox. */
  countryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
  startingPlaceId: z.string().min(1).max(64).optional(),
});

/** Without a session, `displayName` is required to create the creator's user. */
export const createTripBodySchema = createTripSchema.extend({
  displayName: z.string().trim().min(1).max(40).optional(),
});

/** Returns a message when the end date is before the start date, or null. Works on merged values for PATCH. */
export function tripDateOrderError(startDate: string | null | undefined, endDate: string | null | undefined): string | null {
  if (startDate && endDate && endDate < startDate) return 'The trip must end on or after its start date';
  return null;
}

export const updateTripSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    startDate: isoDateSchema.nullable().optional(),
    endDate: isoDateSchema.nullable().optional(),
    initialBbox: bboxSchema.nullable().optional(),
    countryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
    startingPlaceId: z.string().min(1).max(64).nullable().optional(),
    threshold: thresholdSchema.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'No fields to update' });

export type UpdateTripBody = z.output<typeof updateTripSchema>;
