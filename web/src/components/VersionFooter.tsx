import { useRef } from 'react';
import { messageOf } from '../api/client';
import { APP_VERSION } from '../lib/appVersion';
import { isDevUnlocked, unlockDevMode } from '../lib/devMode';

const TAPS_TO_UNLOCK = 7;
const TAP_WINDOW_MS = 3000;

/** Seven quick taps prompt for the developer secret. Nothing visible changes for other users. */
export function VersionFooter() {
  const taps = useRef({ count: 0, last: 0 });

  function onTap() {
    if (isDevUnlocked()) return;
    const now = Date.now();
    const state = taps.current;
    state.count = now - state.last > TAP_WINDOW_MS ? 1 : state.count + 1;
    state.last = now;
    if (state.count < TAPS_TO_UNLOCK) return;
    state.count = 0;

    const secret = window.prompt('Developer secret');
    if (!secret?.trim()) return;
    unlockDevMode(secret.trim()).catch((err) => window.alert(messageOf(err)));
  }

  return (
    <button type="button" onClick={onTap} className="mx-auto block select-none py-4 text-xs text-ink-muted/70">
      PLAN-D v{APP_VERSION}
    </button>
  );
}
