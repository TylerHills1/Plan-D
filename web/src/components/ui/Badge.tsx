import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'forest' | 'terracotta' | 'amber' | 'sky' | 'violet';

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: 'border-line bg-canvas text-muted',
  forest: 'border-accent/15 bg-accent-soft text-accent',
  terracotta: 'border-terracotta/20 bg-terracotta-soft text-terracotta-ink',
  amber: 'border-[#b45309]/15 bg-[#fbf3e4] text-[#8a4b08]',
  sky: 'border-[#0369a1]/15 bg-[#eaf3f8] text-[#0c4a6e]',
  violet: 'border-[#6d28d9]/15 bg-[#f1edf9] text-[#4c1d95]',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-block max-w-full truncate whitespace-nowrap rounded-full border px-2.5 py-1 align-middle text-[10.5px] font-bold uppercase leading-[1.35] tracking-[0.09em] ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
