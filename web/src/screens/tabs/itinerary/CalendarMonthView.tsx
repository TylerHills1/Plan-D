import { ChevronLeft, ChevronRight, Plane } from 'lucide-react';
import { formatDayHeading } from '../../../lib/itinerary';
import {
  CALENDAR_CATEGORIES,
  CATEGORY_DOT,
  CATEGORY_LABEL,
  formatMonth,
  monthCells,
  shiftMonth,
  type CalendarRange,
  type DayInfo,
} from './calendarModel';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface CalendarMonthViewProps {
  range: CalendarRange;
  index: Map<string, DayInfo>;
  month: string;
  selectedDay: string;
  onMonthChange: (month: string) => void;
  onPick: (day: string) => void;
}

export function CalendarMonthView({
  range,
  index,
  month,
  selectedDay,
  onMonthChange,
  onPick,
}: CalendarMonthViewProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => onMonthChange(shiftMonth(month, -1))}
          className="grid h-9 w-9 place-items-center rounded-full text-ink/80 transition hover:bg-ink/5"
        >
          <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <h3 className="text-sm font-semibold text-ink">{formatMonth(month)}</h3>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => onMonthChange(shiftMonth(month, 1))}
          className="grid h-9 w-9 place-items-center rounded-full text-ink/80 transition hover:bg-ink/5"
        >
          <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold tracking-wide text-ink-muted uppercase">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {monthCells(month).map((date, position) => {
          if (!date) return <span key={`pad-${position}`} aria-hidden="true" />;

          const info = index.get(date);
          const inTrip = date >= range.start && date <= range.end;
          const selected = date === selectedDay;

          return (
            <button
              key={date}
              type="button"
              aria-label={formatDayHeading(date)}
              aria-pressed={selected}
              onClick={() => onPick(date)}
              className={`relative flex min-h-[3.25rem] flex-col items-center justify-start gap-1 rounded-xl border pt-1.5 pb-1 transition ${
                selected
                  ? 'border-primary bg-primary text-primary-ink'
                  : inTrip
                    ? 'border-primary/20 bg-surface-muted/60 text-ink hover:bg-surface-muted'
                    : 'border-transparent text-ink-muted hover:bg-ink/5'
              }`}
            >
              <span className="font-mono text-xs font-semibold tabular-nums">{Number(date.slice(8))}</span>
              {info?.flight && (
                <Plane
                  size={9}
                  strokeWidth={2}
                  aria-hidden="true"
                  className={`absolute top-1 left-1 ${selected ? 'text-primary-ink' : 'text-sky-600'}`}
                />
              )}
              {info && info.agendaCount > 0 && (
                <span
                  className={`absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full px-1 font-mono text-[9px] leading-none font-bold tabular-nums ${
                    selected ? 'bg-surface text-primary' : 'bg-ink text-primary-ink'
                  }`}
                >
                  {info.agendaCount}
                </span>
              )}
              <span className="flex h-1.5 items-center gap-0.5">
                {info?.categories.map((category) => (
                  <span key={category} className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[category]}`} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-muted">
        {CALENDAR_CATEGORIES.map((category) => (
          <span key={category} className="inline-flex items-center gap-1">
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[category]}`} />
            {CATEGORY_LABEL[category]}
          </span>
        ))}
      </div>
    </div>
  );
}
