import { placeLabel, type DestinationView } from '@plan-d/shared';
import { ArrowDown, ArrowUp, CalendarDays, Trash2 } from 'lucide-react';
import { formatDates, formatStayPill } from '../../../lib/trips';

interface JourneyCardProps {
  item: DestinationView;
  index: number;
  selected: boolean;
  showActions: boolean;
  dateOrder: boolean;
  busy: boolean;
  first: boolean;
  last: boolean;
  onSelect: (id: string | null) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}

export function JourneyCard({
  item,
  index,
  selected,
  showActions,
  dateOrder,
  busy,
  first,
  last,
  onSelect,
  onMoveUp,
  onMoveDown,
  onRemove,
}: JourneyCardProps) {
  const label = placeLabel(item.place);
  const stay = formatStayPill(item.arriveOn, item.departOn);

  return (
    <li
      className={`overflow-hidden rounded-[20px] border transition ${
        selected
          ? 'border-highlight/45 bg-highlight/10 shadow-[0_0_0_1px_rgba(200,90,50,0.08)]'
          : 'border-border bg-surface hover:border-ink/15'
      }`}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(selected ? null : item.id)}
        className="flex w-full items-center gap-3 px-3 py-3 text-left"
      >
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl font-mono text-[15px] font-bold tabular-nums shadow-[0_1px_0_rgba(255,255,255,0.15)_inset] ${
            selected ? 'bg-highlight text-primary-ink' : 'bg-primary text-primary-ink'
          }`}
        >
          {index + 1}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[15px] font-bold leading-snug tracking-[-0.02em] text-ink">
              {label.primary}
            </span>
            <span
              title={formatDates(item.arriveOn, item.departOn)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/80 bg-canvas/85 px-2 py-1 font-mono text-[10px] font-semibold leading-none tabular-nums text-ink/80"
            >
              <CalendarDays size={10} strokeWidth={1.75} className="text-highlight" aria-hidden="true" />
              {stay}
            </span>
          </span>
          {label.secondary && (
            <span className="mt-1 block truncate text-[12px] font-medium text-ink-muted">{label.secondary}</span>
          )}
        </span>
      </button>

      {showActions && (
        <div className="flex items-center justify-end gap-1 border-t border-border/70 bg-canvas/45 px-2 py-1.5">
          {!dateOrder && (
            <>
              <button
                type="button"
                aria-label={`Move ${item.place.name} up`}
                disabled={busy || first}
                onClick={onMoveUp}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-30"
              >
                <ArrowUp size={15} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label={`Move ${item.place.name} down`}
                disabled={busy || last}
                onClick={onMoveDown}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-30"
              >
                <ArrowDown size={15} strokeWidth={1.75} />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={`Remove ${item.place.name}`}
            disabled={busy}
            onClick={onRemove}
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition hover:bg-danger-soft hover:text-danger disabled:pointer-events-none disabled:opacity-30"
          >
            <Trash2 size={15} strokeWidth={1.75} />
          </button>
        </div>
      )}
    </li>
  );
}
