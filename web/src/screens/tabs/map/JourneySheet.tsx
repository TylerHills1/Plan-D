import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { usesDateOrder, type DestinationView, type GeocodeResult } from '@plan-d/shared';
import { CalendarDays, ChevronDown, ChevronUp, MapPin, Plus, Search, X } from 'lucide-react';
import { api } from '../../../api/endpoints';
import { messageOf } from '../../../api/client';
import { savePlaceFromGeocode } from '../../../lib/places';
import { EmptyState, ErrorText } from '../../../components/ui';
import { PlaceSearchBox } from '../../../components/PlaceSearchBox';
import { JourneyCard } from './JourneyCard';

export type SheetSnap = 'peek' | 'expanded';

interface JourneySheetProps {
  tripId: string;
  destinations: DestinationView[];
  loading: boolean;
  selectedId: string | null;
  snap: SheetSnap;
  /** True while a pin card is open; the sheet becomes a slim rail. */
  collapsed: boolean;
  canManage: boolean;
  onSnapChange: (snap: SheetSnap) => void;
  onSelect: (id: string | null) => void;
  onChanged: () => void;
  error: string | null;
}

interface DragState {
  startY: number;
  startHeight: number;
  minHeight: number;
  maxHeight: number;
  moved: boolean;
}

const COLLAPSED_HEIGHT = 76;
const PEEK_HEIGHT = 'clamp(210px, 32%, 288px)';
const EXPANDED_HEIGHT = 'min(68%, 620px)';
const SHEET_ROOT =
  'absolute inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-border bg-surface shadow-sheet';

function snapBounds(parentHeight: number): { peek: number; expanded: number } {
  return {
    peek: Math.min(288, Math.max(210, parentHeight * 0.32)),
    expanded: Math.min(620, parentHeight * 0.68),
  };
}

