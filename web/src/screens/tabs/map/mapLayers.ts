import type { BookingType, BookingVisibility, ItineraryKind, Visibility } from '@plan-d/shared';

export type CategoryLayer = 'travel' | 'stays' | 'activities' | 'food' | 'ideas';
export type SharingLayer = 'shared' | 'private';

export const CATEGORY_LAYERS: { id: CategoryLayer; label: string }[] = [
  { id: 'travel', label: 'Travel' },
  { id: 'stays', label: 'Accommodation' },
  { id: 'activities', label: 'Activities' },
  { id: 'food', label: 'Food & Drink' },
  { id: 'ideas', label: 'Ideas' },
];

export const SHARING_LAYERS: { id: SharingLayer; label: string }[] = [
  { id: 'shared', label: 'Shared' },
  { id: 'private', label: 'Private' },
];

const CATEGORY_BY_BOOKING: Record<BookingType, CategoryLayer> = {
  flight: 'travel',
  train: 'travel',
  bus: 'travel',
  transfer: 'travel',
  stay: 'stays',
  activity: 'activities',
  restaurant: 'food',
  other: 'activities',
};

const CATEGORY_BY_ITINERARY: Record<ItineraryKind, CategoryLayer> = {
  transport: 'travel',
  arrival: 'travel',
  departure: 'travel',
  stay: 'stays',
  activity: 'activities',
  free_time: 'activities',
  detour: 'activities',
};

export function bookingCategory(type: BookingType): CategoryLayer {
  return CATEGORY_BY_BOOKING[type];
}

export function itineraryCategory(kind: ItineraryKind): CategoryLayer {
  return CATEGORY_BY_ITINERARY[kind];
}

export function sharingOf(visibility: BookingVisibility | Visibility): SharingLayer {
  return visibility === 'private' ? 'private' : 'shared';
}

/**
 * Chip rules for one group. From "everything on", tapping a chip isolates it. Otherwise taps
 * toggle that chip. Turning off the last active chip restores everything.
 */
export function toggleLayer<T extends string>(active: Set<T>, all: readonly T[], id: T): Set<T> {
  if (all.every((item) => active.has(item))) return new Set([id]);
  const next = new Set(active);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next.size === 0 ? new Set(all) : next;
}
