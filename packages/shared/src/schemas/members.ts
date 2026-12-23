import { z } from 'zod';

export const changeRoleSchema = z.object({
  role: z.enum(['admin', 'member']),
});

export const updateTravelSchema = z
  .object({
    departurePlaceId: z.string().min(1).nullable().optional(),
    arrivalPlaceId: z.string().min(1).nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'No fields to update' });
