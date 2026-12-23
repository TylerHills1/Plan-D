import type { Role, ThresholdType, TripListItem, TripStatus } from '@plan-d/shared';

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
};

export const STATUS_LABEL: Record<TripStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  completed: 'Completed',
};

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

const datePartsFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

interface DateParts {
  day: string;
  month: string;
  year: string;
}

function dateParts(isoDate: string): DateParts {
  const parts = datePartsFormat.formatToParts(new Date(`${isoDate}T00:00:00Z`));
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  return { day: value('day'), month: value('month'), year: value('year') };
}

function shortDate(isoDate: string): string {
  const { day, month } = dateParts(isoDate);
  return `${day} ${month}`;
}

export function formatDates(startDate: string | null, endDate: string | null): string {
  if (startDate && endDate) return `${formatDate(startDate)} – ${formatDate(endDate)}`;
  if (startDate) return `From ${formatDate(startDate)}`;
  return 'Dates not set';
}

/** Compact trip date range for the shell header, e.g. `12–20 Apr 2026`. */
export function formatDatePill(startDate: string | null, endDate: string | null): string {
  if (!startDate && !endDate) return 'Dates TBD';
  if (startDate && !endDate) return `From ${shortDate(startDate)}`;
  if (!startDate && endDate) return `Until ${shortDate(endDate)}`;

  const start = dateParts(startDate as string);
  const end = dateParts(endDate as string);
  if (start.year === end.year && start.month === end.month) {
    return `${start.day}–${end.day} ${start.month} ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${start.month} – ${end.day} ${end.month} ${start.year}`;
  }
  return `${start.day} ${start.month} ${start.year} – ${end.day} ${end.month} ${end.year}`;
}

/** Compact stay range for a destination card, e.g. `12–15 Apr`. */
export function formatStayPill(arriveOn: string | null, departOn: string | null): string {
  if (!arriveOn && !departOn) return 'Dates open';
  if (arriveOn && !departOn) return `From ${shortDate(arriveOn)}`;
  if (!arriveOn && departOn) return `Until ${shortDate(departOn)}`;

  const start = dateParts(arriveOn as string);
  const end = dateParts(departOn as string);
  if (start.year === end.year && start.month === end.month) {
    return `${start.day}–${end.day} ${start.month}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${start.month} – ${end.day} ${end.month}`;
  }
  return `${start.day} ${start.month} ${start.year} – ${end.day} ${end.month} ${end.year}`;
}

export function thresholdText(type: ThresholdType, value?: number): string {
  if (type === 'unanimous') return 'Everyone must agree';
  if (type === 'majority') return 'More than half of members must agree';
  return `${value ?? 0} approvals needed`;
}

export function groupTrips(trips: TripListItem[]) {
  return {
    upcoming: trips.filter((trip) => trip.status === 'planning'),
    active: trips.filter((trip) => trip.status === 'active'),
    completed: trips.filter((trip) => trip.status === 'completed'),
  };
}
