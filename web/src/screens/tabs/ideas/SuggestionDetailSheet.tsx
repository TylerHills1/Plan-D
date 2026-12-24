import { useState } from 'react';
import { isAgreedSuggestion, placeOptionLabel, type DestinationView, type Role, type SuggestionView, type Threshold, type VoteValue } from '@plan-d/shared';
import { api } from '../../../api/endpoints';
import { messageOf } from '../../../api/client';
import { Button, ErrorText, Sheet } from '../../../components/ui';
import { Money } from '../../../components/Money';
import { thresholdText } from '../../../lib/trips';
import { STATUS_LABEL, isOpen } from '../../../lib/suggestions';
import { useLoad } from '../../../lib/useLoad';
import { CommentsSection } from './CommentsSection';
import { ThresholdProgress } from './ThresholdProgress';

interface SuggestionDetailSheetProps {
  tripId: string;
  suggestionId: string;
  role: Role;
  threshold: Threshold;
  homeCurrency: string;
  destinations: DestinationView[];
  onClose: () => void;
  onChanged: () => void;
}

const STATUS_CLASS: Record<SuggestionView['status'], string> = {
  proposed: 'bg-canvas text-ink ring-border',
  discussing: 'bg-surface-muted text-primary ring-primary/30',
  approved: 'bg-primary text-primary-ink ring-primary',
  rejected: 'bg-danger/10 text-danger ring-danger/30',
  pre_agreed: 'bg-surface-muted text-primary ring-primary/30',
};

export function SuggestionDetailSheet({
  tripId,
  suggestionId,
  role,
  threshold,
  homeCurrency,
  destinations,
  onClose,
  onChanged,
}: SuggestionDetailSheetProps) {
  const view = useLoad(() => api.getSuggestion(tripId, suggestionId), suggestionId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planNote, setPlanNote] = useState<string | null>(null);
  const suggestion = view.data;
  const canModerate = role === 'owner' || role === 'admin';

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      view.reload();
      onChanged();
    } catch (err) {
      setError(messageOf(err));
      view.reload();
    } finally {
      setBusy(false);
    }
  }

  async function addToItinerary(visibility: 'shared' | 'private') {
    if (!suggestion) return;
    setBusy(true);
    setError(null);
    setPlanNote(null);
    try {
      await api.createItineraryItem(tripId, {
        visibility,
        suggestionId,
        kind: 'activity',
        title: suggestion.title,
        dayDate: null,
        startTime: null,
        endTime: null,
        notes: suggestion.description ? suggestion.description.slice(0, 2000) : null,
        sourceUrl: suggestion.sourceUrl,
        destinationId: suggestion.destinationId,
        placeId: suggestion.placeId,
      });
      setPlanNote(visibility === 'shared' ? 'Added to the shared plan.' : 'Added to your private plan.');
      view.reload();
      onChanged();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  const destinationName = destinations.find((d) => d.id === suggestion?.destinationId);

  return (
    <Sheet title={suggestion?.title ?? 'Idea'} onClose={onClose}>
      {!suggestion && view.loading && <p className="text-sm text-ink-muted">Loading…</p>}
      {!suggestion && view.error && <ErrorText>{view.error}</ErrorText>}

      {suggestion && (
        <div className="flex max-h-[70dvh] flex-col gap-6 overflow-y-auto pr-1">
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${STATUS_CLASS[suggestion.status]}`}>
                {STATUS_LABEL[suggestion.status]}
              </span>
              <span className="text-ink-muted">
                {suggestion.categoryName}
                {destinationName ? ` · ${placeOptionLabel(destinationName.place)}` : ''}
              </span>
            </div>
            <p className="text-ink-muted">
              Suggested by {suggestion.contributor.displayName}
              {suggestion.price && (
                <>
                  {' · '}
                  <Money price={suggestion.price} homeCurrency={homeCurrency} />
                </>
              )}
            </p>
            {suggestion.sourceUrl && (
              <a
                href={suggestion.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate font-medium text-primary"
              >
                Open link
              </a>
            )}
            {suggestion.description && <p className="whitespace-pre-wrap text-ink/90">{suggestion.description}</p>}
            {suggestion.decisionNote && (
              <p className="rounded-xl bg-canvas p-3 text-ink-muted">Note: {suggestion.decisionNote}</p>
            )}
          </div>

          <section className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Group vote</h3>
            <ThresholdProgress tally={suggestion.tally} approvalRuleText={thresholdText(threshold.type, threshold.value)} />

            {isOpen(suggestion.status) ? (
              <div className="grid grid-cols-2 gap-3">
                <VoteButton value="approve" current={suggestion.myVote} disabled={busy} onVote={(v) => run(() => api.castVote(tripId, suggestionId, v))} />
                <VoteButton value="reject" current={suggestion.myVote} disabled={busy} onVote={(v) => run(() => api.castVote(tripId, suggestionId, v))} />
              </div>
            ) : (
              <p className="text-sm text-ink-muted">This idea is decided, so votes are locked. Comments are still open.</p>
            )}

            {suggestion.votes.length > 0 && (
              <ul className="flex flex-col gap-1 text-sm">
                {suggestion.votes.map((vote) => (
                  <li key={vote.userId} className="flex justify-between gap-3">
                    <span>{vote.displayName}</span>
                    <span className="text-ink-muted">{vote.vote === 'approve' ? 'Approved' : 'Rejected'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {isOpen(suggestion.status) && (
            <section className="flex flex-col gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => run(() => api.preAgree(tripId, suggestionId))}>
                Pre-agree
              </Button>
              <p className="text-xs text-ink-muted">Pre-agreeing skips the vote. Anyone on the trip can do this.</p>
            </section>
          )}

          {canModerate && suggestion.status === 'proposed' && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => run(() => api.updateSuggestion(tripId, suggestionId, { status: 'discussing' }))}
            >
              Start discussion
            </Button>
          )}

          {isAgreedSuggestion(suggestion.status) && (
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Itinerary</h3>
              {canModerate && (
                <Button disabled={busy} onClick={() => void addToItinerary('shared')}>
                  Add to shared plan
                </Button>
              )}
              <Button variant="secondary" disabled={busy} onClick={() => void addToItinerary('private')}>
                Add to my private plan
              </Button>
              {planNote && <p className="text-sm text-ink-muted">{planNote}</p>}
            </section>
          )}

          {error && <ErrorText>{error}</ErrorText>}

          <section className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Comments</h3>
            <CommentsSection tripId={tripId} suggestionId={suggestionId} onPosted={() => { view.reload(); onChanged(); }} />
          </section>
        </div>
      )}
    </Sheet>
  );
}

function VoteButton({
  value,
  current,
  disabled,
  onVote,
}: {
  value: VoteValue;
  current: VoteValue | null;
  disabled: boolean;
  onVote: (vote: VoteValue) => void;
}) {
  const pressed = current === value;
  const label = value === 'approve' ? 'Approve' : 'Reject';
  return (
    <Button
      variant={pressed ? 'primary' : 'secondary'}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={() => onVote(value)}
    >
      {label}
    </Button>
  );
}
