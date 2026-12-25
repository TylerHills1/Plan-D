import { useState, type FormEvent } from 'react';
import { parseInviteToken } from '../lib/inviteLink';
import { navigate } from '../lib/router';
import { Button, ErrorText, Field } from '../components/ui';

export function JoinLinkSheet({ onClose }: { onClose: () => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function pasteFromClipboard() {
    try {
      setValue(await navigator.clipboard.readText());
      setError(null);
    } catch {
      setError('Paste isn’t available here. Long-press the field to paste.');
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const token = parseInviteToken(value);
    if (!token) {
      setError('That doesn’t look like a PLAN-D invite link.');
      return;
    }
    onClose();
    navigate(`/invite/${token}`);
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end bg-black/40" onClick={onClose}>
      <form
        className="flex w-full flex-col gap-4 rounded-t-2xl bg-canvas p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <header>
          <h2 className="text-lg font-semibold">Join with invite link</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Paste the invite link you opened in Safari to bring that trip into this app.
          </p>
        </header>
        <Field
          label="Invite link"
          placeholder="https://…/invite/…"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoFocus
        />
        {error && <ErrorText>{error}</ErrorText>}
        <Button type="button" variant="ghost" onClick={pasteFromClipboard}>
          Paste from clipboard
        </Button>
        <Button type="submit" disabled={value.trim().length === 0}>
          Continue
        </Button>
      </form>
    </div>
  );
}
