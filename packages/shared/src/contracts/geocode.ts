import type { Bbox, PlaceLevel } from '../types';

export interface GeocodeResult {
  /** English (or default) name. */
  name: string;
  /** Native-script name, when Nominatim provides one. */
  localName?: string;
  /** ISO 3166-1 alpha-2, for example JP. Omitted when Nominatim does not provide one. */
  countryCode?: string;
  displayName: string;
  level: PlaceLevel;
  lat: number;
  lng: number;
  bbox: Bbox | null;
  providerRef: string;
}
