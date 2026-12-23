import type { ReactNode } from 'react';

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/15 bg-danger-soft px-3 py-2 text-[13px] font-medium leading-relaxed text-danger"
    >
      {children}
    </p>
  );
}
