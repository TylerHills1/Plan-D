import { useState } from 'react';
import { markOnboardingSeen } from '../../lib/onboarding';
import { HomeTourStep } from './HomeTourStep';
import { WelcomeStep } from './WelcomeStep';
import './onboarding-motion.css';

const EXIT_MS = 350;

export function OnboardingFlow({ onFinish }: { onFinish: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [leaving, setLeaving] = useState(false);

  function finish() {
    if (leaving) return;
    markOnboardingSeen();
    setLeaving(true);
    window.setTimeout(onFinish, EXIT_MS);
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex flex-col items-center justify-center overflow-y-auto bg-[#F7F7F5] px-6 text-[#141413] transition-opacity ease-out dark:bg-[#111112] dark:text-[#F7F7F5] ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        transitionDuration: `${EXIT_MS}ms`,
        paddingTop: 'calc(env(safe-area-inset-top) + 1.5rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)',
      }}
    >
      <header className="absolute inset-x-0 top-0 grid grid-cols-3 items-center px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <span />
        <p className="text-center text-xs font-semibold tabular-nums tracking-wide text-[#141413]/50 dark:text-[#F7F7F5]/50">
          {step} / 2
        </p>
        {step === 1 && (
          <button
            type="button"
            onClick={finish}
            className="justify-self-end rounded-xl px-3 py-2 text-sm font-medium text-[#141413]/60 transition hover:bg-[#141413]/5 dark:text-[#F7F7F5]/60 dark:hover:bg-white/10"
          >
            Skip
          </button>
        )}
      </header>

      <div key={step} className="onboarding-rise-in w-full max-w-sm">
        {step === 1 ? (
          <WelcomeStep onSeeHow={() => setStep(2)} />
        ) : (
          <HomeTourStep onStart={finish} />
        )}
      </div>
    </div>
  );
}
