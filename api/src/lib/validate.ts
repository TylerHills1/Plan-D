import type { ParseResult } from '@plan-d/shared';
import { ApiError } from './errors';

/** A missing or invalid body becomes {}, so the schema decides which fields are required. */
export function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => ({}));
}

export function validated<T>(result: ParseResult<T>): T {
  if (!result.ok) throw new ApiError(400, 'invalid_request', result.message);
  return result.data;
}
