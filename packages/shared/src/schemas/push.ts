import { z } from 'zod';

const endpointSchema = z
  .string()
  .max(2048)
  .refine((value) => value.startsWith('https://'), 'Expected an https push endpoint');

const base64urlSchema = z.string().min(1).max(256).regex(/^[A-Za-z0-9_-]+$/, 'Expected base64url');

export const pushSubscribeSchema = z.object({
  endpoint: endpointSchema,
  keys: z.object({
    p256dh: base64urlSchema,
    auth: base64urlSchema,
  }),
});

export const pushEndpointQuerySchema = z.object({
  endpoint: endpointSchema,
});

export const pushUnsubscribeSchema = z.object({
  endpoint: endpointSchema,
});
