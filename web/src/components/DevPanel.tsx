import { useEffect, useState } from 'react';
import type { PushTestResult } from '@plan-d/shared';
import { Bell, Smartphone, Wrench } from 'lucide-react';
import { api } from '../api/endpoints';
import { messageOf } from '../api/client';
import { lockDevMode } from '../lib/devMode';
import { isStandalone, readPushState, type PushState } from '../lib/push';
import { Button, ErrorText, SettingsGroup, SettingsRow } from './ui';

/** Rendered only when Dev Mode is unlocked. Server routes still enforce the secret on every call. */
export function DevPanel({ tripId }: { tripId: string }) {
  const [pushState, setPushState] = useState<PushState>('loading');
  const [results, setResults] = useState<PushTestResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    readPushState(tripId)
      .then((next) => active && setPushState(next))
      .catch(() => active && setPushState('off'));
    return () => {
      active = false;
    };
  }, [tripId]);

  async function sendTest() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.sendTestPush(tripId);
      setResults(res.results);
    } catch (err) {
      setResults(null);
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  const permission = 'Notification' in window ? Notification.permission : 'unsupported';

  return (
    <SettingsGroup title="Developer & Diagnostics">
      <SettingsRow
        icon={Smartphone}
        tone="neutral"
        label="Display mode"
        value={isStandalone() ? 'Home Screen' : 'Browser'}
      />
      <SettingsRow icon={Bell} tone="neutral" label="Notification permission" value={permission} />
      <SettingsRow icon={Wrench} tone="neutral" label="Push (this trip)" value={pushState} />
      <div className="flex flex-col gap-3 px-4 py-3">
        <Button variant="secondary" onClick={() => void sendTest()} disabled={busy}>
          {busy ? 'Sending…' : 'Send Test Notification'}
        </Button>
        {results &&
          (results.length === 0 ? (
            <p className="text-sm text-ink-muted">No subscribed devices for you in this trip.</p>
          ) : (
            <ul className="flex flex-col gap-1 font-mono text-xs text-ink/85">
              {results.map((result, index) => (
                <li key={`${result.endpointOrigin}-${index}`}>
                  {result.endpointOrigin} · HTTP {result.status}
                </li>
              ))}
            </ul>
          ))}
        {error && <ErrorText>{error}</ErrorText>}
        <Button variant="ghost" onClick={lockDevMode}>
          Hide Dev Mode
        </Button>
      </div>
    </SettingsGroup>
  );
}
