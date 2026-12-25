import { BrandMark } from '../BrandMark';

export function WelcomeStep({ onSeeHow }: { onSeeHow: () => void }) {
  return (
    <section className="flex flex-col items-center gap-8 text-center">
      <div aria-hidden="true" className="flex flex-col items-center">
        <BrandMark variant="light" className="dark:hidden" />
        <BrandMark variant="dark" className="hidden dark:block" />
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome to Plan-D</h1>
        <p className="text-base leading-relaxed text-[#141413]/60 dark:text-[#F7F7F5]/60">
          Plan group trips map-first: pin places, vote as a crew, and keep everything in one trip.
        </p>
      </div>

      <button
        type="button"
        onClick={onSeeHow}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#D95D39] px-5 text-base font-semibold text-white shadow-[0_8px_18px_-12px_rgba(217,93,57,0.9)] transition hover:bg-[#c95330] active:bg-[#c95330]"
      >
        See how it works
      </button>
    </section>
  );
}
