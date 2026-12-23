import { flightInfo } from './flights';

export interface ConfirmationDetails {
  reference?: string;
  flightNumber?: string;
  airlineName?: string;
  /** Local wall-clock time in datetime-local format, for example 2026-12-24T08:30. */
  departsAt?: string;
  arrivesAt?: string;
}

const MONTH_NAMES = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

const DAY_FIRST = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?(?:,?\s+(\d{4}))?\b/gi;
const MONTH_FIRST = /\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/gi;
const TIME = /\b(\d{1,2}):(\d{2})(?:\s*([ap])\.?m\.?)?\b/gi;
const REFERENCE_LABEL =
  /\b(?:booking\s+ref(?:erence)?(?:\s+(?:number|code))?|confirmation\s+(?:code|number)|record\s+locator|reservation\s+(?:code|number)|pnr)\b\s*(?:is|:|#|-)?\s*([A-Za-z0-9]{6})\b/gi;
const FLIGHT_CANDIDATE = /\b([A-Z][A-Z0-9]|[A-Z0-9][A-Z])\s?(\d{1,4})\b/g;
/** Max gap in characters between a date and its time. */
const TIME_GAP = 60;

const pad = (value: number) => String(value).padStart(2, '0');

function monthOf(word: string): number | undefined {
  const lower = word.toLowerCase();
  if (lower === 'sept') return 9;
  const index = MONTH_NAMES.findIndex((name) => name === lower || name.slice(0, 3) === lower);
  return index >= 0 ? index + 1 : undefined;
}

function findReference(text: string): string | undefined {
  for (const match of text.matchAll(REFERENCE_LABEL)) {
    const candidate = match[1] ?? '';
    if (candidate === candidate.toUpperCase()) return candidate;
  }
  return undefined;
}

function findFlight(text: string): { code: string; airlineName: string } | undefined {
  for (const match of text.toUpperCase().matchAll(FLIGHT_CANDIDATE)) {
    const info = flightInfo(`${match[1]}${match[2]}`);
    if (info?.isKnownCarrier) return { code: info.code, airlineName: info.airlineName };
  }
  return undefined;
}

interface DateHit {
  index: number;
  end: number;
  iso: (hour: number, minute: number) => string;
}

function findDates(text: string, now: Date): DateHit[] {
  const hits: DateHit[] = [];
  const collect = (regex: RegExp, dayIndex: number, monthIndex: number, yearIndex: number) => {
    for (const match of text.matchAll(regex)) {
      const day = Number(match[dayIndex]);
      const month = monthOf(match[monthIndex] ?? '');
      if (!month) continue;
      const year = match[yearIndex] ? Number(match[yearIndex]) : now.getFullYear();
      const check = new Date(year, month - 1, day);
      if (check.getDate() !== day || check.getMonth() !== month - 1) continue;
      const start = match.index ?? 0;
      hits.push({
        index: start,
        end: start + match[0].length,
        iso: (hour, minute) => `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`,
      });
    }
  };
  collect(DAY_FIRST, 1, 2, 3);
  collect(MONTH_FIRST, 2, 1, 3);
  return hits.sort((a, b) => a.index - b.index);
}

function timeAfter(text: string, from: number, until: number): { hour: number; minute: number } | undefined {
  for (const match of text.slice(from, until).matchAll(TIME)) {
    const minute = Number(match[2]);
    let hour = Number(match[1]);
    const meridiem = match[3]?.toLowerCase();
    if (meridiem) {
      if (hour < 1 || hour > 12) continue;
      hour = (hour % 12) + (meridiem === 'p' ? 12 : 0);
    } else if (hour > 23) {
      continue;
    }
    if (minute > 59) continue;
    if ((match.index ?? 0) > TIME_GAP) return undefined;
    return { hour, minute };
  }
  return undefined;
}

/** Pairs each date with the first time that follows it. The first pair is departure, the second arrival. */
function findTimes(text: string, now: Date): string[] {
  const dates = findDates(text, now);
  const times: string[] = [];
  dates.forEach((date, index) => {
    const next = dates[index + 1]?.index ?? text.length;
    const time = timeAfter(text, date.end, Math.min(next, date.end + TIME_GAP + 10));
    if (time) times.push(date.iso(time.hour, time.minute));
  });
  return times;
}

/** Extracts flight details from pasted airline text. Runs locally with no external calls. */
export function parseFlightConfirmation(text: string, now: Date = new Date()): ConfirmationDetails {
  const details: ConfirmationDetails = {};
  const reference = findReference(text);
  if (reference) details.reference = reference;

  const flight = findFlight(text);
  if (flight) {
    details.flightNumber = flight.code;
    details.airlineName = flight.airlineName;
  }

  const times = findTimes(text, now);
  if (times[0]) details.departsAt = times[0];
  if (times[1]) details.arrivesAt = times[1];
  return details;
}
