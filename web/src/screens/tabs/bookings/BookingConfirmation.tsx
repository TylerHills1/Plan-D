import { useState } from 'react';
import type { BookingView } from '@plan-d/shared';
import { messageOf } from '../../../api/client';
import { copyText } from '../../../components/CopyButton';
import { Button, ErrorText } from '../../../components/ui';
import { downloadBookingFile, openBookingPdf } from '../../../lib/bookingFile';

const COPIED_MS = 2000;

/** Readable confirmation text and the attached file. Renders nothing when the booking has neither. */
export function BookingConfirmation({ booking, className = '' }: { booking: BookingView; className?: string }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<'open' | 'download' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const text = booking.confirmationText;
  const fileName = booking.attachmentName;
  if (!text && !fileName) return null;

  function copy() {
    if (!text) return;
    void copyText(text).then((ok) => {
      if (!ok) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    });
  }

  async function run(kind: 'open' | 'download', action: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-label="Confirmation" className={`flex min-w-0 max-w-full flex-col gap-2 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-accent uppercase">Confirmation</h3>
        {text && (
          <Button variant="secondary" className="min-h-8 shrink-0 px-2.5 py-1 text-xs" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
      </div>

      {fileName && (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 rounded-xl bg-canvas px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-sm font-medium" title={fileName}>
            {fileName}
          </span>
          {booking.attachmentMime === 'application/pdf' && (
            <Button
              variant="secondary"
              className="min-h-8 shrink-0 px-2.5 py-1 text-xs"
              disabled={busy !== null}
              onClick={() => void run('open', () => openBookingPdf(booking.tripId, booking.id))}
            >
              {busy === 'open' ? 'Opening…' : 'View PDF'}
            </Button>
          )}
          <Button
            variant="ghost"
            className="min-h-8 shrink-0 px-2.5 py-1 text-xs"
            disabled={busy !== null}
            onClick={() => void run('download', () => downloadBookingFile(booking.tripId, booking.id, fileName))}
          >
            {busy === 'download' ? 'Downloading…' : 'Download'}
          </Button>
        </div>
      )}

      {text && (
        <div className="max-h-64 min-w-0 max-w-full overflow-y-auto overflow-x-hidden rounded-xl bg-canvas p-3 text-sm break-words whitespace-pre-wrap text-ink/90">
          {text}
        </div>
      )}

      {error && <ErrorText>{error}</ErrorText>}
    </section>
  );
}
