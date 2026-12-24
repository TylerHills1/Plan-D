import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-ink shadow-[0_1px_0_rgba(255,255,255,0.14)_inset,0_8px_18px_-12px_rgba(20,20,19,0.75)] hover:bg-primary/90 active:bg-primary/90',
  secondary: 'border border-border bg-surface text-ink shadow-card hover:border-ink/15 hover:bg-canvas',
  ghost: 'text-primary hover:bg-surface-muted',
  danger: 'text-danger hover:bg-danger-soft',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      {...props}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold tracking-[-0.01em] transition duration-150 disabled:pointer-events-none disabled:opacity-45 ${BUTTON_STYLES[variant]} ${className}`}
    />
  );
}
