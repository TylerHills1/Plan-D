import type { Rates } from '@plan-d/shared';
import { ApiError } from './errors';

const RATES_URL = 'https://api.frankfurter.app/latest';
/** Exchange rates move slowly. One day keeps upstream calls near zero. */
export const RATES_CACHE_SECONDS = 60 * 60 * 24;

/** Free, no-key ECB rates via Frankfurter. Throws ApiError when the base is unknown or the upstream fails. */
export async function fetchRates(base: string): Promise<Rates> {
  const url = new URL(RATES_URL);
  url.searchParams.set('from', base);

  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (res.status === 404 || res.status === 400) {
    throw new ApiError(404, 'currency_not_supported', `Exchange rates are not available for ${base}`);
  }
  if (!res.ok) throw new ApiError(502, 'rates_unavailable', 'Exchange rates are unavailable right now');

  const data = (await res.json()) as { base: string; date: string; rates: Record<string, number> };
  return { base: data.base, date: data.date, rates: data.rates };
}
