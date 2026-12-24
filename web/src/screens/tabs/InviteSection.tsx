import { useState } from 'react';
import type { Actor, CreatedInvite, InviteView, Role } from '@plan-d/shared';
import { can } from '@plan-d/shared';
import { Check, Copy, Link2, Plus, ShieldCheck, Trash2, UserRound, X } from 'lucide-react';
import { api } from '../../api/endpoints';
import { messageOf } from '../../api/client';
import { useLoad } from '../../lib/useLoad';
import { Badge, BottomSheet, ErrorText, SettingsGroup, SettingsRow } from '../../components/ui';

const LINK_STORE_KEY = 'pland:invite-links';
const ICON_BUTTON =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-canvas hover:text-ink disabled:opacity-35';
const DANGER_BUTTON =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-danger-soft hover:text-danger disabled:opacity-35';

function readStoredLinks(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LINK_STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const links: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') links[key] = value;
    }
    return links;
  } catch {
    return {};
  }
}

function rememberInviteLink(inviteId: string, path: string): Record<string, string> {
  const next = { ...readStoredLinks(), [inviteId]: path };
  try {
    window.localStorage.setItem(LINK_STORE_KEY, JSON.stringify(next));
  } catch {
    // Copying the just-created link still works from component state.
  }
  return next;
}

function inviteUrl(path: string): string {
  return `${window.location.origin}${path}`;
}

function isActive(invite: InviteView): boolean {
  return !invite.revokedAt && (!invite.expiresAt || invite.expiresAt > new Date().toISOString());
}

function roleLabel(role: Role): string {
  return role === 'admin' ? 'Admin link' : 'Member link';
}

export function InviteSection({ tripId, actor }: { tripId: string; actor: Actor }) {
  const invites = useLoad(() => api.listInvites(tripId), tripId);
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const [knownLinks, setKnownLinks] = useState<Record<string, string>>(() => readStoredLinks());
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createInvite(role: 'member' | 'admin') {
    setRoleSheetOpen(false);
    setBusy(true);
    setError(null);
    try {
      const invite = await api.createInvite(tripId, role);
      setCreated(invite);
      setCopiedId(null);
      setKnownLinks(rememberInviteLink(invite.id, invite.path));
      invites.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function revokeInvite(invite: InviteView) {
    setBusy(true);
    setError(null);
    try {
      await api.revokeInvite(tripId, invite.id);
      if (created?.id === invite.id) setCreated(null);
      invites.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(inviteId: string, path: string) {
    setError(null);
    if (!navigator.clipboard) {
      setError('Copying is not available in this browser.');
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteUrl(path));
      setCopiedId(inviteId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === inviteId ? null : current));
      }, 1800);
    } catch {
      setError('Could not copy the link. Try again from a secure connection.');
    }
  }

  function handleCreateClick() {
    if (actor.role === 'owner') {
      setRoleSheetOpen(true);
      return;
    }
    void createInvite('member');
  }

  const list = invites.data ?? [];

  return (
    <>
      <SettingsRow
        icon={Plus}
        tone="forest"
        label="Create Invite Link"
        onClick={handleCreateClick}
        disabled={busy}
      />

      {created && (
        <div className="bg-surface-muted/60 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-primary">
                New {created.role === 'admin' ? 'admin' : 'member'} link
              </p>
              <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-ink/85">
                {inviteUrl(created.path)}
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Copy new invite link"
                title="Copy link"
                onClick={() => void copyLink(created.id, created.path)}
                className={ICON_BUTTON}
              >
                {copiedId === created.id ? (
                  <Check size={17} strokeWidth={1.75} className="text-primary" aria-hidden="true" />
                ) : (
                  <Copy size={17} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                aria-label="Dismiss new invite link"
                title="Dismiss"
                onClick={() => setCreated(null)}
                className={ICON_BUTTON}
              >
                <X size={17} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="px-4 py-3">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      {invites.error && (
        <div className="px-4 py-3">
          <ErrorText>{invites.error}</ErrorText>
        </div>
      )}

      {invites.loading && !invites.data && (
        <SettingsRow icon={Link2} tone="neutral" label="Loading invite links…" />
      )}
      {invites.data && list.length === 0 && (
        <SettingsRow icon={Link2} tone="neutral" label="No invite links yet" />
      )}

      {list.map((invite) => {
        const active = isActive(invite);
        const path = knownLinks[invite.id] ?? null;
        const status = invite.revokedAt ? 'Revoked' : active ? 'Active' : 'Expired';
        const label = roleLabel(invite.role);
        const canRevoke = active && can(actor, 'invite.revoke', { createdBy: invite.createdBy });

        return (
          <SettingsRow
            key={invite.id}
            icon={Link2}
            tone={invite.role === 'admin' ? 'terracotta' : 'sky'}
            label={label}
            subtitle={status}
            trailing={
              active ? (
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={path ? `Copy ${label.toLowerCase()}` : 'Copy unavailable on this device'}
                    title={path ? 'Copy link' : 'Only available on the device where it was created'}
                    disabled={!path}
                    onClick={() => {
                      if (path) void copyLink(invite.id, path);
                    }}
                    className={ICON_BUTTON}
                  >
                    {copiedId === invite.id ? (
                      <Check size={17} strokeWidth={1.75} className="text-primary" aria-hidden="true" />
                    ) : (
                      <Copy size={17} strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                  {canRevoke && (
                    <button
                      type="button"
                      aria-label={`Revoke ${label.toLowerCase()}`}
                      title="Revoke link"
                      disabled={busy}
                      onClick={() => void revokeInvite(invite)}
                      className={DANGER_BUTTON}
                    >
                      <Trash2 size={17} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  )}
                </span>
              ) : (
                <Badge tone="neutral">{status}</Badge>
              )
            }
          />
        );
      })}

      {roleSheetOpen && (
        <BottomSheet title="Create Invite Link" onClose={() => setRoleSheetOpen(false)}>
          <SettingsGroup>
            <SettingsRow
              icon={UserRound}
              tone="sky"
              label="Member link"
              onClick={() => void createInvite('member')}
            />
            <SettingsRow
              icon={ShieldCheck}
              tone="terracotta"
              label="Admin link"
              onClick={() => void createInvite('admin')}
            />
          </SettingsGroup>
        </BottomSheet>
      )}
    </>
  );
}
