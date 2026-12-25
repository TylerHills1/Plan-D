import { useState } from 'react';
import { inviteUrl } from '../lib/inviteLink';
import { Button, ErrorText } from './ui';

export function HomeScreenTip({ token }: { token: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteUrl(token));
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border p-4">
      <p className="text-sm leading-relaxed text-ink-muted">
        Tip: add PLAN-D to your Home Screen, open it, then paste this link under “Join with invite link” to sync
        your trip there. Safari and the Home Screen app don’t share data.
      </p>
      <Button variant="ghost" onClick={copy}>
        {status === 'copied' ? 'Copied' : 'Copy invite link for Home Screen app'}
      </Button>
      {status === 'failed' && <ErrorText>Couldn’t copy the link. Try again.</ErrorText>}
    </section>
  );
}
