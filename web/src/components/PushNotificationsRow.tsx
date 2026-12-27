import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { messageOf } from '../api/client';
import { disablePush, enablePush, readPushState, type PushState } from '../lib/push';
import { PillSwitch, SettingsRow } from './ui';

const HINT: Partial<Record<PushState, string>> = {
  'needs-home-screen':
    'Add PLAN-D to your Home Screen and open it from there. Safari tabs on iPhone can’t receive notifications.',
  unsupported: 'This browser doesn’t support notifications for PLAN-D.',
  blocked: 'Notifications are blocked. Allow them in your device settings.',
};

const CAPTION: Partial<Record<PushState, string>> = {
  on: 'You’ll hear when someone adds a booking, stop or idea.',
  off: 'Get alerts when others add bookings, stops or ideas.',
};

export function PushNotificationsRow({ tripId }: { tripId: string }) {
  const [state, setState] = useState<PushState>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    readPushState(tripId)
      .then((next) => active && setState(next))
      .catch(() => active && setState('off'));
    return () => {
      active = false;
    };
  }, [tripId]);

  async function toggle(on: boolean) {
    setBusy(true);
    setError(null);
    try {
      if (on) await enablePush(tripId);
      else await disablePush(tripId);
      setState(on ? 'on' : 'off');
    } catch (err) {
      setError(messageOf(err));
      setState(await readPushState(tripId).catch((): PushState => 'off'));
    } finally {
      setBusy(false);
    }
  }

  const locked = state === 'loading' || state === 'unsupported' || state === 'needs-home-screen' || state === 'blocked';
  const subtitle = error ? (
    <span className="text-danger">{error}</span>
  ) : (
    HINT[state] ?? CAPTION[state]
  );

  return (
    <SettingsRow
      icon={Bell}
      tone="violet"
      label="Push notifications"
      subtitle={subtitle}
      trailing={
        <PillSwitch
          label="Push notifications"
          checked={state === 'on'}
          disabled={busy || locked}
          onChange={(next) => void toggle(next)}
        />
      }
    />
  );
}
