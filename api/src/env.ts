import type { Actor } from '@plan-d/shared';

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  /** Private R2 bucket for booking .pdf and .eml files. Never publicly exposed. */
  BOOKING_FILES: R2Bucket;
  /** Identifies this app to Nominatim. Must include a contact address. */
  GEOCODE_USER_AGENT: string;
  /** Optional free upstream flight status JSON, with {flight} and {date} placeholders. Unset means no lookups. */
  FLIGHT_STATUS_URL?: string;
  /** Web Push VAPID public key (base64url). Public, so it lives in wrangler.toml vars. Empty disables push. */
  VAPID_PUBLIC_KEY?: string;
  /** Web Push VAPID private key (base64url). Set with `wrangler secret put`. Never commit it. */
  VAPID_PRIVATE_KEY?: string;
  /** Contact for push services, as mailto: or https:. */
  VAPID_SUBJECT?: string;
  /** Owner-only diagnostics secret. Set with `wrangler secret put ADMIN_SECRET`. Unset disables admin routes. */
  ADMIN_SECRET?: string;
}

/** Actor plus the admin flag. `revealFormerNames` is set only when a valid X-Admin-Secret is sent. */
export type ViewerActor = Actor & { revealFormerNames?: boolean };

export interface AppVariables {
  userId: string;
  actor: ViewerActor;
}

export type AppEnv = { Bindings: Env; Variables: AppVariables };
