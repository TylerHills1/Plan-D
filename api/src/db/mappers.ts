import type {
  Bbox,
  InviteView,
  MemberView,
  PlaceView,
  Threshold,
  TripView,
} from '@plan-d/shared';
import type { DestinationView } from '@plan-d/shared';
import type { DestinationRow } from './destinations';
import type { InviteRow } from './invites';
import type { MemberRow } from './members';
import type { PlaceRow } from './places';
import type { TripRow } from './trips';

export function toDestinationView(row: DestinationRow): DestinationView {
  return {
    id: row.id,
    tripId: row.trip_id,
    sortOrder: row.sort_order,
    arriveOn: row.arrive_on,
    departOn: row.depart_on,
    place: {
      id: row.place_id,
      level: row.place_level,
      name: row.place_name,
      localName: row.place_local_name ?? undefined,
      countryCode: row.place_country_code ?? undefined,
      lat: row.place_lat,
      lng: row.place_lng,
      bbox: toBbox(row.place_bbox),
      address: row.place_address,
    },
  };
}

export function toThreshold(row: TripRow): Threshold {
  if (row.approval_threshold_type === 'fixed') {
    return { type: 'fixed', value: row.approval_threshold_value ?? undefined };
  }
  return { type: row.approval_threshold_type };
}

export function toBbox(json: string | null): Bbox | null {
  return json ? (JSON.parse(json) as Bbox) : null;
}

export function toTripView(row: TripRow): TripView {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    initialBbox: toBbox(row.initial_bbox),
    startingPlaceId: row.starting_place_id,
    threshold: toThreshold(row),
  };
}

export function toMemberView(row: MemberRow): MemberView {
  return {
    userId: row.user_id,
    displayName: row.display_name,
    role: row.role,
    joinedAt: row.joined_at,
  };
}

export function toInviteView(row: InviteRow): InviteView {
  return {
    id: row.id,
    role: row.role,
    createdBy: row.created_by,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
  };
}

/** Place columns selected from a LEFT JOIN as pl_*. All null when the row has no place. */
export interface JoinedPlaceColumns {
  pl_id: string | null;
  pl_level: PlaceView['level'] | null;
  pl_name: string | null;
  pl_local_name: string | null;
  pl_country_code: string | null;
  pl_lat: number | null;
  pl_lng: number | null;
  pl_bbox: string | null;
  pl_address: string | null;
}

export function toJoinedPlace(row: JoinedPlaceColumns): PlaceView | null {
  if (!row.pl_id || !row.pl_level || !row.pl_name || row.pl_lat === null || row.pl_lng === null) return null;
  return {
    id: row.pl_id,
    level: row.pl_level,
    name: row.pl_name,
    localName: row.pl_local_name ?? undefined,
    countryCode: row.pl_country_code ?? undefined,
    lat: row.pl_lat,
    lng: row.pl_lng,
    bbox: toBbox(row.pl_bbox),
    address: row.pl_address,
  };
}

export function toPlaceView(row: PlaceRow): PlaceView {
  return {
    id: row.id,
    level: row.level,
    name: row.name,
    localName: row.local_name ?? undefined,
    countryCode: row.country_code ?? undefined,
    lat: row.lat,
    lng: row.lng,
    bbox: toBbox(row.bbox),
    address: row.address,
  };
}
