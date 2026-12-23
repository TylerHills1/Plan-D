export type FlightStatus = 'scheduled' | 'on_time' | 'delayed' | 'in_air' | 'landed' | 'unknown';

export interface FlightStatusView {
  status: FlightStatus;
  delayMinutes?: number;
  terminal?: string;
  gate?: string;
  /** Local updated departure time, YYYY-MM-DDTHH:MM. */
  updatedDeparture?: string;
}
