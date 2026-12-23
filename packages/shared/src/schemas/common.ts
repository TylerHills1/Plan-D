import { z } from 'zod';

export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const bboxSchema = z
  .tuple([
    z.number().min(-180).max(180),
    z.number().min(-90).max(90),
    z.number().min(-180).max(180),
    z.number().min(-90).max(90),
  ])
  .refine(([w, s, e, n]) => w < e && s < n, {
    message: 'Expected [west, south, east, north] with west < east and south < north',
  });

export const thresholdSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('unanimous') }),
  z.object({ type: z.literal('majority') }),
  z.object({ type: z.literal('fixed'), value: z.number().int().min(1) }),
]);
