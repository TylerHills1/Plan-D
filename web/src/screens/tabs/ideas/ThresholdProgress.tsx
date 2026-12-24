import type { SuggestionTally } from '@plan-d/shared';

interface ThresholdProgressProps {
  tally: SuggestionTally;
  approvalRuleText: string;
}

export function ThresholdProgress({ tally, approvalRuleText }: ThresholdProgressProps) {
  const percent = tally.required > 0 ? Math.min(100, Math.round((tally.approvals / tally.required) * 100)) : 0;

  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">
          {tally.approvals} of {tally.required} approvals
        </span>
        <span className="text-ink-muted">
          {tally.rejects} {tally.rejects === 1 ? 'reject' : 'rejects'}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Approvals"
        aria-valuemin={0}
        aria-valuemax={tally.required}
        aria-valuenow={tally.approvals}
        className="h-2 overflow-hidden rounded-full bg-canvas ring-1 ring-border"
      >
        <div className="h-full bg-primary transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs text-ink-muted">Rule: {approvalRuleText} · {tally.eligible} people can vote</p>
    </div>
  );
}
