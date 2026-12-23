import { useEffect, useRef } from 'react';
import type { TripDetail } from '@plan-d/shared';
import { can } from '@plan-d/shared';
import { ArrowRightLeft, Map as MapIcon } from 'lucide-react';
import { InviteSection } from './InviteSection';
import { MembersSection } from './MembersSection';
import { TravelSection } from './TravelSection';
import { HomeCurrencySection } from './HomeCurrencySection';
import { InfoTab } from './InfoTab';
import { PillSwitch, SettingsGroup, SettingsRow } from '../../components/ui';
import { usePreferences } from '../../lib/preferences';

interface GroupTabProps {
  tripId: string;
  detail: TripDetail;
  homeCurrency: string;
  focusSettings?: boolean;
  onChanged: () => void;
  onMembersChanged?: () => void;
}

export function GroupTab({
  tripId,
  detail,
  homeCurrency,
  focusSettings = false,
  onChanged,
  onMembersChanged,
}: GroupTabProps) {
  const actor = { userId: detail.me.userId, tripId, role: detail.me.role };
  const settingsRef = useRef<HTMLDivElement>(null);
  const [preferences, updatePreferences] = usePreferences();

  useEffect(() => {
    if (focusSettings) settingsRef.current?.scrollIntoView({ block: 'start' });
  }, [focusSettings]);

  return (
    <div className="flex flex-col gap-7">
      <div>
        <h2 className="text-[22px] font-extrabold tracking-[-0.03em] text-ink">Trip</h2>
      </div>

      <SettingsGroup title="Your Preferences & Travel">
        <HomeCurrencySection
          explicitCurrency={detail.me.homeCurrency}
          effectiveCurrency={homeCurrency}
          onChanged={onChanged}
        />
        <SettingsRow
          icon={ArrowRightLeft}
          tone="sky"
          label="Show currency conversions"
          trailing={
            <PillSwitch
              label="Show currency conversions"
              checked={preferences.showCurrencyConversions}
              onChange={(checked) => updatePreferences({ showCurrencyConversions: checked })}
            />
          }
        />
        <SettingsRow
          icon={MapIcon}
          tone="forest"
          label="Default map to 3D Explore"
          trailing={
            <PillSwitch
              label="Default map to 3D Explore"
              checked={preferences.defaultMap3d}
              onChange={(checked) => updatePreferences({ defaultMap3d: checked })}
            />
          }
        />
        <TravelSection tripId={tripId} />
      </SettingsGroup>

      <SettingsGroup title="Members">
        <MembersSection tripId={tripId} actor={actor} onChanged={onMembersChanged} />
      </SettingsGroup>

      {can(actor, 'invite.create.member') && (
        <SettingsGroup title="Invite Links">
          <InviteSection tripId={tripId} actor={actor} />
        </SettingsGroup>
      )}

      <div id="trip-settings" ref={settingsRef} className="flex scroll-mt-4 flex-col gap-4">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-terracotta-ink">Group & trip</p>
          <h2 className="mt-1 text-xl font-bold tracking-[-0.025em] text-ink">Trip settings</h2>
        </div>
        <InfoTab trip={detail.trip} role={detail.me.role} onChanged={onChanged} />
      </div>
    </div>
  );
}
