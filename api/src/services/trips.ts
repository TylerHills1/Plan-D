import type { UpdateTripBody } from '@plan-d/shared';
import type { TripRow } from '../db/trips';
import { findTrip } from '../db/trips';
import { ApiError } from '../lib/errors';

export async function loadTrip(db: D1Database, tripId: string): Promise<TripRow> {
  const trip = await findTrip(db, tripId);
  if (!trip) throw new ApiError(404, 'not_found', 'Trip not found');
  return trip;
}

export function applyTripUpdate(row: TripRow, body: UpdateTripBody, updatedAt: string): TripRow {
  const threshold = body.threshold;
  return {
    ...row,
    title: body.title ?? row.title,
    start_date: body.startDate === undefined ? row.start_date : body.startDate,
    end_date: body.endDate === undefined ? row.end_date : body.endDate,
    initial_bbox:
      body.initialBbox === undefined
        ? row.initial_bbox
        : body.initialBbox === null
          ? null
          : JSON.stringify(body.initialBbox),
    starting_place_id:
      body.startingPlaceId === undefined ? row.starting_place_id : body.startingPlaceId,
    approval_threshold_type: threshold ? threshold.type : row.approval_threshold_type,
    approval_threshold_value: threshold
      ? threshold.type === 'fixed'
        ? threshold.value
        : null
      : row.approval_threshold_value,
    updated_at: updatedAt,
  };
}
