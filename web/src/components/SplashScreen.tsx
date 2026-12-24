import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';
import './brand-motion.css';

const MIN_HOLD_MS = 1650;
const MAX_WAIT_MS = 3000;
const EXIT_MS = 350;
const DARK_QUERY = '(prefers-color-scheme: dark)';

type Phase = 'visible' | 'exiting' | 'done';

function usePrefersDark() {
  const [dark, setDark] = useState(() => window.matchMedia(DARK_QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setDark(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return dark;
}

export function SplashScreen({ ready }: { ready: boolean }) {
  const dark = usePrefersDark();
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [phase, setPhase] = useState<Phase>('visible');

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), MIN_HOLD_MS);
    const maxTimer = window.setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    if (phase === 'visible' && minElapsed && (ready || timedOut)) setPhase('exiting');
  }, [phase, minElapsed, ready, timedOut]);

  useEffect(() => {
    if (phase !== 'exiting') return;
    const timer = window.setTimeout(() => setPhase('done'), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase === 'done') return null;

  const exiting = phase === 'exiting';

  return (
    <div
      role="status"
      aria-label="Loading PLAN-D"
      aria-busy={!exiting}
      className={`fixed inset-0 z-50 flex h-dvh w-screen items-center justify-center transition-opacity ease-out ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background: dark ? '#111112' : '#F7F7F5',
        transitionDuration: `${EXIT_MS}ms`,
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <div className="plan-d-splash-enter">
        <div className="plan-d-splash-breathe">
          <BrandMark variant={dark ? 'dark' : 'light'} />
        </div>
      </div>
    </div>
  );
}
