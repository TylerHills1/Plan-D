import { useState } from 'react';
import { Button } from '../../../components/ui';
import { parseFlightConfirmation, type ConfirmationDetails } from '../../../lib/flightConfirmation';

interface FlightPasteBoxProps {
  onFill: (details: ConfirmationDetails) => void;
}

/** Paste an airline email or SMS. Detection runs locally in the browser. */
export function FlightPasteBox({ onFill }: FlightPasteBoxProps) {
  const [text, setText] = useState('');
  const details = parseFlightConfirmation(text);
  const found: string[] = [];
  if (details.reference) found.push(`PNR ${details.reference}`);
  if (details.flightNumber) found.push(`${details.flightNumber} ${details.airlineName ?? ''}`.trim());
  if (details.departsAt) found.push(`departs ${details.departsAt.replace('T', ' ')}`);
  if (details.arrivesAt) found.push(`arrives ${details.arrivesAt.replace('T', ' ')}`);

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-2 rounded-xl bg-canvas p-3">
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
        <span>Paste flight confirmation text (optional)</span>
        <textarea
          rows={3}
          value={text}
          placeholder="Paste the airline email or SMS"
          onChange={(event) => setText(event.target.value)}
          className="w-full min-w-0 max-w-full rounded-xl border border-line bg-surface p-3 text-base font-normal text-ink outline-none focus:border-accent"
        />
      </label>
      {found.length > 0 && (
        <>
          <p className="text-xs text-muted">Found: {found.join(' · ')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              onFill(details);
              setText('');
            }}
          >
            Fill empty fields
          </Button>
        </>
      )}
    </div>
  );
}
