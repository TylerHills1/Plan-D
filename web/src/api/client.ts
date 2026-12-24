import type { ApiErrorBody } from '@plan-d/shared';
import { getSession, setSession } from '../lib/session';

const GENERIC_ERROR = 'Something went wrong. Try again.';
const UNREACHABLE_ERROR = "Can't reach PLAN-D right now. Check your connection and try again.";
const UNEXPECTED_RESPONSE_ERROR = 'Unexpected response from API server — check VITE_API_BASE configuration';
const BASE_URL = import.meta.env.VITE_API_BASE || import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const session = getSession();
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (session) headers.Authorization = `Bearer ${session.token}`;

  const method = options.method ?? 'GET';
  const url = `${BASE_URL}/api/v1${path}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (cause) {
    console.error(`[api] ${method} ${url} network/CORS failure`, cause);
    throw new ApiError(0, 'network', UNREACHABLE_ERROR);
  }
  const isEmpty = res.status === 204;
  const data: unknown = isEmpty ? null : await res.json().catch(() => undefined);

  if (!res.ok) {
    console.error(`[api] ${method} ${url} failed with status ${res.status}`);
    if (res.status === 401 && session) setSession(null);
    const error = (data as ApiErrorBody | null | undefined)?.error;
    throw new ApiError(res.status, error?.code ?? 'error', error?.message ?? GENERIC_ERROR);
  }
  if (data === undefined) throw new Error(UNEXPECTED_RESPONSE_ERROR);
  return data as T;
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : GENERIC_ERROR;
}
