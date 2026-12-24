import type { ReactNode } from 'react';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[22px] border border-border bg-surface p-5 shadow-card">
      <h2 className="mb-3.5 flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-muted">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-highlight/80" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}
