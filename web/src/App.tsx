import { useRoute } from './lib/router';
import { useAppReady } from './lib/useAppReady';
import { SplashScreen } from './components/SplashScreen';
import { HomeScreen } from './screens/HomeScreen';
import { JoinScreen } from './screens/JoinScreen';
import { TripScreen } from './screens/TripScreen';

export function App() {
  const route = useRoute();
  const ready = useAppReady();

  return (
    <>
      <SplashScreen ready={ready} />
      {route.name === 'invite' && <JoinScreen token={route.token} />}
      {route.name === 'trip' && <TripScreen tripId={route.tripId} tab={route.tab} panel={route.panel} />}
      {route.name !== 'invite' && route.name !== 'trip' && <HomeScreen />}
    </>
  );
}
