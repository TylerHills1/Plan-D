import {
  placeLabel,
  type BookingType,
  type BookingView,
  type ItineraryItemView,
  type ItineraryKind,
} from '@plan-d/shared';

export type CalendarCategory = 'flight' | 'stay' | 'transport' | 'activity';

export const CALENDAR_CATEGORIES: CalendarCategory[] = ['flight', 'stay', 'transport', 'activity'];

export const CATEGORY_LABEL: Record<CalendarCategory, string> = {
  flight: 'Flights',
  stay: 'Accommodation',
  transport: 'Transport',
  activity: 'Activities',
};

export const CATEGORY_DOT: Record<CalendarCategory, string> = {
  flight: 'bg-sky-500',
  stay: 'bg-violet-500',
  transport: 'bg-amber-500',
  activity: 'bg-primary',
};

const BOOKING_CATEGORY: Record<BookingType, CalendarCategory> = {
  flight: 'flight',
  train: 'transport',
  bus: 'transport',
  transfer: 'transport',
  stay: 'stay',
  activity: 'activity',
  restaurant: 'activity',
  other: 'activity',
};

const ITINERARY_CATEGORY: Record<ItineraryKind, CalendarCategory> = {
  stay: 'stay',
  transport: 'transport',
  arrival: 'transport',
  departure: 'transport',
  activity: 'activity',
  free_time: 'activity',
  detour: 'activity',
};

export interface CalendarEvent {
  id: string;
  category: CalendarCategory;
  title: string;
  /** First day, `YYYY-MM-DD`. */
  from: string;
  /** Last day, inclusive. Equals `from` for single-day events. */
  to: string;
  startTime: string | null;
  endTime: string | null;
  place: string | null;
  addedByName: string | null;
}

export interface CalendarRange {
  start: string;
  end: string;
}

export interface DayInfo {
  categories: CalendarCategory[];
  agendaCount: number;
  flight: boolean;
}

export interface AgendaEntry {
  id: string;
  time: string | null;
  title: string;
  category: CalendarCategory;
  place: string | null;
  addedByName: string | null;
  arrival: boolean;
}

export interface DayAgenda {
  stays: CalendarEvent[];
  entries: AgendaEntry[];
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

function dayOf(value: string | null): string | null {
  return value && ISO_DAY.test(value) ? value.slice(0, 10) : null;
}

function timeOf(value: string | null): string | null {
  return value && value.length >= 16 && value[10] === 'T' ? value.slice(11, 16) : null;
}

function isDay(value: string | null): value is string {
  return value !== null;
}

export function todayIso(): string {
  return new Date().toLocaleDateString('en-CA');
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

export function monthOf(day: string): string {
  return day.slice(0, 7);
}

export function shiftMonth(month: string, amount: number): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 7);
}

export function buildCalendarEvents(bookings: BookingView[], items: ItineraryItemView[]): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  for (const booking of bookings) {
    const from = dayOf(booking.startsAt);
    if (!from) continue;
    const end = dayOf(booking.endsAt);
    events.push({
      id: `booking:${booking.id}`,
      category: BOOKING_CATEGORY[booking.bookingType],
      title: booking.displayTitle,
      from,
      to: end && end > from ? end : from,
      startTime: timeOf(booking.startsAt),
      endTime: timeOf(booking.endsAt),
      place: booking.place ? placeLabel(booking.place).primary : null,
      addedByName: booking.addedByName,
    });
  }

  for (const item of items) {
    const day = dayOf(item.dayDate);
    if (!day) continue;
    events.push({
      id: `itinerary:${item.id}`,
      category: ITINERARY_CATEGORY[item.kind],
      title: item.title,
      from: day,
      to: day,
      startTime: item.startTime,
      endTime: item.endTime,
      place: item.place ? placeLabel(item.place).primary : null,
      addedByName: item.addedByName,
    });
  }

  return events;
}

/** Trip dates win. Dated bookings and plan items widen the window so nothing falls outside it. */
export function resolveRange(
  trip: { startDate: string | null; endDate: string | null },
  events: CalendarEvent[],
): CalendarRange | null {
  const starts = [trip.startDate, ...events.map((event) => event.from)].filter(isDay).sort();
  const ends = [trip.startDate, trip.endDate, ...events.map((event) => event.to)].filter(isDay).sort();
  if (starts.length === 0 || ends.length === 0) return null;
  return { start: starts[0] ?? '', end: ends[ends.length - 1] ?? '' };
}

export function buildDayIndex(events: CalendarEvent[]): Map<string, DayInfo> {
  const index = new Map<string, DayInfo>();
  const infoFor = (day: string): DayInfo => {
    let entry = index.get(day);
    if (!entry) {
      entry = { categories: [], agendaCount: 0, flight: false };
      index.set(day, entry);
    }
    return entry;
  };

  for (const event of events) {
    const span = event.category === 'stay' ? daysBetween(event.from, event.to) : [event.from, event.to];
    for (const day of new Set(span)) {
      const entry = infoFor(day);
      if (!entry.categories.includes(event.category)) entry.categories.push(event.category);
    }
    if (event.category === 'stay') continue;
    infoFor(event.from).agendaCount += 1;
    if (event.to !== event.from) infoFor(event.to).agendaCount += 1;
    if (event.category === 'flight') {
      infoFor(event.from).flight = true;
      infoFor(event.to).flight = true;
    }
  }

  for (const entry of index.values()) {
    entry.categories.sort((a, b) => CALENDAR_CATEGORIES.indexOf(a) - CALENDAR_CATEGORIES.indexOf(b));
  }
  return index;
}

export function agendaFor(day: string, events: CalendarEvent[]): DayAgenda {
  const stays = events.filter((event) => event.category === 'stay' && event.from <= day && day <= event.to);
  const entries: AgendaEntry[] = [];

  for (const event of events) {
    if (event.category === 'stay') continue;
    const base = {
      category: event.category,
      title: event.title,
      place: event.place,
      addedByName: event.addedByName,
    };
    if (event.from === day) {
      entries.push({ ...base, id: `${event.id}:from`, time: event.startTime, arrival: false });
    }
    if (event.to !== event.from && event.to === day) {
      entries.push({ ...base, id: `${event.id}:to`, time: event.endTime, arrival: true });
    }
  }

  entries.sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
  return { stays, entries };
}

/** Monday-first grid. `null` marks padding cells outside the month. */
export function monthCells(month: string): (string | null)[] {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const leading = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7;

  const cells: (string | null)[] = Array.from({ length: leading }, () => null);
  for (let date = 1; date <= daysInMonth; date += 1) {
    cells.push(`${month}-${String(date).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });

export function formatMonth(month: string): string {
  return monthFormat.format(new Date(`${month}-01T00:00:00Z`));
}

export function formatWeekday(day: string): string {
  return weekdayFormat.format(new Date(`${day}T00:00:00Z`));
}
