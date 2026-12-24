import type { TripView } from '@plan-d/shared';
import { CalendarDays, ChevronLeft, Users } from 'lucide-react';
import { formatDatePill, formatDates } from '../../lib/trips';

interface TripHeaderProps {
  trip: TripView;
  memberCount: number | null;
  onBack: () => void;
}

export function TripHeader({ trip, memberCount, onBack }: TripHeaderProps) {
  const datePill = formatDatePill(trip.startDate, trip.endDate);
  const fullDates = formatDates(trip.startDate, trip.endDate);
  const memberLabel =
    memberCount === null ? 'Members' : `${memberCount} ${memberCount === 1 ? 'member' : 'members'}`;

  return (
    <header className="safe-top relative z-40 shrink-0 border-b border-border/80 bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 pb-3 pt-1.5 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to My Trips"
          className="-ml-2 inline-flex min-h-9 w-fit items-center gap-0.5 rounded-full px-2 text-[12.5px] font-semibold text-primary transition hover:bg-surface-muted"
        >
          <ChevronLeft size={17} strokeWidth={2} aria-hidden="true" />
          My Trips
        </button>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="min-w-[9rem] flex-1 truncate text-[20px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[22px]">
            {trip.title}
          </h1>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              title={fullDates}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/90 px-2.5 py-1 font-mono text-[11px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink shadow-[0_1px_0_rgba(17,24,39,0.03)]"
            >
              <CalendarDays size={12} strokeWidth={1.75} className="text-highlight" aria-hidden="true" />
              {datePill}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-surface/70 px-2.5 py-1 text-[11px] font-semibold leading-none text-ink-muted">
              <Users size={12} strokeWidth={1.75} aria-hidden="true" />
              {memberLabel}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
