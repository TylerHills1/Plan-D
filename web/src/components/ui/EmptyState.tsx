import type { ReactNode } from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center rounded-[22px] border border-dashed border-border bg-canvas/60 px-5 py-6 text-center ${className}`}
    >
      {icon && (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-highlight/15 bg-highlight/10 text-highlight">
          {icon}
        </span>
      )}
      <p className="text-sm font-bold tracking-[-0.01em] text-ink">{title}</p>
      {description && <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
