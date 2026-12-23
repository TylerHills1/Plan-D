import { parseFlightNumber } from '@plan-d/shared';

export interface FlightInfo {
  /** Normalised code, for example QF79. */
  code: string;
  carrier: string;
  number: string;
  airlineName: string;
  statusUrl: string;
  manageBookingUrl: string;
  isKnownCarrier: boolean;
  /** Suggested airports for well-known flight numbers. Hints only. */
  route: RouteHint | null;
}

export interface RouteHint {
  from: string;
  to: string;
}

/** Common routes for well-known flight numbers. Schedules change, so these are suggestions the user confirms. */
const ROUTE_HINTS: Record<string, RouteHint> = {
  QF79: { from: 'MEL', to: 'NRT' },
  QF80: { from: 'NRT', to: 'MEL' },
  QF25: { from: 'SYD', to: 'HND' },
  QF26: { from: 'HND', to: 'SYD' },
  QF59: { from: 'SYD', to: 'HND' },
  QF61: { from: 'BNE', to: 'NRT' },
  QF49: { from: 'MEL', to: 'SFO' },
  QF50: { from: 'SFO', to: 'MEL' },
  QF11: { from: 'SYD', to: 'LAX' },
  QF93: { from: 'MEL', to: 'LAX' },
  JL52: { from: 'SYD', to: 'HND' },
  JL51: { from: 'HND', to: 'SYD' },
  NH880: { from: 'SYD', to: 'HND' },
  NH879: { from: 'HND', to: 'SYD' },
  JQ11: { from: 'OOL', to: 'NRT' },
  JQ23: { from: 'MEL', to: 'NRT' },
  NZ99: { from: 'AKL', to: 'NRT' },
};

/** Place search text for each hinted airport. */
export const AIRPORT_SEARCH: Record<string, string> = {
  AKL: 'Auckland Airport',
  BNE: 'Brisbane Airport',
  HND: 'Haneda Airport',
  LAX: 'Los Angeles International Airport',
  MEL: 'Melbourne Airport',
  NRT: 'Narita International Airport',
  OOL: 'Gold Coast Airport',
  SFO: 'San Francisco International Airport',
  SYD: 'Sydney Airport',
};

interface AirlineEntry {
  name: string;
  manageBookingUrl: string;
}

const AIRLINES: Record<string, AirlineEntry> = {
  QF: { name: 'Qantas', manageBookingUrl: 'https://www.qantas.com/au/en/manage-booking.html' },
  JQ: { name: 'Jetstar', manageBookingUrl: 'https://www.jetstar.com/au/en/manage-booking' },
  VA: { name: 'Virgin Australia', manageBookingUrl: 'https://www.virginaustralia.com/au/en/manage-booking/' },
  ZL: { name: 'Rex Regional Express', manageBookingUrl: 'https://www.rex.com.au/manage-booking' },
  JL: { name: 'Japan Airlines', manageBookingUrl: 'https://www.jal.co.jp/en/inter/mybooking/' },
  NH: { name: 'ANA', manageBookingUrl: 'https://www.ana.co.jp/en/us/manage-booking/' },
  BC: { name: 'Skymark Airlines', manageBookingUrl: 'https://www.skymark.co.jp/en/manage-booking/' },
  MM: { name: 'Peach Aviation', manageBookingUrl: 'https://www.flypeach.com/en/manage-booking' },
  NZ: { name: 'Air New Zealand', manageBookingUrl: 'https://www.airnewzealand.co.nz/manage-booking' },
  SQ: { name: 'Singapore Airlines', manageBookingUrl: 'https://www.singaporeair.com/en_UK/us/manage-booking/' },
  CX: { name: 'Cathay Pacific', manageBookingUrl: 'https://www.cathaypacific.com/cx/en_US/manage-booking.html' },
  TG: { name: 'Thai Airways', manageBookingUrl: 'https://www.thaiairways.com/en_TH/manage_booking/' },
  KE: { name: 'Korean Air', manageBookingUrl: 'https://www.koreanair.com/global/en/manage-booking.html' },
  OZ: { name: 'Asiana Airlines', manageBookingUrl: 'https://flyasiana.com/C/US/EN/manage-booking' },
  CI: { name: 'China Airlines', manageBookingUrl: 'https://www.china-airlines.com/en/booking/manage-booking' },
  BR: { name: 'EVA Air', manageBookingUrl: 'https://www.evaair.com/en-global/booking/manage-booking/' },
  UA: { name: 'United Airlines', manageBookingUrl: 'https://www.united.com/en/us/manageres' },
  DL: { name: 'Delta Air Lines', manageBookingUrl: 'https://www.delta.com/us/en/manage-trips' },
  AA: { name: 'American Airlines', manageBookingUrl: 'https://www.aa.com/reservation/view/find-your-reservation' },
  AC: { name: 'Air Canada', manageBookingUrl: 'https://www.aircanada.com/ca/en/aco/home/book/manage-booking.html' },
  BA: { name: 'British Airways', manageBookingUrl: 'https://www.britishairways.com/travel/managebooking/public/en_gb' },
  LH: { name: 'Lufthansa', manageBookingUrl: 'https://www.lufthansa.com/us/en/manage-booking' },
  AF: { name: 'Air France', manageBookingUrl: 'https://wwws.airfrance.us/manage-booking' },
  EK: { name: 'Emirates', manageBookingUrl: 'https://www.emirates.com/english/manage-booking/' },
  QR: { name: 'Qatar Airways', manageBookingUrl: 'https://www.qatarairways.com/en/manage-booking.html' },
};

export function googleFlightStatusUrl(code: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`${code} flight status`)}`;
}

/** Known carriers link straight to the airline. Unknown carriers get a search for their booking page. */
function manageBookingUrlFor(carrier: string, entry: AirlineEntry | undefined): string {
  if (entry) return entry.manageBookingUrl;
  return `https://www.google.com/search?q=${encodeURIComponent(`${carrier} airline manage booking`)}`;
}

/** Parses a flight number such as "qf 79" or "NH880". Returns null when the text is not a flight number. */
export function flightInfo(input: string): FlightInfo | null {
  const parsed = parseFlightNumber(input);
  if (!parsed) return null;
  const entry = AIRLINES[parsed.carrier];
  return {
    code: parsed.code,
    carrier: parsed.carrier,
    number: parsed.number,
    airlineName: entry?.name ?? `Carrier ${parsed.carrier}`,
    statusUrl: googleFlightStatusUrl(parsed.code),
    manageBookingUrl: manageBookingUrlFor(parsed.carrier, entry),
    isKnownCarrier: entry !== undefined,
    route: ROUTE_HINTS[parsed.code] ?? null,
  };
}
