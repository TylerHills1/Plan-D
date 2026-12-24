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
  QF11: { from: 'SYD', to: 'LAX' },
  QF25: { from: 'SYD', to: 'HND' },
  QF26: { from: 'HND', to: 'SYD' },
  QF49: { from: 'MEL', to: 'NRT' },
  QF50: { from: 'NRT', to: 'MEL' },
  QF59: { from: 'SYD', to: 'HND' },
  QF60: { from: 'HND', to: 'SYD' },
  QF61: { from: 'BNE', to: 'NRT' },
  QF62: { from: 'NRT', to: 'BNE' },
  QF79: { from: 'MEL', to: 'NRT' },
  QF80: { from: 'NRT', to: 'MEL' },
  QF93: { from: 'MEL', to: 'LAX' },
  JL51: { from: 'HND', to: 'SYD' },
  JL52: { from: 'SYD', to: 'HND' },
  NH879: { from: 'HND', to: 'SYD' },
  NH880: { from: 'SYD', to: 'HND' },
  JQ11: { from: 'OOL', to: 'NRT' },
  JQ12: { from: 'NRT', to: 'OOL' },
  JQ15: { from: 'CNS', to: 'KIX' },
  JQ16: { from: 'KIX', to: 'CNS' },
  JQ23: { from: 'MEL', to: 'NRT' },
  JQ24: { from: 'NRT', to: 'MEL' },
  JQ25: { from: 'CNS', to: 'NRT' },
  JQ26: { from: 'NRT', to: 'CNS' },
  JQ215: { from: 'MEL', to: 'AKL' },
  JQ216: { from: 'AKL', to: 'MEL' },
  NZ5: { from: 'AKL', to: 'LAX' },
  NZ6: { from: 'LAX', to: 'AKL' },
  NZ90: { from: 'NRT', to: 'AKL' },
  NZ94: { from: 'NRT', to: 'AKL' },
  NZ95: { from: 'AKL', to: 'NRT' },
  NZ99: { from: 'AKL', to: 'NRT' },
  NZ103: { from: 'SYD', to: 'AKL' },
  NZ104: { from: 'AKL', to: 'SYD' },
  NZ123: { from: 'MEL', to: 'AKL' },
  NZ124: { from: 'AKL', to: 'MEL' },
};

export interface AirportInfo {
  name: string;
  city: string;
  /** ISO 3166-1 alpha-2. */
  countryCode: string;
  lat: number;
  lng: number;
}

/** Airports for hinted routes. Used to lock in a place in one tap. */
export const AIRPORTS: Record<string, AirportInfo> = {
  AKL: { name: 'Auckland Airport', city: 'Auckland', countryCode: 'NZ', lat: -37.0082, lng: 174.785 },
  BNE: { name: 'Brisbane Airport', city: 'Brisbane', countryCode: 'AU', lat: -27.3842, lng: 153.1175 },
  CNS: { name: 'Cairns Airport', city: 'Cairns', countryCode: 'AU', lat: -16.8858, lng: 145.7552 },
  HND: { name: 'Haneda Airport', city: 'Tokyo', countryCode: 'JP', lat: 35.5494, lng: 139.7798 },
  KIX: { name: 'Kansai International Airport', city: 'Osaka', countryCode: 'JP', lat: 34.4347, lng: 135.244 },
  LAX: { name: 'Los Angeles International Airport', city: 'Los Angeles', countryCode: 'US', lat: 33.9416, lng: -118.4085 },
  MEL: { name: 'Melbourne Airport', city: 'Melbourne', countryCode: 'AU', lat: -37.6733, lng: 144.8433 },
  NRT: { name: 'Narita International Airport', city: 'Tokyo', countryCode: 'JP', lat: 35.772, lng: 140.3929 },
  OOL: { name: 'Gold Coast Airport', city: 'Gold Coast', countryCode: 'AU', lat: -28.1644, lng: 153.5047 },
  SFO: { name: 'San Francisco International Airport', city: 'San Francisco', countryCode: 'US', lat: 37.6213, lng: -122.379 },
  SYD: { name: 'Sydney Airport', city: 'Sydney', countryCode: 'AU', lat: -33.9461, lng: 151.1772 },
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
