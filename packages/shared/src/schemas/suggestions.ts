import { z } from 'zod';

export const createSuggestionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(4000).optional(),
  categoryId: z.string().min(1),
  destinationId: z.string().min(1).optional(),
  placeId: z.string().min(1).optional(),
  sourceUrl: z.url().optional(),
  price: z
    .object({
      minor: z.number().int().nonnegative(),
      currency: z.string().regex(/^[A-Z]{3}$/, 'Expected ISO 4217 code'),
    })
    .optional(),
  imageUrls: z.array(z.url()).max(10).default([]),
});

export const updateSuggestionSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(4000).nullable().optional(),
    categoryId: z.string().min(1).optional(),
    destinationId: z.string().min(1).nullable().optional(),
    sourceUrl: z.url().nullable().optional(),
    price: z
      .object({
        minor: z.number().int().nonnegative(),
        currency: z.string().regex(/^[A-Z]{3}$/, 'Expected ISO 4217 code'),
      })
      .nullable()
      .optional(),
    imageUrls: z.array(z.url()).max(10).optional(),
    status: z.literal('discussing').optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });

export const suggestionListQuerySchema = z.object({
  status: z.enum(['proposed', 'discussing', 'approved', 'rejected', 'pre_agreed']).optional(),
  destinationId: z.string().min(1).optional(),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export const voteSchema = z.object({
  vote: z.enum(['approve', 'reject']),
});

export const preAgreeSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

export type CreateSuggestionInput = z.infer<typeof createSuggestionSchema>;
export type UpdateSuggestionInput = z.infer<typeof updateSuggestionSchema>;
export type SuggestionListQuery = z.infer<typeof suggestionListQuerySchema>;
export type CommentInput = z.infer<typeof commentSchema>;
export type VoteInput = z.infer<typeof voteSchema>;
export type PreAgreeInput = z.infer<typeof preAgreeSchema>;
