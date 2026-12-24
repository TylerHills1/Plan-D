import type { BookingType, BookingVisibility, MemberView } from '@plan-d/shared';

interface VisibilityPickerProps {
  bookingType: BookingType;
  value: BookingVisibility;
  onChange: (value: BookingVisibility) => void;
  members: MemberView[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
}

/** Stays and existing granular bookings get the full sharing scope. Other bookings get Private or Shared. */
export function VisibilityPicker({
  bookingType,
  value,
  onChange,
  members,
  selectedIds,
  onSelectedIdsChange,
}: VisibilityPickerProps) {
  const granular = bookingType === 'stay' || value === 'shared_current' || value === 'shared_selected';

  const options: { id: BookingVisibility; label: string }[] = granular
    ? [
        { id: 'private', label: 'Private to me' },
        { id: 'shared_all', label: 'Share with all' },
        { id: 'shared_current', label: 'Current members' },
        { id: 'shared_selected', label: 'Selected members' },
      ]
    : [
        { id: 'private', label: 'Private to me' },
        { id: 'shared_all', label: 'Shared' },
      ];

  function toggleMember(userId: string) {
    onSelectedIdsChange(
      selectedIds.includes(userId) ? selectedIds.filter((id) => id !== userId) : [...selectedIds, userId],
    );
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-2">
      <span className="text-sm font-medium">Who can see this?</span>
      <div role="radiogroup" aria-label="Who can see this" className="grid min-w-0 grid-cols-2 gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={value === option.id}
            onClick={() => onChange(option.id)}
            className={`min-h-11 min-w-0 break-words rounded-xl px-3 text-sm font-medium ring-1 transition ${
              value === option.id ? 'bg-accent text-white ring-accent' : 'bg-surface text-ink ring-line'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {value === 'shared_current' && (
        <p className="text-xs leading-relaxed text-muted">
          Members on the trip when you save. Anyone who joins later will not see it.
        </p>
      )}

      {value === 'shared_selected' && (
        <details className="rounded-xl ring-1 ring-line">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between px-3 text-sm font-medium">
            Members
            <span className="text-xs text-muted">{selectedIds.length} selected</span>
          </summary>
          <div className="max-h-56 overflow-y-auto border-t border-line px-1 py-1">
            {members.map((member) => (
              <label
                key={member.userId}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-canvas"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-accent"
                  checked={selectedIds.includes(member.userId)}
                  onChange={() => toggleMember(member.userId)}
                />
                {member.displayName}
              </label>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
