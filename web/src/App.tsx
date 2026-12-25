import { useState } from 'react';
import { useRoute } from './lib/router';
import { useAppReady } from './lib/useAppReady';
import { shouldShowOnboarding } from './lib/onboarding';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { HomeScreen } from './screens/HomeScreen';
import { JoinScreen } from './screens/JoinScreen';
import { TripScreen } from './screens/TripScreen';

export function App() {
  const route = useRoute();
  const ready = useAppReady();
  const [onboardingDue, setOnboardingDue] = useState(shouldShowOnboarding);

  const onHome = route.name !== 'invite' && route.name !== 'trip';
  const showOnboarding = route.name !== 'trip' && onboardingDue;

  return (
    <>
      <SplashScreen ready={ready} />
      {showOnboarding && <OnboardingFlow onFinish={() => setOnboardingDue(false)} />}
      {route.name === 'invite' && <JoinScreen token={route.token} />}
      {route.name === 'trip' && <TripScreen tripId={route.tripId} tab={route.tab} panel={route.panel} />}
      {onHome && !showOnboarding && (
        <div className="onboarding-fade-in">
          <HomeScreen />
        </div>
      )}
    </>
  );
}
