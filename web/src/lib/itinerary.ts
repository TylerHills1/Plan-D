import type { ItineraryKind } from '@plan-d/shared';

export { BOOKING_TYPE_LABEL } from '@plan-d/shared';

export const ITINERARY_KIND_LABEL: Record<ItineraryKind, string> = {
  activity: 'Activity',
  transport: 'Transport',
  stay: 'Accommodation',
  free_time: 'Free time',
  detour: 'Detour',
  arrival: 'Arrival',
  departure: 'Departure',
};

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatIsoDay(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return dayFormat.format(parsed);
}

export function formatDayHeading(dayDate: string | null): string {
  return dayDate ? formatIsoDay(dayDate) : 'Unscheduled';
}

export function formatTimeRange(startTime: string | null, endTime: string | null): string | null {
  if (startTime && endTime) return `${startTime} – ${endTime}`;
  if (startTime) return `From ${startTime}`;
  if (endTime) return `Until ${endTime}`;
  return null;
}

/** Formats a local `YYYY-MM-DDTHH:MM` booking value without shifting it to another timezone. */
export function formatLocalDateTime(value: string | null): string | null {
  if (!value) return null;
  const [datePart, timePart] = value.split('T');
  if (!datePart) return value;
  const day = formatIsoDay(datePart);
  return timePart ? `${day}, ${timePart.slice(0, 5)}` : day;
}

export function formatBookingTime(booking: {
  startsAt: string | null;
  endsAt: string | null;
  tz: string | null;
}): string | null {
  const start = formatLocalDateTime(booking.startsAt);
  const end = formatLocalDateTime(booking.endsAt);
  const range = start && end ? `${start} – ${end}` : start ?? end;
  if (!range) return null;
  return booking.tz ? `${range} (${booking.tz})` : range;
}
