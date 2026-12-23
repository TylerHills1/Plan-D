import { z } from 'zod';

export const createInviteSchema = z.object({
  role: z.enum(['member', 'admin']),
});

/** `displayName` is required only when the caller has no session. */
export const joinInviteSchema = z.object({
  displayName: z.string().trim().min(1).max(40).optional(),
});
