import { useState } from 'react';
import type { BookingView } from '@plan-d/shared';
import { api } from '../../../api/endpoints';
import { Button } from '../../../components/ui';
import { copyText } from '../../../components/CopyButton';
import { Money } from '../../../components/Money';
import { useLoad } from '../../../lib/useLoad';
import { formatLocalDateTime } from '../../../lib/itinerary';
import type { FlightInfo } from '../../../lib/flights';
import type { BookingCategory } from '../../../lib/bookingCategories';
import { BookingConfirmation } from './BookingConfirmation';
import { FlightStatusPill } from './FlightStatusPill';
import { usePassStack } from './PassStackContext';
import { CATEGORY_THEME, PASS_HEADER_BASE } from './bookingCategoryTheme';

interface FlightPassCardProps {
  booking: BookingView;
  category: BookingCategory;
  info: FlightInfo;
  homeCurrency: string;
  busy: boolean;
  stackIndex: number;
  previousId?: string;
  onEdit: () => void;
  onDelete: () => void;
}

const COPIED_MS = 2000;

function shortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return '';
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** Wallet-style flight pass. The coloured header stays visible; the body expands on tap. */
export function FlightPassCard({
  booking,
  category,
  info,
  homeCurrency,
  busy,
  stackIndex,
  previousId,
  onEdit,
  onDelete,
}: FlightPassCardProps) {
  const date = booking.startsAt?.slice(0, 10) ?? '';
  const status = useLoad(
    () => (date ? api.flightStatus(info.code, date) : Promise.resolve(null)),
    `${info.code}|${date}`,
  );
  const [copied, setCopied] = useState(false);
  const stack = usePassStack();
  const expanded = stack.openId === booking.id;
  // Tuck under the card above, unless this card is open or the card above is open.
  const tucked = stackIndex > 0 && !expanded && stack.openId !== previousId;

  // Airport names use the stored English name. The native script is not shown on the pass.
  const departure = booking.place?.name ?? 'Departure';
  const arrival = booking.arrivalPlace?.name ?? 'Arrival';
  const title =
    booking.title?.trim() ||
    (booking.place && booking.arrivalPlace ? `${departure} → ${arrival}` : `${info.airlineName} · ${info.code}`);
  const routeLabel = info.route ? `${info.route.from} → ${info.route.to}` : `${departure} → ${arrival}`;
  const summary = [routeLabel, shortDate(date)].filter(Boolean).join(' · ');

  function copyReference() {
    if (!booking.reference) return;
    void copyText(booking.reference).then((ok) => {
      if (!ok) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    });
  }

  return (
    <article
      className={`relative rounded-2xl bg-surface shadow-sm ring-1 ring-line ${tucked ? '-mt-2.5' : ''}`}
      style={{ zIndex: stackIndex + 1 }}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => stack.toggle(booking.id)}
        className={`flex min-h-14 w-full items-start justify-between gap-3 rounded-t-2xl px-4 py-3 text-left shadow-[0_-3px_6px_-2px_rgba(0,0,0,0.25)] transition-colors ${PASS_HEADER_BASE} ${CATEGORY_THEME[category]}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold break-words">{title}</span>
          <span className="mt-0.5 block text-sm opacity-90">{summary}</span>
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm opacity-90">
              {info.airlineName} · {info.code}
            </span>
            <FlightStatusPill status={status.data} />
          </span>
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`mt-1 shrink-0 opacity-80 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <div
        className={`grid transition-[grid-template-rows,visibility] duration-300 ${
          expanded ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
        }`}
      >
        <div className="min-h-0 overflow-hidden rounded-b-2xl bg-surface">
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 px-4 py-4 tabular-nums">
            <div className="min-w-0">
              <p className="truncate font-semibold">{departure}</p>
              <p className="text-xs text-muted">{formatLocalDateTime(booking.startsAt) ?? 'Time not set'}</p>
            </div>
            <span aria-hidden="true" className="pt-0.5 text-muted">
              →
            </span>
            <div className="min-w-0 text-right">
              <p className="truncate font-semibold">{arrival}</p>
              <p className="text-xs text-muted">{formatLocalDateTime(booking.endsAt) ?? 'Time not set'}</p>
            </div>
          </div>

          {booking.tz && <p className="px-4 pb-3 text-xs text-muted tabular-nums">Local time · {booking.tz}</p>}

          <div className="border-t border-dashed border-line" />

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            {booking.reference ? (
              <button
                type="button"
                onClick={copyReference}
                aria-label={`Copy booking reference ${booking.reference}`}
                className="flex items-center gap-2 rounded-xl bg-canvas px-3 py-2 ring-1 ring-line"
              >
                <span className="text-xs text-muted">PNR</span>
                <code className="font-mono text-sm font-semibold tracking-widest">{booking.reference}</code>
                <span className="text-xs font-medium text-accent">{copied ? 'Copied' : 'Copy'}</span>
              </button>
            ) : (
              <p className="text-xs text-muted">No booking reference saved</p>
            )}

            <div className="flex items-center gap-4">
              <a
                href={info.statusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-accent"
              >
                Live Status
              </a>
              <a
                href={info.manageBookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={copyReference}
                className="text-sm font-medium text-accent"
              >
                Manage Booking
              </a>
            </div>
          </div>

          {(booking.price || booking.notes || booking.confirmationUrl) && (
            <div className="flex flex-col gap-2 border-t border-line px-4 py-3">
              {booking.price && (
                <p className="text-sm font-medium">
                  <Money price={booking.price} homeCurrency={homeCurrency} />
                </p>
              )}
              {booking.notes && <p className="whitespace-pre-wrap text-sm text-ink/85">{booking.notes}</p>}
              {booking.confirmationUrl && (
                <a
                  href={booking.confirmationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-accent"
                >
                  Confirmation link
                </a>
              )}
            </div>
          )}

          <BookingConfirmation booking={booking} className="border-t border-line px-4 py-3" />

          {booking.canEdit && (
            <div className="flex justify-end gap-1 border-t border-line px-3 py-2">
              <Button variant="ghost" className="min-h-9 px-3" disabled={busy} onClick={onEdit}>
                Edit
              </Button>
              <Button variant="danger" className="min-h-9 px-3" disabled={busy} onClick={onDelete}>
                Delete
              </Button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
