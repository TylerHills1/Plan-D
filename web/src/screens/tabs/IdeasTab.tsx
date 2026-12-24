import { useState } from 'react';
import { placeLabel, placeOptionLabel, type Role, type SuggestionStatus, type Threshold } from '@plan-d/shared';
import { api } from '../../api/endpoints';
import { Button, ErrorText } from '../../components/ui';
import { Money } from '../../components/Money';
import { STATUS_FILTERS, STATUS_LABEL } from '../../lib/suggestions';
import { useLoad } from '../../lib/useLoad';
import { SubmitSuggestionSheet } from './ideas/SubmitSuggestionSheet';
import { SuggestionDetailSheet } from './ideas/SuggestionDetailSheet';

interface IdeasTabProps {
  tripId: string;
  role: Role;
  threshold: Threshold;
  homeCurrency: string;
}

const selectClass =
  'min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary';

export function IdeasTab({ tripId, role, threshold, homeCurrency }: IdeasTabProps) {
  const [status, setStatus] = useState<SuggestionStatus | ''>('');
  const [destinationId, setDestinationId] = useState('');
  const [submitOpen, setSubmitOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const destinations = useLoad(() => api.listDestinations(tripId), tripId);
  const suggestions = useLoad(
    () => api.listSuggestions(tripId, { status: status || undefined, destinationId: destinationId || undefined }),
    `${tripId}|${status}|${destinationId}`,
  );

  const destinationName = (id: string | null) => {
    const destination = destinations.data?.find((d) => d.id === id);
    return destination ? placeLabel(destination.place).primary : null;
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Ideas</h2>
        <Button onClick={() => setSubmitOpen(true)}>Add idea</Button>
      </div>

      <div className="flex gap-2">
        <select
          aria-label="Filter by status"
          className={selectClass}
          value={status}
          onChange={(event) => setStatus(event.target.value as SuggestionStatus | '')}
        >
          <option value="">Status</option>
          {STATUS_FILTERS.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABEL[value]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by destination"
          className={selectClass}
          value={destinationId}
          onChange={(event) => setDestinationId(event.target.value)}
        >
          <option value="">Destination</option>
          {destinations.data?.map((destination) => (
            <option key={destination.id} value={destination.id}>
              {placeOptionLabel(destination.place)}
            </option>
          ))}
        </select>
      </div>

      {suggestions.error && <ErrorText>{suggestions.error}</ErrorText>}
      {suggestions.loading && !suggestions.data && <p className="text-sm text-ink-muted">Loading ideas…</p>}
      {suggestions.data?.length === 0 && (
        <p className="text-sm leading-relaxed text-ink-muted">
          No ideas here yet. Paste a link to something you’d like to do, stay at, or eat.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {suggestions.data?.map((item) => {
          const place = destinationName(item.destinationId);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setSelectedId(item.id)}
                className="flex w-full flex-col gap-2 rounded-2xl bg-surface p-4 text-left shadow-sm ring-1 ring-border transition hover:ring-primary"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-medium">{item.title}</span>
                  <span className="shrink-0 rounded-full bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink ring-1 ring-border">
                    {STATUS_LABEL[item.status]}
                  </span>
                </div>
                <p className="text-sm text-ink-muted">
                  {[item.categoryName, place].filter(Boolean).join(' · ')}
                </p>
                {item.price && (
                  <p className="text-sm font-medium">
                    <Money price={item.price} homeCurrency={homeCurrency} />
                  </p>
                )}
                <p className="text-xs text-ink-muted">
                  {item.tally.approvals} of {item.tally.required} approvals · {item.commentCount}{' '}
                  {item.commentCount === 1 ? 'comment' : 'comments'}
                </p>
              </button>
            </li>
          );
        })}
      </ul>

      {submitOpen && (
        <SubmitSuggestionSheet
          tripId={tripId}
          destinations={destinations.data ?? []}
          homeCurrency={homeCurrency}
          defaultDestinationId={destinationId || undefined}
          onClose={() => setSubmitOpen(false)}
          onSubmitted={suggestions.reload}
        />
      )}

      {selectedId && (
        <SuggestionDetailSheet
          tripId={tripId}
          suggestionId={selectedId}
          role={role}
          threshold={threshold}
          homeCurrency={homeCurrency}
          destinations={destinations.data ?? []}
          onClose={() => setSelectedId(null)}
          onChanged={suggestions.reload}
        />
      )}
    </div>
  );
}
