import type { z, ZodType } from 'zod';

export type ParseResult<T> = { ok: true; data: T } | { ok: false; message: string };

export function parseInput<S extends ZodType>(schema: S, input: unknown): ParseResult<z.output<S>> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const issue = result.error.issues[0];
  if (!issue) return { ok: false, message: 'Invalid request' };
  const path = issue.path.map(String).join('.');
  return { ok: false, message: path ? `${path}: ${issue.message}` : issue.message };
}
