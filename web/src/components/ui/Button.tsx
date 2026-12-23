import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-white shadow-[0_1px_0_rgba(255,255,255,0.14)_inset,0_8px_18px_-12px_rgba(22,58,46,0.75)] hover:bg-accent-strong active:bg-accent-strong',
  secondary: 'border border-line bg-surface text-ink shadow-card hover:border-ink/15 hover:bg-canvas',
  ghost: 'text-accent hover:bg-accent-soft',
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
