import { z } from 'zod';
import { bboxSchema } from './common';

export const placeLevelSchema = z.enum(['country', 'region', 'city', 'venue']);

export const createPlaceSchema = z.object({
  level: placeLevelSchema,
  name: z.string().trim().min(1).max(120),
  localName: z.string().trim().min(1).max(120).optional(),
  countryCode: z.string().regex(/^[A-Z]{2}$/, 'Expected ISO 3166 alpha-2 code').optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  bbox: bboxSchema.optional(),
  address: z.string().trim().max(240).optional(),
  /** External ID (for example, `relation:1543125`). Reuses an existing place with the same ID. */
  providerRef: z.string().trim().min(1).max(200).optional(),
});

export const placeSearchSchema = z.object({
  q: z.string().trim().max(120).optional(),
});
