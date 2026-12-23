import type { FlightStatusView } from '@plan-d/shared';

const PILL_STYLE = {
  on_time: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  delayed: 'bg-rose-50 text-rose-800 ring-rose-200',
  scheduled: 'bg-canvas text-ink ring-line',
  in_air: 'bg-sky-50 text-sky-800 ring-sky-200',
  landed: 'bg-slate-100 text-slate-700 ring-slate-200',
  check: 'bg-amber-50 text-amber-800 ring-amber-200',
} as const;

function pillFor(status: FlightStatusView | null): { label: string; style: string } {
  switch (status?.status) {
    case 'on_time':
      return { label: 'On Time', style: PILL_STYLE.on_time };
    case 'delayed':
      return {
        label: status.delayMinutes ? `Delayed · ${status.delayMinutes} min` : 'Delayed',
        style: PILL_STYLE.delayed,
      };
    case 'scheduled':
      return { label: 'Scheduled', style: PILL_STYLE.scheduled };
    case 'in_air':
      return { label: 'In Air', style: PILL_STYLE.in_air };
    case 'landed':
      return { label: 'Landed', style: PILL_STYLE.landed };
    default:
      return { label: 'Check Status', style: PILL_STYLE.check };
  }
}

/** Live status pill. `null` means the status is still loading or could not be checked. */
export function FlightStatusPill({ status }: { status: FlightStatusView | null }) {
  const pill = pillFor(status);
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${pill.style}`}>{pill.label}</span>
  );
}
