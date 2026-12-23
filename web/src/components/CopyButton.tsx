import { useState } from 'react';
import { Button } from './ui';

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.append(input);
    input.select();
    const ok = document.execCommand('copy');
    input.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Copies a confirmation code or link to the clipboard and confirms the action inline. */
export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    const ok = await copyText(value);
    setStatus(ok ? 'copied' : 'failed');
  }

  return (
    <Button
      variant="secondary"
      className="min-h-8 shrink-0 px-2.5 py-1 text-xs"
      onClick={() => void copy()}
      aria-label={`${label} ${value}`}
    >
      {status === 'copied' ? 'Copied' : status === 'failed' ? 'Select to copy' : label}
    </Button>
  );
}