export function JourneySheet({
  tripId,
  destinations,
  loading,
  selectedId,
  snap,
  collapsed,
  canManage,
  onSnapChange,
  onSelect,
  onChanged,
  error,
}: JourneySheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const dateOrder = usesDateOrder(destinations);

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      onChanged();
      return true;
    } catch (err) {
      setActionError(messageOf(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addPlace(result: GeocodeResult) {
    const ok = await run(async () => {
      const place = await savePlaceFromGeocode(result);
      await api.createDestination(tripId, place.id);
    });
    if (ok) setAdding(false);
  }

  function move(index: number, delta: number) {
    const ids = destinations.map((item) => item.id);
    const target = index + delta;
    const from = ids[index];
    const to = ids[target];
    if (!from || !to) return;
    ids[index] = to;
    ids[target] = from;
    void run(() => api.reorderDestinations(tripId, ids));
  }

  async function remove(item: DestinationView) {
    if (!window.confirm(`Remove ${item.place.name} from this trip?`)) return;
    const ok = await run(() => api.deleteDestination(tripId, item.id));
    if (ok && item.id === selectedId) onSelect(null);
  }

  function clearSuppressSoon() {
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const element = sheetRef.current;
    if (!element) return;

    const height = element.getBoundingClientRect().height;
    const parentHeight = element.parentElement?.clientHeight ?? window.innerHeight;
    const bounds = snapBounds(parentHeight);
    dragRef.current = {
      startY: event.clientY,
      startHeight: height,
      minHeight: collapsed ? height : bounds.peek,
      maxHeight: collapsed ? height : bounds.expanded,
      moved: false,
    };
    suppressClickRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.abs(dy) > 5) {
      drag.moved = true;
      if (!collapsed) setDragging(true);
    }
    if (!drag.moved || collapsed) return;

    const nextHeight = Math.min(drag.maxHeight, Math.max(drag.minHeight, drag.startHeight - dy));
    setDragHeight(nextHeight);
  }

  function finishDrag(event: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const dy = event.clientY - drag.startY;
    const moved = drag.moved;
    const finalHeight = Math.min(drag.maxHeight, Math.max(drag.minHeight, drag.startHeight - dy));
    setDragHeight(null);
    setDragging(false);
    suppressClickRef.current = moved;
    if (moved) clearSuppressSoon();
    if (cancelled) return;

    if (collapsed) {
      if (moved && dy < -18) onSnapChange('expanded');
      return;
    }
    if (!moved) return;

    const midpoint = (drag.minHeight + drag.maxHeight) / 2;
    onSnapChange(finalHeight > midpoint ? 'expanded' : 'peek');
  }

  function handleHandleClick() {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (collapsed) {
      onSnapChange('expanded');
      return;
    }
    onSnapChange(snap === 'expanded' ? 'peek' : 'expanded');
  }

  const handle = (
    <button
      type="button"
      aria-label={
        collapsed ? 'Expand journey sheet' : snap === 'expanded' ? 'Collapse journey sheet' : 'Expand journey sheet'
      }
      aria-expanded={!collapsed && snap === 'expanded'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => finishDrag(event, false)}
      onPointerCancel={(event) => finishDrag(event, true)}
      onClick={handleHandleClick}
      className="group flex w-full shrink-0 touch-none select-none justify-center pb-1.5 pt-2.5"
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-10 rounded-full bg-ink/15 transition-colors group-hover:bg-ink/25"
      />
    </button>
  );

  if (collapsed) {
    return (
      <section
        ref={sheetRef}
        aria-label="Journey stops"
        className={SHEET_ROOT}
        style={{ height: COLLAPSED_HEIGHT }}
      >
        {handle}
        <button
          type="button"
          onClick={() => onSnapChange('expanded')}
          className="flex w-full items-center gap-3 px-5 pb-3.5 text-left"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-primary">
            <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold tracking-[-0.015em] text-ink">Journey</span>
            <span className="block truncate text-[11.5px] font-medium text-ink-muted">
              {destinations.length === 0
                ? 'No stops yet'
                : `${destinations.length} ${destinations.length === 1 ? 'stop' : 'stops'} · Tap to view journey`}
            </span>
          </span>
          <ChevronUp size={18} strokeWidth={1.75} className="shrink-0 text-ink-muted" aria-hidden="true" />
        </button>
      </section>
    );
  }

  return (
    <section
      ref={sheetRef}
      aria-label="Journey stops"
      style={{ height: dragHeight ?? (snap === 'expanded' ? EXPANDED_HEIGHT : PEEK_HEIGHT) }}
      className={`${SHEET_ROOT} ${
        dragging ? '' : 'transition-[height] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none'
      }`}
    >
      {handle}

      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2.5 pt-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Journey</h2>
          <span className="rounded-full border border-border bg-canvas px-2 py-1 font-mono text-[10.5px] font-semibold leading-none tabular-nums text-ink-muted">
            {destinations.length} {destinations.length === 1 ? 'stop' : 'stops'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onSnapChange(snap === 'expanded' ? 'peek' : 'expanded')}
          aria-label={snap === 'expanded' ? 'Collapse journey sheet' : 'Expand journey sheet'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-canvas hover:text-ink"
        >
          {snap === 'expanded' ? (
            <ChevronDown size={18} strokeWidth={1.75} />
          ) : (
            <ChevronUp size={18} strokeWidth={1.75} />
          )}
        </button>
      </div>

      <div
        className={
          snap === 'expanded'
            ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4'
            : 'min-h-0 flex-1 overflow-hidden px-4 pb-3'
        }
      >
        {canManage &&
          (adding ? (
            <div className="mb-3 rounded-2xl border border-border bg-canvas/70 p-3">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-muted">Add a stop</p>
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  aria-label="Cancel adding stop"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface hover:text-ink"
                >
                  <X size={16} strokeWidth={1.75} />
                </button>
              </div>
              <PlaceSearchBox placeholder="Search a city, region or landmark" onPick={addPlace} />
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setAdding(true);
                if (snap !== 'expanded') onSnapChange('expanded');
              }}
              className="mb-3 flex min-h-12 w-full items-center gap-2.5 rounded-2xl border border-border bg-canvas/70 px-3.5 text-left text-sm font-semibold text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition hover:border-ink/15 hover:bg-canvas disabled:opacity-50"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-ink">
                <Plus size={15} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="flex-1">Add stop</span>
              <Search size={15} strokeWidth={1.75} className="text-ink-muted" aria-hidden="true" />
            </button>
          ))}

        {error && (
          <div className="mb-3">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
        {actionError && (
          <div className="mb-3">
            <ErrorText>{actionError}</ErrorText>
          </div>
        )}

        {dateOrder && destinations.length > 1 && (
          <p className="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] font-medium text-ink-muted">
            <CalendarDays size={12} strokeWidth={1.75} className="shrink-0 text-highlight" aria-hidden="true" />
            Journey order follows arrival dates.
          </p>
        )}

        {loading && destinations.length === 0 && (
          <div className="flex flex-col gap-2" aria-label="Loading stops">
            <div className="h-[68px] animate-pulse rounded-[20px] border border-border bg-canvas/70 motion-reduce:animate-none" />
            <div className="h-[68px] animate-pulse rounded-[20px] border border-border bg-canvas/50 motion-reduce:animate-none" />
          </div>
        )}

        {!loading && destinations.length === 0 && (
          <EmptyState
            icon={<MapPin size={19} strokeWidth={1.75} />}
            title={canManage ? 'Start your journey' : 'No stops yet'}
            description={
              canManage
                ? 'Use Add stop to search for a city, region or landmark.'
                : 'Your group has not added any stops yet.'
            }
          />
        )}

        {destinations.length > 0 && (
          <ol className="flex flex-col gap-2">
            {destinations.map((item, index) => (
              <JourneyCard
                key={item.id}
                item={item}
                index={index}
                selected={item.id === selectedId}
                showActions={canManage && snap === 'expanded'}
                dateOrder={dateOrder}
                busy={busy}
                first={index === 0}
                last={index === destinations.length - 1}
                onSelect={onSelect}
                onMoveUp={() => move(index, -1)}
                onMoveDown={() => move(index, 1)}
                onRemove={() => void remove(item)}
              />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
