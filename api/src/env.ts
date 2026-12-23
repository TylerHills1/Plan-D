import type { Actor } from '@plan-d/shared';

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  /** Identifies this app to Nominatim. Must include a contact address. */
  GEOCODE_USER_AGENT: string;
  /** Optional free upstream flight status JSON, with {flight} and {date} placeholders. Unset means no lookups. */
  FLIGHT_STATUS_URL?: string;
}

export interface AppVariables {
  userId: string;
  actor: Actor;
}

export type AppEnv = { Bindings: Env; Variables: AppVariables };
