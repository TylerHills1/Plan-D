import { z } from 'zod';
import { isoDateSchema } from './common';

export const createDestinationSchema = z.object({
  placeId: z.string().min(1),
  arriveOn: isoDateSchema.nullable().optional(),
  departOn: isoDateSchema.nullable().optional(),
});

export const updateDestinationSchema = z
  .object({
    arriveOn: isoDateSchema.nullable().optional(),
    departOn: isoDateSchema.nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'No fields to update' });

export const reorderDestinationsSchema = z.object({
  order: z.array(z.string().min(1)).min(1).max(100),
});

export const geocodeQuerySchema = z.object({
  q: z.string().trim().min(2, 'Enter at least 2 characters').max(120),
});
