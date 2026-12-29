import { useState } from 'react';
import {
  tripDateOrderError,
  type Role,
  type ThresholdType,
  type TripView,
} from '@plan-d/shared';
import { CalendarDays, Check, Shield, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '../../api/endpoints';
import { messageOf } from '../../api/client';
import { navigate } from '../../lib/router';
import { PushNotificationsRow } from '../../components/PushNotificationsRow';
import { DevPanel } from '../../components/DevPanel';
import { VersionFooter } from '../../components/VersionFooter';
import { useDevMode } from '../../lib/devMode';
import { ROLE_LABEL, STATUS_LABEL, formatDates, thresholdText } from '../../lib/trips';
import {
  Button,
  CollapsibleSettingsRow,
  ErrorText,
  Field,
  Select,
  SettingsGroup,
  SettingsRow,
} from '../../components/ui';

interface InfoTabProps {
  trip: TripView;
  role: Role;
  onChanged: () => void;
}

function thresholdSummary(type: ThresholdType, value?: number): string {
  if (type === 'unanimous') return 'Unanimous';
  if (type === 'majority') return 'Majority';
  const count = value ?? 1;
  return `${count} approval${count === 1 ? '' : 's'}`;
}

export function InfoTab({ trip, role, onChanged }: InfoTabProps) {
  const [busy, setBusy] = useState(false);
  const [datesError, setDatesError] = useState<string | null>(null);
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [ownerError, setOwnerError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(trip.startDate ?? '');
  const [endDate, setEndDate] = useState(trip.endDate ?? '');
  const [thresholdType, setThresholdType] = useState<ThresholdType>(trip.threshold.type);
  const [thresholdValue, setThresholdValue] = useState(String(trip.threshold.value ?? 2));
  const devUnlocked = useDevMode();

  const canManage = role === 'owner' || role === 'admin';
  const dateOrderError = tripDateOrderError(startDate || null, endDate || null);
  const datesChanged = (startDate || null) !== trip.startDate || (endDate || null) !== trip.endDate;
  const datesSummary = trip.startDate || trip.endDate ? formatDates(trip.startDate, trip.endDate) : 'Not set';

  const thresholdValueNumber = Number(thresholdValue);
  const thresholdValueValid =
    thresholdType !== 'fixed' || (Number.isInteger(thresholdValueNumber) && thresholdValueNumber >= 1);
  const thresholdRuleError =
    thresholdType === 'fixed' && !thresholdValueValid ? 'Enter at least 1 approval' : null;
  const thresholdChanged =
    thresholdType !== trip.threshold.type ||
    (thresholdType === 'fixed' && thresholdValueNumber !== trip.threshold.value);

  async function saveDates() {
    setBusy(true);
    setDatesError(null);
    try {
      await api.updateTrip(trip.id, { startDate: startDate || null, endDate: endDate || null });
      onChanged();
    } catch (err) {
      setDatesError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveThreshold() {
    if (thresholdRuleError) {
      setThresholdError(thresholdRuleError);
      return;
    }
    setBusy(true);
    setThresholdError(null);
    try {
      const threshold =
        thresholdType === 'fixed'
          ? { type: 'fixed' as const, value: thresholdValueNumber }
          : { type: thresholdType };
      await api.updateTrip(trip.id, { threshold });
      onChanged();
    } catch (err) {
      setThresholdError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function complete() {
    if (!window.confirm('Mark this trip as completed? New people won’t be able to join.')) return;
    setBusy(true);
    setOwnerError(null);
    try {
      await api.completeTrip(trip.id);
      onChanged();
    } catch (err) {
      setOwnerError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function deleteTrip() {
    if (!window.confirm(`Delete “${trip.title}” for everyone? All ideas, plans, bookings and members will be removed. This cannot be undone.`)) {
      return;
    }
    setBusy(true);
    setOwnerError(null);
    try {
      await api.deleteTrip(trip.id);
      navigate('/');
    } catch (err) {
      setOwnerError(messageOf(err));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <SettingsGroup title="Overview">
        <SettingsRow icon={Check} tone="sky" label="Status" value={STATUS_LABEL[trip.status]} />
        <SettingsRow icon={UserRound} tone="violet" label="Your role" value={ROLE_LABEL[role]} />
        {!canManage && (
          <SettingsRow
            icon={ShieldCheck}
            tone="amber"
            label="Approval threshold"
            value={thresholdSummary(trip.threshold.type, trip.threshold.value)}
            valueTitle={thresholdText(trip.threshold.type, trip.threshold.value)}
          />
        )}
      </SettingsGroup>

      <SettingsGroup title="Preferences">
        <PushNotificationsRow tripId={trip.id} />
      </SettingsGroup>

      {canManage && (
        <SettingsGroup title="Trip Configuration">
          <CollapsibleSettingsRow
            icon={CalendarDays}
            tone="terracotta"
            label="Trip Dates"
            value={datesSummary}
            valueTitle={datesSummary}
          >
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="relative block w-full min-w-0 max-w-full">
                  <Field
                    label="Starts"
                    type="date"
                    className={`block w-full min-w-0 max-w-full appearance-none min-h-[44px] text-base ${startDate ? 'text-ink' : 'text-transparent'}`}
                    value={startDate}
                    onChange={(event) => {
                      setStartDate(event.target.value);
                      setDatesError(null);
                    }}
                  />
                  {!startDate && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3.5 bottom-0 flex h-11 items-center text-sm text-ink-muted"
                    >
                      Start date
                    </span>
                  )}
                </div>
                <div className="relative block w-full min-w-0 max-w-full">
                  <Field
                    label="Ends"
                    type="date"
                    className={`block w-full min-w-0 max-w-full appearance-none min-h-[44px] text-base ${endDate ? 'text-ink' : 'text-transparent'}`}
                    value={endDate}
                    onChange={(event) => {
                      setEndDate(event.target.value);
                      setDatesError(null);
                    }}
                  />
                  {!endDate && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3.5 bottom-0 flex h-11 items-center text-sm text-ink-muted"
                    >
                      End date
                    </span>
                  )}
                </div>
              </div>
              {(dateOrderError || datesError) && <ErrorText>{dateOrderError ?? datesError}</ErrorText>}
              <div className="flex gap-2">
                <Button
                  onClick={() => void saveDates()}
                  disabled={busy || !datesChanged || Boolean(dateOrderError)}
                >
                  Save dates
                </Button>
                {(startDate || endDate) && (
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      setStartDate('');
                      setEndDate('');
                      setDatesError(null);
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CollapsibleSettingsRow>

          <CollapsibleSettingsRow
            icon={ShieldCheck}
            tone="amber"
            label="Approval Threshold"
            value={thresholdSummary(trip.threshold.type, trip.threshold.value)}
            valueTitle={thresholdText(trip.threshold.type, trip.threshold.value)}
          >
            <div className="flex flex-col gap-3">
              <Select
                label="Rule"
                value={thresholdType}
                onChange={(event) => {
                  setThresholdType(event.target.value as ThresholdType);
                  setThresholdError(null);
                }}
              >
                <option value="majority">Majority</option>
                <option value="unanimous">Unanimous</option>
                <option value="fixed">Fixed number</option>
              </Select>
              {thresholdType === 'fixed' && (
                <Field
                  label="Approvals needed"
                  type="number"
                  min={1}
                  step={1}
                  value={thresholdValue}
                  onChange={(event) => {
                    setThresholdValue(event.target.value);
                    setThresholdError(null);
                  }}
                />
              )}
              {(thresholdRuleError || thresholdError) && (
                <ErrorText>{thresholdRuleError ?? thresholdError}</ErrorText>
              )}
              <div className="flex gap-2">
                <Button
                  onClick={() => void saveThreshold()}
                  disabled={busy || !thresholdChanged || !thresholdValueValid}
                >
                  Save threshold
                </Button>
              </div>
            </div>
          </CollapsibleSettingsRow>
        </SettingsGroup>
      )}

      {role === 'owner' && (
        <SettingsGroup title="Owner / Danger Zone">
          <CollapsibleSettingsRow icon={Shield} tone="terracotta" label="Manage trip status & deletion">
            <div className="flex flex-col gap-4">
              {trip.status !== 'completed' && (
                <Button variant="secondary" onClick={complete} disabled={busy}>
                  Mark trip as completed
                </Button>
              )}
              <div
                className={`flex flex-col gap-2 ${
                  trip.status !== 'completed' ? 'border-t border-border pt-4' : ''
                }`}
              >
                <Button
                  variant="danger"
                  className="ring-1 ring-danger/40"
                  onClick={() => void deleteTrip()}
                  disabled={busy}
                >
                  Delete trip
                </Button>
              </div>
              {ownerError && <ErrorText>{ownerError}</ErrorText>}
            </div>
          </CollapsibleSettingsRow>
        </SettingsGroup>
      )}

      {devUnlocked && <DevPanel tripId={trip.id} />}

      <VersionFooter />
    </div>
  );
}
