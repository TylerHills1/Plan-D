export type Role = 'owner' | 'admin' | 'member';
export type Visibility = 'shared' | 'private';
/** Bookings: private, or shared with everyone, the members present at save time, or a chosen list. */
export type BookingVisibility = 'private' | 'shared_all' | 'shared_current' | 'shared_selected';
export type TripStatus = 'planning' | 'active' | 'completed';
export type SuggestionStatus = 'proposed' | 'discussing' | 'approved' | 'rejected' | 'pre_agreed';
export type ThresholdType = 'unanimous' | 'majority' | 'fixed';
export type VoteValue = 'approve' | 'reject';
export type PlaceLevel = 'country' | 'region' | 'city' | 'venue';
export type ItineraryKind = 'activity' | 'transport' | 'stay' | 'free_time' | 'detour' | 'arrival' | 'departure';
export type BookingType = 'flight' | 'train' | 'bus' | 'stay' | 'activity' | 'restaurant' | 'transfer' | 'other';

/** [west, south, east, north] in degrees. */
export type Bbox = [west: number, south: number, east: number, north: number];

export interface Threshold {
  type: ThresholdType;
  /** Approvals needed when type is 'fixed'. */
  value?: number;
}

export interface Actor {
  userId: string;
  tripId: string;
  role: Role;
}

export interface Trip {
  id: string;
  ownerId: string;
  title: string;
  status: TripStatus;
  startDate?: string;
  endDate?: string;
  initialBbox?: Bbox;
  threshold: Threshold;
}

export interface Suggestion {
  id: string;
  tripId: string;
  contributorId: string;
  destinationId?: string;
  placeId?: string;
  categoryId: string;
  title: string;
  description?: string;
  sourceUrl?: string;
  price?: { minor: number; currency: string };
  imageUrls: string[];
  status: SuggestionStatus;
  decisionNote?: string;
}
