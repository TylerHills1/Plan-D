import { useState } from 'react';
import type { TripListItem } from '@plan-d/shared';
import { api } from '../api/endpoints';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { ROLE_LABEL, STATUS_LABEL, formatDates, groupTrips } from '../lib/trips';
import { useLoad } from '../lib/useLoad';
import { Button, ErrorText, Section } from '../components/ui';
import { CreateTripSheet } from './CreateTripSheet';
import { JoinLinkSheet } from './JoinLinkSheet';

export function HomeScreen() {
  const session = useSession();
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const trips = useLoad(() => (session ? api.listTrips() : Promise.resolve([])), session?.token ?? 'guest');
  const list = trips.data ?? [];
  const groups = groupTrips(list);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pt-10 pb-32">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">My trips</h1>
        {session && <p className="mt-1 text-sm text-ink-muted">Signed in as {session.displayName}</p>}
      </header>

      {trips.loading && <p className="text-sm text-ink-muted">Loading trips…</p>}
      {trips.error && <ErrorText>{trips.error}</ErrorText>}

      {!trips.loading && !trips.error && list.length === 0 && (
        <p className="text-sm leading-relaxed text-ink-muted">
          {session
            ? 'No trips yet. Start one, then share the invite link with your group.'
            : 'Open an invite link from your group to join a trip, or start your own.'}
        </p>
      )}

      <TripGroup title="Upcoming" trips={groups.upcoming} />
      <TripGroup title="Active" trips={groups.active} />
      <TripGroup title="Completed" trips={groups.completed} />

      <Button variant="ghost" onClick={() => setJoining(true)}>
        Join with invite link
      </Button>

      <div className="fixed inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-canvas via-canvas to-transparent px-5 pt-8 pb-6">
        <Button className="w-full max-w-md" onClick={() => setCreating(true)}>
          New trip
        </Button>
      </div>

      {creating && <CreateTripSheet onClose={() => setCreating(false)} />}
      {joining && <JoinLinkSheet onClose={() => setJoining(false)} />}
    </main>
  );
}

function TripGroup({ title, trips }: { title: string; trips: TripListItem[] }) {
  if (trips.length === 0) return null;
  return (
    <Section title={title}>
      <ul className="flex flex-col divide-y divide-border">
        {trips.map((trip) => (
          <li key={trip.id}>
            <button
              type="button"
              onClick={() => navigate(`/trips/${trip.id}`)}
              className="flex w-full flex-col gap-1 py-3 text-left"
            >
              <span className="font-medium">{trip.title}</span>
              <span className="text-sm text-ink-muted">
                {ROLE_LABEL[trip.role]} · {STATUS_LABEL[trip.status]} · {formatDates(trip.startDate, trip.endDate)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
