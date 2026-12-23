import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  parentId: z.string().min(1).optional(),
});

export const categoryListQuerySchema = z.object({
  tripId: z.string().min(1).optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
