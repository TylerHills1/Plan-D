import type { Bbox, Role, Threshold, TripStatus } from '../types';
import type { SessionGrant } from './session';

export interface TripView {
  id: string;
  ownerId: string;
  title: string;
  status: TripStatus;
  startDate: string | null;
  endDate: string | null;
  initialBbox: Bbox | null;
  startingPlaceId: string | null;
  threshold: Threshold;
}

export interface TripListItem extends TripView {
  role: Role;
}

export interface TripDetail {
  trip: TripView;
  me: { userId: string; role: Role; homeCurrency: string | null };
}

export interface CreateTripResponse {
  trip: TripListItem;
  /** Present only when the request had no session (first-time creator bootstrap). */
  session?: SessionGrant;
}

export interface JoinTripResponse {
  trip: TripListItem;
  /** Present only when the join created a new user. Existing sessions keep their token. */
  session?: SessionGrant;
}
