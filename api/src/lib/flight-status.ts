import type { FlightStatus, FlightStatusView } from '@plan-d/shared';

export const FLIGHT_STATUS_CACHE_SECONDS = 15 * 60;
const LOOKUP_TIMEOUT_MS = 3000;
const AHEAD_WINDOW_MS = 48 * 60 * 60 * 1000;
const PAST_WINDOW_MS = 24 * 60 * 60 * 1000;
const STATUSES: FlightStatus[] = ['scheduled', 'on_time', 'delayed', 'in_air', 'landed', 'unknown'];

/** Live lookups only run within 48 hours ahead of the flight date, or up to 24 hours after it. */
export function isWithinStatusWindow(date: string, nowMs: number): boolean {
  const untilDepartureMs = Date.parse(`${date}T00:00:00Z`) - nowMs;
  return untilDepartureMs <= AHEAD_WINDOW_MS && -untilDepartureMs <= PAST_WINDOW_MS;
}

/**
 * Optional upstream JSON source, set as FLIGHT_STATUS_URL with {flight} and {date} placeholders.
 * Unset by default, so the app makes no outbound status calls and costs nothing.
 */
export async function resolveFlightStatus(
  sourceUrl: string | undefined,
  flight: string,
  date: string,
  nowMs: number,
): Promise<{ view: FlightStatusView; cacheable: boolean }> {
  if (!isWithinStatusWindow(date, nowMs)) return { view: { status: 'scheduled' }, cacheable: false };
  if (!sourceUrl) return { view: { status: 'unknown' }, cacheable: false };

  const url = sourceUrl.replace('{flight}', encodeURIComponent(flight)).replace('{date}', date);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return { view: { status: 'unknown' }, cacheable: false };
    return { view: parseUpstream(await res.json()), cacheable: true };
  } catch {
    return { view: { status: 'unknown' }, cacheable: false };
  } finally {
    clearTimeout(timer);
  }
}

function parseUpstream(body: unknown): FlightStatusView {
  if (!body || typeof body !== 'object') return { status: 'unknown' };
  const data = body as Record<string, unknown>;
  const status = STATUSES.includes(data.status as FlightStatus) ? (data.status as FlightStatus) : 'unknown';
  const view: FlightStatusView = { status };
  if (typeof data.delayMinutes === 'number' && data.delayMinutes >= 0) view.delayMinutes = Math.round(data.delayMinutes);
  if (typeof data.terminal === 'string') view.terminal = data.terminal.slice(0, 16);
  if (typeof data.gate === 'string') view.gate = data.gate.slice(0, 16);
  if (typeof data.updatedDeparture === 'string') view.updatedDeparture = data.updatedDeparture.slice(0, 16);
  return view;
}
