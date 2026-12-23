import { useState, type ReactNode } from 'react';
import type { BookingCategory } from '../../../lib/bookingCategories';
import { PassStackProvider } from './PassStackContext';

interface BookingFolderProps {
  category: BookingCategory;
  label: string;
  count: number;
  children: ReactNode;
}

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

const ICONS: Record<BookingCategory, ReactNode> = {
  flights: <path d="M2 16l20-6-20-6v5l12 1-12 1z" />,
  stays: (
    <>
      <path d="M3 18V6" />
      <path d="M3 14h18v4" />
      <path d="M21 14v-2a3 3 0 0 0-3-3h-7v5" />
    </>
  ),
  transport: (
    <>
      <rect x="5" y="3" width="14" height="13" rx="3" />
      <path d="M5 12h14M8 19l-2 2M16 19l2 2" />
    </>
  ),
  activities: (
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  ),
  other: <path d="M4 4h16v6a2 2 0 0 0 0 4v6H4v-6a2 2 0 0 0 0-4z" />,
};

/** Collapsible iOS-style folder. Open by default; one tap on the header collapses it. */
export function BookingFolder({ category, label, count, children }: BookingFolderProps) {
  const [open, setOpen] = useState(true);
  const [openPassId, setOpenPassId] = useState<string | null>(null);

  function togglePass(id: string) {
    setOpenPassId((current) => (current === id ? null : id));
  }

  return (
    <section className="overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <svg width="18" height="18" {...ICON_PROPS}>
            {ICONS[category]}
          </svg>
        </span>
        <span className="flex-1 font-semibold">{label}</span>
        <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink ring-1 ring-line">
          {count}
        </span>
        <svg
          width="16"
          height="16"
          {...ICON_PROPS}
          className={`text-muted transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div
        className={`grid transition-[grid-template-rows,visibility] duration-300 ${
          open ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <PassStackProvider value={{ openId: openPassId, toggle: togglePass }}>
            <div className="flex max-h-[58vh] flex-col gap-3 overflow-y-auto overscroll-contain border-t border-line p-3">
              {children}
            </div>
          </PassStackProvider>
        </div>
      </div>
    </section>
  );
}
