import type { TripDetail } from '@plan-d/shared';
import { LoaderCircle } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { api } from '../api/endpoints';
import { navigate, type TabId, type TripPanel } from '../lib/router';
import { resolveHomeCurrency } from '../lib/currency';
import { useLoad } from '../lib/useLoad';
import { Button, ErrorText } from '../components/ui';
import { GroupTab } from './tabs/GroupTab';
import { IdeasTab } from './tabs/IdeasTab';
import { ItineraryTab } from './tabs/ItineraryTab';
import { BookingsTab } from './tabs/BookingsTab';
import { TripHeader } from './trip/TripHeader';
import { BottomNav } from './trip/BottomNav';

/** Loaded on demand so the map library stays out of the first load. */
const MapTab = lazy(() => import('./tabs/MapTab').then((module) => ({ default: module.MapTab })));

export function TripScreen({
  tripId,
  tab,
  panel,
}: {
  tripId: string;
  tab: TabId;
  panel?: TripPanel;
}) {
  const detail = useLoad<TripDetail>(() => api.getTrip(tripId), tripId);
  const members = useLoad(() => api.listMembers(tripId), tripId);

  if (!detail.data && detail.loading) {
    return (
      <main className="grid min-h-dvh place-items-center bg-canvas p-6">
        <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
          <LoaderCircle size={17} className="animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
          Loading trip…
        </p>
      </main>
    );
  }

  if (!detail.data) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
        <ErrorText>{detail.error ?? 'Trip not found'}</ErrorText>
        <Button variant="secondary" onClick={() => navigate('/')}>
          Back to my trips
        </Button>
      </main>
    );
  }

  const { trip, me } = detail.data;
  const homeCurrency = resolveHomeCurrency(me.homeCurrency);

  function handleTripChanged() {
    detail.reload();
    members.reload();
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-canvas">
      <TripHeader trip={trip} memberCount={members.data ? members.data.length : null} onBack={() => navigate('/')} />

      {tab === 'map' ? (
        <main className="relative min-h-0 flex-1">
          <Suspense fallback={<MapLoading />}>
            <MapTab tripId={tripId} trip={trip} homeCurrency={homeCurrency} />
          </Suspense>
        </main>
      ) : (
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-10 pt-5 sm:px-6">
            {tab === 'ideas' && (
              <IdeasTab
                tripId={tripId}
                role={me.role}
                threshold={trip.threshold}
                homeCurrency={homeCurrency}
              />
            )}
            {tab === 'itinerary' && (
              <ItineraryTab
                tripId={tripId}
                role={me.role}
                startDate={trip.startDate}
                endDate={trip.endDate}
              />
            )}
            {tab === 'bookings' && (
              <BookingsTab tripId={tripId} role={me.role} homeCurrency={homeCurrency} />
            )}
            {tab === 'group' && (
              <GroupTab
                tripId={tripId}
                detail={detail.data}
                homeCurrency={homeCurrency}
                focusSettings={panel === 'settings'}
                onChanged={handleTripChanged}
                onMembersChanged={members.reload}
              />
            )}
          </div>
        </main>
      )}

      <BottomNav tripId={tripId} activeTab={tab} />
    </div>
  );
}

function MapLoading() {
  return (
    <div className="grid h-full w-full place-items-center bg-[#e7ece8]">
      <span className="flex items-center gap-2 rounded-full border border-border bg-surface/90 px-4 py-2 text-sm font-medium text-ink-muted shadow-card backdrop-blur">
        <LoaderCircle size={16} className="animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        Loading map…
      </span>
    </div>
  );
}
