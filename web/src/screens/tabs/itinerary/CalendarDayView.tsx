import { useEffect, useRef } from 'react';
import { BedDouble, Plus } from 'lucide-react';
import { AddedBy } from '../../../components/AddedBy';
import { Button } from '../../../components/ui';
import { formatDayHeading } from '../../../lib/itinerary';
import {
  CATEGORY_DOT,
  CATEGORY_LABEL,
  agendaFor,
  daysBetween,
  formatWeekday,
  type CalendarEvent,
  type CalendarRange,
  type DayInfo,
} from './calendarModel';

interface CalendarDayViewProps {
  range: CalendarRange;
  events: CalendarEvent[];
  index: Map<string, DayInfo>;
  day: string;
  onSelect: (day: string) => void;
  onAddToDay: () => void;
}

export function CalendarDayView({ range, events, index, day, onSelect, onAddToDay }: CalendarDayViewProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const agenda = agendaFor(day, events);

  useEffect(() => {
    stripRef.current
      ?.querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [day]);

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={stripRef}
        role="group"
        aria-label="Trip days"
        className="fade-right no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6"
      >
        {daysBetween(range.start, range.end).map((date) => {
          const info = index.get(date);
          const active = date === day;
          return (
            <button
              key={date}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(date)}
              className={`flex w-12 shrink-0 flex-col items-center gap-1 rounded-2xl border px-1 py-2 transition ${
                active
                  ? 'border-primary bg-primary text-primary-ink shadow-[0_8px_18px_-10px_rgba(20,20,19,0.7)]'
                  : 'border-border bg-surface text-ink hover:bg-ink/5'
              }`}
            >
              <span
                className={`text-[10px] font-semibold uppercase tracking-wide ${active ? 'text-primary-ink/75' : 'text-ink-muted'}`}
              >
                {formatWeekday(date)}
              </span>
              <span className="font-mono text-base font-semibold tabular-nums">{Number(date.slice(8))}</span>
              <span className="flex h-1.5 items-center gap-0.5">
                {info?.categories.map((category) => (
                  <span key={category} className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[category]}`} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <section aria-label="Day agenda" className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-sm font-semibold text-ink">{formatDayHeading(day)}</h3>
          <Button variant="secondary" className="min-h-9 shrink-0 px-3" onClick={onAddToDay}>
            <Plus size={15} strokeWidth={2} aria-hidden="true" />
            Add to this day
          </Button>
        </div>

        {agenda.stays.map((stay) => (
          <div key={stay.id} className="flex items-center gap-3 rounded-2xl bg-violet-50 p-3 ring-1 ring-violet-200">
            <BedDouble size={18} strokeWidth={1.75} className="shrink-0 text-violet-700" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-violet-900">{stay.title}</p>
              <p className="text-xs text-violet-800/80">Staying · until {formatDayHeading(stay.to)}</p>
              <AddedBy name={stay.addedByName} className="text-violet-800/70" />
            </div>
          </div>
        ))}

        {agenda.entries.length === 0 ? (
          <p className="text-sm text-ink-muted">Nothing scheduled for this day.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {agenda.entries.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3 px-4 py-3">
                <span className="w-12 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-ink/80">
                  {entry.time ?? '—'}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${CATEGORY_DOT[entry.category]}`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {entry.arrival ? `Arrives · ${entry.title}` : entry.title}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {CATEGORY_LABEL[entry.category]}
                    {entry.place ? ` · ${entry.place}` : ''}
                  </p>
                  <AddedBy name={entry.addedByName} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
