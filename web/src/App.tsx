import { useRoute } from './lib/router';
import { HomeScreen } from './screens/HomeScreen';
import { JoinScreen } from './screens/JoinScreen';
import { TripScreen } from './screens/TripScreen';

export function App() {
  const route = useRoute();

  if (route.name === 'invite') return <JoinScreen token={route.token} />;
  if (route.name === 'trip') return <TripScreen tripId={route.tripId} tab={route.tab} panel={route.panel} />;
  return <HomeScreen />;
}
