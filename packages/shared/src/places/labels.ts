export interface PlaceNames {
  name: string;
  localName?: string | null;
}

export interface PlaceLabel {
  /** Shown prominently: the native name when it differs, otherwise the name. */
  primary: string;
  /** Shown subtly beneath the primary line. Null when there is nothing new to show. */
  secondary: string | null;
}

export function placeLabel(place: PlaceNames): PlaceLabel {
  const local = place.localName?.trim();
  if (!local || local === place.name) return { primary: place.name, secondary: null };
  return { primary: local, secondary: place.name };
}

/** Dropdown text: `東京都 — Tokyo`, or just the name when there is no separate native name. */
export function placeOptionLabel(place: PlaceNames): string {
  const local = place.localName?.trim();
  if (!local || local === place.name) return place.name;
  return `${local} — ${place.name}`;
}
