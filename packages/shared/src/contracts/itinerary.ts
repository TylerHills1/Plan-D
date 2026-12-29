import type { ItineraryKind, Visibility } from '../types';
import type { PlaceView } from './places';

export interface ItineraryItemView {
  id: string;
  tripId: string;
  visibility: Visibility;
  /** Set only on private items. */
  ownerId: string | null;
  kind: ItineraryKind;
  title: string;
  destinationId: string | null;
  placeId: string | null;
  place: PlaceView | null;
  /** Set when the item was created from an approved or pre_agreed idea. */
  suggestionId: string | null;
  dayDate: string | null;
  startTime: string | null;
  endTime: string | null;
  tz: string | null;
  notes: string | null;
  sourceUrl: string | null;
  /** Creator's display name. Null for legacy shared items with no recorded creator. "Former Member" when they left the trip. */
  addedByName: string | null;
  /** Computed on the server with the same rules as the write path. */
  canEdit: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ItineraryListResponse {
  items: ItineraryItemView[];
}
