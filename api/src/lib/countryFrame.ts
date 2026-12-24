import { frameInitialBbox, unionBbox, type Bbox, type GeocodeResult } from '@plan-d/shared';
import type { Env } from '../env';
import { lookupCountry } from './geocode';

/** Frames the destination's country, then extends it to include the chosen place. */
export function frameTripDestination(country: GeocodeResult | null, chosen: Bbox): Bbox {
  if (!country) return chosen;
  return unionBbox([frameInitialBbox(country), chosen]) ?? chosen;
}

/**
 * Resolves the stored initial bbox. Without a country code or a chosen bbox, the input is kept
 * unchanged (null clears the stored bbox).
 */
export async function resolveInitialBbox(
  env: Env,
  countryCode: string | undefined,
  chosen: Bbox | null | undefined,
): Promise<Bbox | null | undefined> {
  if (!countryCode || !chosen) return chosen;
  const country = await lookupCountry(env, countryCode);
  return frameTripDestination(country, chosen);
}
