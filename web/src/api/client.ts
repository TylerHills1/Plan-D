import type { ApiErrorBody } from '@plan-d/shared';
import { getSession, setSession } from '../lib/session';
import { getDevSecret } from '../lib/devSecret';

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
  /** Extra headers, applied after the defaults. Used to verify a candidate admin secret. */
  headers?: Record<string, string>;
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  const adminSecret = getDevSecret();
  return {
    ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
    ...(adminSecret ? { 'X-Admin-Secret': adminSecret } : {}),
  };
}

async function send(url: string, method: string, headers: Record<string, string>, body: BodyInit | undefined): Promise<Response> {
  try {
    return await fetch(url, { method, headers, body });
  } catch (cause) {
    console.error(`[api] ${method} ${url} network/CORS failure`, cause);
    throw new ApiError(0, 'network', UNREACHABLE_ERROR);
  }
}

async function failure(res: Response, method: string, url: string): Promise<never> {
  console.error(`[api] ${method} ${url} failed with status ${res.status}`);
  if (res.status === 401 && getSession()) setSession(null);
  const data = (await res.json().catch(() => null)) as ApiErrorBody | null;
  throw new ApiError(res.status, data?.error?.code ?? 'error', data?.error?.message ?? GENERIC_ERROR);
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { ...authHeaders(), ...options.headers };
  const isForm = options.body instanceof FormData;
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  const method = options.method ?? 'GET';
  const url = `${BASE_URL}/api/v1${path}`;
  const body = options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body);

  const res = await send(url, method, headers, body);
  if (!res.ok) await failure(res, method, url);
  const data: unknown = res.status === 204 ? null : await res.json().catch(() => undefined);
  if (data === undefined) throw new Error(UNEXPECTED_RESPONSE_ERROR);
  return data as T;
}

/** For binary responses such as booking files. Sends the same auth header and error shape as request(). */
export async function requestBlob(path: string): Promise<Blob> {
  const url = `${BASE_URL}/api/v1${path}`;
  const res = await send(url, 'GET', authHeaders(), undefined);
  if (!res.ok) await failure(res, 'GET', url);
  return res.blob();
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : GENERIC_ERROR;
}
