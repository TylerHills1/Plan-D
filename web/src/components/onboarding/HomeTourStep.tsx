import { Button } from '../ui';
import { TourCallout } from './TourCallout';

const EXAMPLE_TRIPS = [
  { title: 'Japan Boys Trip', dates: '1–15 Feb 2027' },
  { title: 'Amalfi & Rome', dates: '12–24 Jun 2027' },
  { title: 'Queenstown Ski', dates: '18–25 Aug 2027' },
];

export function HomeTourStep({ onStart }: { onStart: () => void }) {
  return (
    <section className="flex flex-col items-center gap-8">
      <div className="relative h-[400px] w-full max-w-[380px]">
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 flex h-full w-[196px] flex-col rounded-[28px] border border-[#141413]/8 bg-white p-4 shadow-[0_20px_44px_-20px_rgba(17,24,39,0.3)] dark:border-white/10 dark:bg-[#1c1c1e]"
        >
          <p className="text-lg font-semibold tracking-tight">My trips</p>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-[#141413]/45 dark:text-[#F7F7F5]/45">
            Upcoming
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {EXAMPLE_TRIPS.map((trip) => (
              <li
                key={trip.title}
                className="rounded-xl border border-[#141413]/8 bg-[#F7F7F5] px-3 py-2.5 dark:border-white/10 dark:bg-[#111112]"
              >
                <p className="truncate text-sm font-medium">{trip.title}</p>
                <p className="mt-0.5 text-[10px] text-[#141413]/55 dark:text-[#F7F7F5]/55">Upcoming · {trip.dates}</p>
              </li>
            ))}
          </ul>
          <div className="absolute inset-x-3 bottom-3">
            <Button className="w-full" tabIndex={-1}>
              New trip
            </Button>
          </div>
        </div>

        <TourCallout
          direction="down"
          label="All your trips, maps & bookings are stored here"
          className="absolute left-[210px] top-[150px]"
        />
        <TourCallout
          direction="up"
          label="Tap here to add a new holiday"
          className="absolute left-[210px] top-[365px] -translate-y-1/2"
        />
      </div>

      <div className="flex w-full flex-col gap-3 text-center">
        <p className="text-sm leading-relaxed text-[#141413]/60 dark:text-[#F7F7F5]/60">
          Each holiday keeps its own map, plans and bookings. Switch between them from here.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#D95D39] px-5 text-base font-semibold text-white shadow-[0_8px_18px_-12px_rgba(217,93,57,0.9)] transition hover:bg-[#c95330] active:bg-[#c95330]"
        >
          Get Started
        </button>
      </div>
    </section>
  );
}
