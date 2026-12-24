import { useState, type FormEvent } from 'react';
import { api } from '../api/endpoints';
import { messageOf } from '../api/client';
import { setSession, useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { Button, ErrorText, Field } from '../components/ui';

export function JoinScreen({ token }: { token: string }) {
  const session = useSession();
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = !busy && (session !== null || displayName.trim().length > 0);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.joinTrip(token, session ? undefined : displayName.trim());
      if (res.session) setSession(res.session);
      navigate(`/trips/${res.trip.id}`);
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5">
      <header>
        <p className="text-sm font-medium text-ink-muted">You’re invited</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Join the trip</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {session
            ? `You’ll join as ${session.displayName}. Your other trips stay as they are.`
            : 'Enter your name so the group knows who you are. No account needed.'}
        </p>
      </header>

      <form className="flex flex-col gap-4" onSubmit={submit}>
        {!session && (
          <Field
            label="Your name"
            placeholder="How the group knows you"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={40}
            autoFocus
          />
        )}
        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" disabled={!canSubmit}>
          {busy ? 'Joining…' : 'Join trip'}
        </Button>
        <Button variant="ghost" onClick={() => navigate('/')}>
          Back to my trips
        </Button>
      </form>
    </main>
  );
}
