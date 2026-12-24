import { useState } from 'react';
import { Button, SegmentedControl, type SegmentedOption } from '../../../components/ui';
import { navigate } from '../../../lib/router';
import { CalendarDayView } from './CalendarDayView';
import { CalendarMonthView } from './CalendarMonthView';
import { monthOf, todayIso, type CalendarEvent, type CalendarRange, type DayInfo } from './calendarModel';

type CalendarMode = 'day' | 'month';

const MODES: SegmentedOption<CalendarMode>[] = [
  { id: 'day', label: 'Day' },
  { id: 'month', label: 'Month' },
];

interface ItineraryCalendarProps {
  tripId: string;
  range: CalendarRange | null;
  events: CalendarEvent[];
  index: Map<string, DayInfo>;
  hasTripDates: boolean;
  onAddToDay: () => void;
}

function defaultDay(range: CalendarRange): string {
  const today = todayIso();
  return today >= range.start && today <= range.end ? today : range.start;
}

export function ItineraryCalendar({
  tripId,
  range,
  events,
  index,
  hasTripDates,
  onAddToDay,
}: ItineraryCalendarProps) {
  const [mode, setMode] = useState<CalendarMode>('day');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [cursorMonth, setCursorMonth] = useState<string | null>(null);

  if (!range) {
    return (
      <section className="flex flex-col gap-3 rounded-2xl bg-surface p-5 ring-1 ring-border">
        <p className="font-semibold text-ink">Set your trip dates</p>
        <p className="text-sm leading-relaxed text-ink-muted">
          Add a start and end date to see your trip on the calendar. Dated bookings and plan items will appear
          automatically.
        </p>
        <Button variant="secondary" className="self-start" onClick={() => navigate(`/trips/${tripId}/info`)}>
          Set trip dates
        </Button>
      </section>
    );
  }

  const day = selectedDay ?? defaultDay(range);
  const month = cursorMonth ?? monthOf(day);

  return (
    <section aria-label="Trip calendar" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <SegmentedControl ariaLabel="Calendar view" value={mode} onChange={setMode} options={MODES} />
        {!hasTripDates && (
          <Button variant="ghost" className="min-h-9 px-2" onClick={() => navigate(`/trips/${tripId}/info`)}>
            Set trip dates
          </Button>
        )}
      </div>

      {mode === 'day' ? (
        <CalendarDayView
          range={range}
          events={events}
          index={index}
          day={day}
          onSelect={setSelectedDay}
          onAddToDay={onAddToDay}
        />
      ) : (
        <CalendarMonthView
          range={range}
          index={index}
          month={month}
          selectedDay={day}
          onMonthChange={setCursorMonth}
          onPick={(picked) => {
            setSelectedDay(picked);
            setCursorMonth(null);
            setMode('day');
          }}
        />
      )}
    </section>
  );
}
