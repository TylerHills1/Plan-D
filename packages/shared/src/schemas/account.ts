import { z } from 'zod';

export const updateAccountSchema = z
  .object({
    /** ISO 4217. Null clears the setting so the app falls back to the browser locale. */
    homeCurrency: z.string().regex(/^[A-Z]{3}$/, 'Expected ISO 4217 code').nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'No fields to update' });

export const ratesQuerySchema = z.object({
  base: z.string().regex(/^[A-Z]{3}$/, 'Expected a 3-letter ISO 4217 code'),
});

export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
export type RatesQuery = z.infer<typeof ratesQuerySchema>;
