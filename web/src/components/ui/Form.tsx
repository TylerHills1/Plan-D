import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const LABEL_CLASS = 'flex flex-col gap-1.5 text-[13px] font-semibold text-ink';
const CONTROL_CLASS =
  'min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-base text-ink shadow-[inset_0_1px_2px_rgba(17,24,39,0.03)] outline-none transition placeholder:text-ink-muted/60 focus:border-primary focus:ring-4 focus:ring-primary/10';

export function Field({
  label,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={LABEL_CLASS}>
      <span>{label}</span>
      <input {...props} className={className ? `${CONTROL_CLASS} ${className}` : CONTROL_CLASS} />
    </label>
  );
}

export function Select({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className={LABEL_CLASS}>
      <span>{label}</span>
      <select {...props} className={CONTROL_CLASS}>
        {children}
      </select>
    </label>
  );
}

export function TextArea({ label, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className={LABEL_CLASS}>
      <span>{label}</span>
      <textarea {...props} className={`${CONTROL_CLASS} min-h-20 resize-y py-2.5`} />
    </label>
  );
}
