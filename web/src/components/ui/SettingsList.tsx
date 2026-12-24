import { useId, useState, type ReactNode } from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react';

export type SettingsIconTone = 'forest' | 'terracotta' | 'amber' | 'sky' | 'violet' | 'neutral';

const ICON_TONES: Record<SettingsIconTone, string> = {
  forest: 'bg-primary text-primary-ink',
  terracotta: 'bg-highlight text-primary-ink',
  amber: 'bg-[#b86e0c] text-primary-ink',
  sky: 'bg-[#1f7a9c] text-primary-ink',
  violet: 'bg-[#6546a3] text-primary-ink',
  neutral: 'bg-[#6b7280] text-primary-ink',
};

function SettingsIcon({ icon: Icon, tone }: { icon: LucideIcon; tone: SettingsIconTone }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg p-1.5 ${ICON_TONES[tone]}`}
    >
      <Icon size={20} strokeWidth={1.9} />
    </span>
  );
}

export function SettingsGroup({
  title,
  footnote,
  children,
  className = '',
}: {
  title?: string;
  footnote?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      {title && (
        <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">{title}</h2>
      )}
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        {children}
      </div>
      {footnote && <p className="mt-2 px-1 text-xs leading-relaxed text-ink-muted">{footnote}</p>}
    </section>
  );
}

interface SettingsRowProps {
  icon?: LucideIcon;
  tone?: SettingsIconTone;
  leading?: ReactNode;
  label: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  valueTitle?: string;
  trailing?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  disabled?: boolean;
  className?: string;
}

export function SettingsRow({
  icon: Icon,
  tone = 'forest',
  leading,
  label,
  subtitle,
  value,
  valueTitle,
  trailing,
  onClick,
  chevron,
  disabled = false,
  className = '',
}: SettingsRowProps) {
  const interactive = onClick !== undefined;
  const showChevron = chevron ?? (interactive && trailing === undefined);
  const rowClass = `flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left ${className}`;

  const content = (
    <>
      {leading ??
        (Icon ? (
          <SettingsIcon icon={Icon} tone={tone} />
        ) : null)}

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink">
          {label}
        </span>
        {subtitle && <span className="mt-0.5 block text-xs leading-snug text-ink-muted">{subtitle}</span>}
      </span>

      {trailing !== undefined ? (
        <span className="flex shrink-0 items-center gap-2">{trailing}</span>
      ) : value !== undefined ? (
        <span
          title={valueTitle}
          className="tnum max-w-[48%] shrink-0 truncate text-right font-mono text-[13px] font-medium text-ink-muted"
        >
          {value}
        </span>
      ) : null}

      {showChevron && (
        <ChevronRight size={17} strokeWidth={1.75} className="shrink-0 text-ink-muted" aria-hidden="true" />
      )}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`${rowClass} transition active:bg-canvas disabled:pointer-events-none disabled:opacity-50`}
      >
        {content}
      </button>
    );
  }

  return <div className={rowClass}>{content}</div>;
}

export interface CollapsibleSettingsRowProps {
  icon?: LucideIcon;
  tone?: SettingsIconTone;
  leading?: ReactNode;
  label: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  valueTitle?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
  panelClassName?: string;
}

/** Settings row that toggles an inset panel beneath it. Collapsed by default. */
export function CollapsibleSettingsRow({
  icon: Icon,
  tone = 'forest',
  leading,
  label,
  subtitle,
  value,
  valueTitle,
  children,
  defaultOpen = false,
  open,
  onOpenChange,
  disabled = false,
  className = '',
  panelClassName = '',
}: CollapsibleSettingsRowProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const panelId = useId();
  const expanded = open ?? internalOpen;

  function toggle() {
    const next = !expanded;
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  }

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={toggle}
        disabled={disabled}
        className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition active:bg-canvas disabled:pointer-events-none disabled:opacity-50"
      >
        {leading ?? (Icon ? <SettingsIcon icon={Icon} tone={tone} /> : null)}

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink">
            {label}
          </span>
          {subtitle && <span className="mt-0.5 block text-xs leading-snug text-ink-muted">{subtitle}</span>}
        </span>

        {value !== undefined && (
          <span
            title={valueTitle}
            className="tnum max-w-[48%] shrink-0 truncate text-right font-mono text-[13px] font-medium text-ink-muted"
          >
            {value}
          </span>
        )}

        <span
          aria-hidden="true"
          className={`flex shrink-0 text-ink-muted transition-transform duration-200 ease-out ${
            expanded ? 'rotate-90' : ''
          }`}
        >
          <ChevronRight size={17} strokeWidth={1.75} />
        </span>
      </button>

      <div
        id={panelId}
        aria-hidden={!expanded}
        inert={!expanded}
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className="overflow-hidden">
          <div className={`border-t border-border bg-canvas/40 p-4 ${panelClassName}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export function PillSwitch({
  checked,
  onChange,
  label,
  disabled = false,
  className = '',
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ease-out disabled:opacity-50 ${
        checked ? 'bg-primary' : 'bg-ink-muted/30'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`block h-5 w-5 rounded-full bg-surface shadow-[0_1px_3px_rgba(17,24,39,0.28),0_1px_1px_rgba(17,24,39,0.12)] transition-transform duration-200 ease-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
