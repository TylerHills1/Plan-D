import { useState } from 'react';
import type { Actor, MemberView, Role } from '@plan-d/shared';
import { can } from '@plan-d/shared';
import { Shield, ShieldCheck, UserMinus, Users } from 'lucide-react';
import { api } from '../../api/endpoints';
import { messageOf } from '../../api/client';
import { ROLE_LABEL } from '../../lib/trips';
import { useLoad } from '../../lib/useLoad';
import { Badge, ErrorText, SettingsRow, type BadgeTone } from '../../components/ui';

const AVATAR_STYLES: Record<Role, string> = {
  owner: 'bg-primary text-primary-ink',
  admin: 'bg-highlight text-primary-ink',
  member: 'bg-[#6b7280] text-primary-ink',
};

const ROLE_TONES: Record<Role, BadgeTone> = {
  owner: 'forest',
  admin: 'terracotta',
  member: 'neutral',
};

const ICON_BUTTON =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-canvas hover:text-ink disabled:opacity-35';
const DANGER_BUTTON =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-danger-soft hover:text-danger disabled:opacity-35';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function MembersSection({
  tripId,
  actor,
  onChanged,
}: {
  tripId: string;
  actor: Actor;
  onChanged?: () => void;
}) {
  const members = useLoad(() => api.listMembers(tripId), tripId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      members.reload();
      onChanged?.();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  function remove(member: MemberView) {
    if (!window.confirm(`Remove ${member.displayName} from this trip?`)) return;
    void run(() => api.removeMember(tripId, member.userId));
  }

  return (
    <>
      {members.loading && !members.data && <SettingsRow icon={Users} tone="neutral" label="Loading members…" />}
      {members.error && (
        <div className="px-4 py-3">
          <ErrorText>{members.error}</ErrorText>
        </div>
      )}
      {error && (
        <div className="px-4 py-3">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      {members.data && members.data.length === 0 && (
        <SettingsRow icon={Users} tone="neutral" label="No members yet" />
      )}

      {members.data?.map((member) => {
        const isOwnerRow = member.role === 'owner';
        const canChangeRole = actor.role === 'owner' && !isOwnerRow;
        const canRemove = can(actor, 'member.remove', { targetRole: member.role });
        const roleAction = member.role === 'member' ? 'Make admin' : 'Remove admin';

        return (
          <SettingsRow
            key={member.userId}
            leading={
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold uppercase ${AVATAR_STYLES[member.role]}`}
              >
                {initials(member.displayName)}
              </span>
            }
            label={member.displayName}
            subtitle={member.userId === actor.userId ? 'You' : undefined}
            trailing={
              <span className="flex items-center gap-1">
                <Badge tone={ROLE_TONES[member.role]}>{ROLE_LABEL[member.role]}</Badge>
                {canChangeRole && (
                  <button
                    type="button"
                    aria-label={`${roleAction}: ${member.displayName}`}
                    title={roleAction}
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        api.changeRole(tripId, member.userId, member.role === 'member' ? 'admin' : 'member'),
                      )
                    }
                    className={ICON_BUTTON}
                  >
                    {member.role === 'member' ? (
                      <ShieldCheck size={17} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Shield size={17} strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                )}
                {canRemove && (
                  <button
                    type="button"
                    aria-label={`Remove ${member.displayName} from this trip`}
                    title="Remove from trip"
                    disabled={busy}
                    onClick={() => remove(member)}
                    className={DANGER_BUTTON}
                  >
                    <UserMinus size={17} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                )}
              </span>
            }
          />
        );
      })}
    </>
  );
}
