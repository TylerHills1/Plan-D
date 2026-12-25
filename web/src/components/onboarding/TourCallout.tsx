type TourCalloutProps = {
  label: string;
  direction: 'up' | 'down';
  className?: string;
};

export function TourCallout({ label, direction, className = '' }: TourCalloutProps) {
  const up = direction === 'up';
  return (
    <div className={`flex w-[150px] gap-1.5 ${up ? 'items-center' : 'items-start'} ${className}`}>
      <svg
        aria-hidden="true"
        width="34"
        height="30"
        viewBox="0 0 34 30"
        fill="none"
        stroke="#D95D39"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0"
      >
        {up ? (
          <>
            <path d="M33 15 L 1 15" />
            <path d="M1 15 L 7 9 M 1 15 L 7 21" />
          </>
        ) : (
          <>
            <path d="M30 4 C 18 4, 6 10, 2 26" />
            <path d="M2 26 L 0 19 M 2 26 L 7 21" />
          </>
        )}
      </svg>
      <p className="pb-1 text-xs font-semibold leading-snug text-[#D95D39]">{label}</p>
    </div>
  );
}
