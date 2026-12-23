import type { Bbox, PlaceLevel } from '../types';

export interface PlaceView {
  id: string;
  level: PlaceLevel;
  /** English (or default) name. */
  name: string;
  /** Native-script name, for example 東京都. Omitted when unknown. */
  localName?: string;
  /** ISO 3166-1 alpha-2, for example JP. Omitted when unknown. */
  countryCode?: string;
  lat: number;
  lng: number;
  bbox: Bbox | null;
  address: string | null;
}
