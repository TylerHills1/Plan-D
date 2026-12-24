import { Calendar, Lightbulb, Map, Ticket, Users, type LucideIcon } from 'lucide-react';
import { navigate, type TabId } from '../../lib/router';

const NAV_ITEMS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'map', label: 'Map', icon: Map },
  { id: 'itinerary', label: 'Calendar', icon: Calendar },
  { id: 'bookings', label: 'Bookings', icon: Ticket },
  { id: 'ideas', label: 'Ideas', icon: Lightbulb },
  { id: 'group', label: 'Trip', icon: Users },
];

export function BottomNav({ tripId, activeTab }: { tripId: string; activeTab: TabId }) {
  return (
    <nav
      aria-label="Trip sections"
      className="safe-bottom relative z-40 shrink-0 border-t border-border/80 bg-surface/90 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-[60px] w-full max-w-lg items-stretch justify-around px-2">
        {NAV_ITEMS.map((item) => {
          const active = item.id === activeTab;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(`/trips/${tripId}/${item.id}`)}
              className="group relative flex min-h-11 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5"
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active
                    ? 'bg-surface-muted text-primary'
                    : 'text-ink-muted group-hover:bg-ink/5 group-hover:text-ink'
                }`}
              >
                <Icon size={19} strokeWidth={active ? 2 : 1.75} aria-hidden="true" />
              </span>
              <span
                className={`whitespace-nowrap text-[11px] font-semibold leading-none tracking-[-0.005em] ${
                  active ? 'text-primary' : 'text-ink-muted'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
