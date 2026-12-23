# Technical Architecture V1

**Status:** Approved on 2026-12-18. M1 in progress.

**Approved decisions**
- O1: any member can mark a suggestion `pre_agreed`.
- O2–O5: as proposed.
- O6: `app/` is renamed `web/`.
- Schema addition: `trips.initial_bbox` (see §2.2).
**Source:** `product-design-brief.md` (V1 scope), `AGENTS.md` (rules).

---

## 0. Summary

- Monorepo (npm workspaces) with three packages: `web/`, `api/`, `packages/shared/`.
- Frontend: React + Vite + TypeScript + Tailwind PWA on Vercel.
- Backend: Cloudflare Workers + D1 (SQLite) + KV for guest sessions.
- Map: MapLibre GL JS, one map instance, two modes that share the same data.
- All permission checks run server-side in the Worker, using rules from `packages/shared`.
- Japan is the test case. Nothing in the schema or code is Japan-specific.

---

## 1. System Architecture & Folder Structure

```
plan'd/
  web/                      React + Vite + TS + Tailwind PWA (Vercel)
    src/
      features/             trips, map, suggestions, itinerary, bookings
      map/                  MapLibre wrapper, style, camera stages
      api/                  typed client using packages/shared contracts
      ui/                   shared UI primitives
  api/                      Cloudflare Worker (Hono router)
    src/
      routes/               one file per domain (trips, places, suggestions...)
      services/             orchestration: load actor, check permission, write
      db/                   D1 queries, batches
      auth/                 guest session (KV), invite token hashing
    migrations/             0001_init.sql, 0002_...
    wrangler.toml
  packages/shared/          platform-independent core
    src/
      types/                entities and enums
      schemas/              zod validation for every request body
      permissions/          can(actor, action, resource)
      approval/             vote tally and decision rules
      contracts/            request and response types per endpoint
```

**Dependency rules**
- `web` and `api` import from `packages/shared` only. They never import each other.
- `packages/shared` has no React, no Cloudflare and no DOM imports. It must run in Node for tests and in a future native app.
- Route handlers stay thin: parse with zod, load the actor, call a permission check, call a service.

**Tooling:** npm workspaces only. No Turborepo or other build orchestrators, to keep dependencies minimal.

---

## 2. Database Schema (D1 SQLite) & TypeScript Interfaces

**Conventions**
- IDs are `TEXT` ULIDs (sortable, unguessable enough for internal use).
- Timestamps are ISO 8601 UTC `TEXT`. Local times for activities are stored as ISO local date-times plus an IANA `tz`.
- Money is `INTEGER` minor units plus an ISO 4217 `currency`.
- `PRAGMA foreign_keys = ON` on every connection.
- Every trip-scoped table has `trip_id NOT NULL`. Global tables are `users`, `places` and system `categories` (`trip_id` NULL).

### 2.1 Identity: `users`, `trip_members`, invites and sessions

```sql
CREATE TABLE users (
  id           TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  account_id   TEXT UNIQUE,              -- NULL for guests; set when accounts arrive
  created_at   TEXT NOT NULL
);
```

**Upgrade path:** when accounts arrive, add an `accounts` table (email, provider, subject) and set `users.account_id`. Every foreign key already points at `users.id`, so nothing else changes.

```sql
CREATE TABLE trip_members (
  trip_id            TEXT NOT NULL REFERENCES trips(id),
  user_id            TEXT NOT NULL REFERENCES users(id),
  role               TEXT NOT NULL CHECK (role IN ('owner','admin','member')),
  departure_place_id TEXT REFERENCES places(id),   -- personal
  arrival_place_id   TEXT REFERENCES places(id),   -- personal
  joined_at          TEXT NOT NULL,
  removed_at         TEXT,                          -- soft remove; NULL = active
  PRIMARY KEY (trip_id, user_id)
);
CREATE INDEX idx_members_user ON trip_members(user_id);
```

```sql
CREATE TABLE trip_invites (
  id          TEXT PRIMARY KEY,
  trip_id     TEXT NOT NULL REFERENCES trips(id),
  token_hash  TEXT NOT NULL UNIQUE,      -- SHA-256 of the raw token; raw token only in the link
  role        TEXT NOT NULL CHECK (role IN ('member','admin')),
  created_by  TEXT NOT NULL REFERENCES users(id),
  expires_at  TEXT,
  revoked_at  TEXT,
  created_at  TEXT NOT NULL
);
```

**Guest sessions (KV, not D1):**
- Key: `session:<sha256(token)>`. Value: `{ userId }`. TTL: 90 days, refreshed on use.
- Invite tokens are 32 random bytes, base64url. Only the hash is stored.
- Join flow: hash the token, check the invite is valid (not revoked, not expired), create the user, insert `trip_members`, create the KV session, return the session token once.

### 2.2 `trips`

```sql
CREATE TABLE trips (
  id                       TEXT PRIMARY KEY,
  owner_id                 TEXT NOT NULL REFERENCES users(id),
  title                    TEXT NOT NULL,
  status                   TEXT NOT NULL DEFAULT 'planning'
                           CHECK (status IN ('planning','active','completed')),
  start_date               TEXT,         -- YYYY-MM-DD, optional
  end_date                 TEXT,
  initial_bbox             TEXT,         -- JSON [west,south,east,north]; frames Stage 1 before destinations exist
  approval_threshold_type  TEXT NOT NULL DEFAULT 'majority'
                           CHECK (approval_threshold_type IN ('unanimous','majority','fixed')),
  approval_threshold_value INTEGER,      -- approvals needed when type = 'fixed'
  created_at               TEXT NOT NULL,
  updated_at               TEXT NOT NULL,
  CHECK ((approval_threshold_type = 'fixed') = (approval_threshold_value IS NOT NULL))
);
```

Only the owner can set `status = 'completed'`.

### 2.3 `places` (global, reusable)

```sql
CREATE TABLE places (
  id            TEXT PRIMARY KEY,
  level         TEXT NOT NULL CHECK (level IN ('country','region','city','venue')),
  name          TEXT NOT NULL,
  lat           REAL NOT NULL,
  lng           REAL NOT NULL,
  bbox          TEXT,                    -- JSON [west,south,east,north]; used for camera stages
  address       TEXT,
  category_id   TEXT REFERENCES categories(id),
  provider_ref  TEXT UNIQUE,             -- external place ID, for de-duplication
  external_links TEXT NOT NULL DEFAULT '[]',  -- JSON [{ label, url }]
  created_by    TEXT REFERENCES users(id),
  created_at    TEXT NOT NULL
);
```

Places hold reusable facts only. Trip-specific data (dates, prices, bookings, decisions) lives on `destinations`, `suggestions`, `itinerary_items` and `bookings`. Linking a place to a trip never copies its core fields.

### 2.4 `categories` (configurable)

```sql
CREATE TABLE categories (
  id         TEXT PRIMARY KEY,
  trip_id    TEXT REFERENCES trips(id),  -- NULL = system default shared by all trips
  parent_id  TEXT REFERENCES categories(id),
  name       TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
```

System defaults are seeded from the brief: Transport, Accommodation, Activities, Entertainment and Other, each with children. Trips can add custom categories. The `trip_id` NULL case is the only exception to the `tripId` rule.

### 2.5 `destinations` (ordered trip stops)

```sql
CREATE TABLE destinations (
  id         TEXT PRIMARY KEY,
  trip_id    TEXT NOT NULL REFERENCES trips(id),
  place_id   TEXT NOT NULL REFERENCES places(id),   -- country, region, city or venue
  sort_order INTEGER NOT NULL,
  arrive_on  TEXT,                                  -- YYYY-MM-DD
  depart_on  TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (trip_id, place_id)
);
CREATE INDEX idx_destinations_trip ON destinations(trip_id, sort_order);
```

### 2.6 Suggestions, comments and votes

```sql
CREATE TABLE suggestions (
  id             TEXT PRIMARY KEY,
  trip_id        TEXT NOT NULL REFERENCES trips(id),
  contributor_id TEXT NOT NULL REFERENCES users(id),
  destination_id TEXT REFERENCES destinations(id),
  place_id       TEXT REFERENCES places(id),
  category_id    TEXT NOT NULL REFERENCES categories(id),
  title          TEXT NOT NULL,
  description    TEXT,
  source_url     TEXT,
  price_minor    INTEGER,
  currency       TEXT,
  image_urls     TEXT NOT NULL DEFAULT '[]',        -- JSON; external URLs only in V1
  status         TEXT NOT NULL DEFAULT 'proposed'
                 CHECK (status IN ('proposed','discussing','approved','rejected','pre_agreed')),
  decision_note  TEXT,
  decided_at     TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);
CREATE INDEX idx_suggestions_trip_status ON suggestions(trip_id, status);

CREATE TABLE suggestion_comments (
  id            TEXT PRIMARY KEY,
  trip_id       TEXT NOT NULL REFERENCES trips(id),
  suggestion_id TEXT NOT NULL REFERENCES suggestions(id),
  author_id     TEXT NOT NULL REFERENCES users(id),
  body          TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  created_at    TEXT NOT NULL
);

CREATE TABLE suggestion_votes (
  suggestion_id TEXT NOT NULL REFERENCES suggestions(id),
  trip_id       TEXT NOT NULL REFERENCES trips(id),
  user_id       TEXT NOT NULL REFERENCES users(id),
  vote          TEXT NOT NULL CHECK (vote IN ('approve','reject')),
  updated_at    TEXT NOT NULL,
  PRIMARY KEY (suggestion_id, user_id)
);
```

**Lifecycle**
- `proposed` → `discussing` (first comment, or an admin moves it).
- `discussing` → `approved` or `rejected` when the tally is decided.
- Any member can mark a suggestion `pre_agreed` directly, bypassing votes. See open decision O1.
- Decided suggestions never reopen. Changing the threshold does not reopen them.

**Vote tally (in `packages/shared/approval`)**
- `eligible` = active members (`removed_at IS NULL`).
- `required` = `unanimous`: eligible. `majority`: `floor(eligible / 2) + 1`. `fixed`: `min(value, eligible)`.
- Approved when `approvals >= required`. Rejected when `rejects > eligible - required`.
- After each vote, the Worker writes the vote and updates the status in one D1 batch, using `WHERE status IN ('proposed','discussing')`. Concurrent votes cannot double-decide.

### 2.7 `itinerary_items` (shared and private)

```sql
CREATE TABLE itinerary_items (
  id             TEXT PRIMARY KEY,
  trip_id        TEXT NOT NULL REFERENCES trips(id),
  visibility     TEXT NOT NULL CHECK (visibility IN ('shared','private')),
  owner_id       TEXT REFERENCES users(id),        -- required when private
  kind           TEXT NOT NULL CHECK (kind IN
                 ('activity','transport','stay','free_time','detour','arrival','departure')),
  title          TEXT NOT NULL,
  destination_id TEXT REFERENCES destinations(id),
  place_id       TEXT REFERENCES places(id),
  suggestion_id  TEXT REFERENCES suggestions(id), -- set only from approved or pre_agreed
  starts_at      TEXT,                             -- NULL = unscheduled
  ends_at        TEXT,
  tz             TEXT,                             -- IANA zone
  notes          TEXT,
  source_url     TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  CHECK ((visibility = 'private') = (owner_id IS NOT NULL))
);
CREATE INDEX idx_items_trip_vis ON itinerary_items(trip_id, visibility);
```

- Private items are never promoted to shared automatically.
- Shared items can be created from an approved suggestion. The link is kept in `suggestion_id`.

### 2.8 `bookings`

```sql
CREATE TABLE bookings (
  id               TEXT PRIMARY KEY,
  trip_id          TEXT NOT NULL REFERENCES trips(id),
  visibility       TEXT NOT NULL CHECK (visibility IN ('shared','private')),
  owner_id         TEXT REFERENCES users(id),      -- required when private
  booking_type     TEXT NOT NULL CHECK (booking_type IN
                   ('flight','train','bus','stay','activity','restaurant','transfer','other')),
  provider         TEXT,
  reference        TEXT,
  itinerary_item_id TEXT REFERENCES itinerary_items(id),
  suggestion_id    TEXT REFERENCES suggestions(id),
  destination_id   TEXT REFERENCES destinations(id),
  place_id         TEXT REFERENCES places(id),
  starts_at        TEXT,
  ends_at          TEXT,
  price_minor      INTEGER,
  currency         TEXT,
  confirmation_url TEXT,
  document_url     TEXT,
  notes            TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  CHECK ((visibility = 'private') = (owner_id IS NOT NULL))
);
```

A booking never changes a suggestion's status. An activity can be agreed without being booked, and a booking is not a group decision.

### 2.9 TypeScript interfaces (`packages/shared/src/types`)

```ts
export type Role = 'owner' | 'admin' | 'member';
export type Visibility = 'shared' | 'private';
export type SuggestionStatus = 'proposed' | 'discussing' | 'approved' | 'rejected' | 'pre_agreed';
export type ThresholdType = 'unanimous' | 'majority' | 'fixed';
export type VoteValue = 'approve' | 'reject';

export interface Threshold {
  type: ThresholdType;
  value?: number; // required when type === 'fixed'
}

export interface Trip {
  id: string;
  ownerId: string;
  title: string;
  status: 'planning' | 'active' | 'completed';
  startDate?: string;
  endDate?: string;
  threshold: Threshold;
}

export interface Suggestion {
  id: string;
  tripId: string;
  contributorId: string;
  destinationId?: string;
  placeId?: string;
  categoryId: string;
  title: string;
  description?: string;
  sourceUrl?: string;
  price?: { minor: number; currency: string };
  imageUrls: string[];
  status: SuggestionStatus;
  decisionNote?: string;
}

// Pure function: no D1 or React imports.
export function tally(
  eligible: number,
  threshold: Threshold,
  votes: VoteValue[],
): { approvals: number; rejects: number; required: number; decided: 'approved' | 'rejected' | null };
```

Every entity carries `tripId`, except `User`, `Place` and system `Category`.

---

## 3. API-First Contract (Cloudflare Workers)

**Base path:** `/api/v1`. JSON only. Errors are `{ "error": { "code", "message" } }`.
**Auth:** `Authorization: Bearer <guestSessionToken>`.

**Rules for every request**
1. Resolve the session in KV to a `userId`. Reject if missing or expired.
2. For any `/trips/:tripId/...` route, load the actor's `trip_members` row. Reject if the actor is not an active member.
3. Validate the body with zod from `packages/shared/schemas`.
4. Call `can(actor, action, resource)` from `packages/shared/permissions`.
5. Run the service. Filter private items by `owner_id = actor.userId` in the SQL query, not in the response.

The client never sends its own role. Hiding a button is not a permission check.

### 3.1 Endpoints

| Domain | Method and path | Who | Notes |
|---|---|---|---|
| Guest join | `POST /invites/:token/join` | Anyone with a valid link | Body `{ displayName }`. Rate-limited per IP. Returns session token and `tripId` |
| Session | `GET /me` | Any session | Current user and their trips |
| Trips | `POST /trips` | Any session | Body `{ title }`. Creator becomes owner |
| | `GET /trips` | Any session | Trips where the actor is an active member |
| | `GET /trips/:tripId` | Member | Trip plus threshold and status |
| | `PATCH /trips/:tripId` | Owner, admin | Title, dates, threshold |
| | `POST /trips/:tripId/complete` | Owner | Sets `status = completed` |
| Members | `GET /trips/:tripId/members` | Member | |
| | `PATCH /trips/:tripId/members/:userId` | Owner | Change role (grant or revoke admin) |
| | `DELETE /trips/:tripId/members/:userId` | Owner; admin for members only | Soft remove. Owner cannot be removed |
| | `PATCH /trips/:tripId/me` | Self | Personal departure and arrival places |
| Invites | `POST /trips/:tripId/invites` | Owner (admin role); owner and admin (member role) | Returns raw token once |
| | `DELETE /trips/:tripId/invites/:inviteId` | Issuer or owner | Revoke |
| Places | `GET /places?q=` | Any session | Search reusable places |
| | `POST /places` | Any session | Create place. Global, not trip-scoped |
| Destinations | `GET /trips/:tripId/destinations` | Member | Ordered |
| | `POST /trips/:tripId/destinations` | Owner, admin | |
| | `PATCH /trips/:tripId/destinations/:id` | Owner, admin | |
| | `DELETE /trips/:tripId/destinations/:id` | Owner, admin | Blocked if suggestions or items reference it, unless the caller confirms |
| | `PUT /trips/:tripId/destinations/order` | Owner, admin | Body is ordered IDs |
| Categories | `GET /categories?tripId=` | Member | System defaults plus trip custom |
| | `POST /trips/:tripId/categories` | Owner, admin | |
| Suggestions | `GET /trips/:tripId/suggestions?status=&destinationId=` | Member | |
| | `POST /trips/:tripId/suggestions` | Member | Starts as `proposed` |
| | `PATCH /trips/:tripId/suggestions/:id` | Contributor while `proposed`; admin | |
| | `DELETE /trips/:tripId/suggestions/:id` | Contributor while `proposed`; admin | |
| | `POST /trips/:tripId/suggestions/:id/pre-agree` | Member (see O1) | Sets `pre_agreed`, bypasses votes |
| Discussion | `GET /trips/:tripId/suggestions/:id/comments` | Member | |
| | `POST /trips/:tripId/suggestions/:id/comments` | Member | Moves `proposed` to `discussing` |
| Voting | `PUT /trips/:tripId/suggestions/:id/vote` | Member | Body `{ vote: 'approve' \| 'reject' }`. Can change until decided |
| Itinerary | `GET /trips/:tripId/itinerary?destinationId=` | Member | Shared items plus the actor's own private items |
| | `POST /trips/:tripId/itinerary` | Member (private); owner, admin (shared) | |
| | `PATCH /trips/:tripId/itinerary/:id` | Creator or owner; admin for shared | |
| | `DELETE /trips/:tripId/itinerary/:id` | Same as PATCH | |
| Bookings | `GET /trips/:tripId/bookings` | Member | Shared plus the actor's own private bookings |
| | `POST /trips/:tripId/bookings` | Member (private); owner, admin (shared) | |
| | `PATCH /trips/:tripId/bookings/:id` | Creator or owner; admin for shared | |
| | `DELETE /trips/:tripId/bookings/:id` | Same as PATCH | |

### 3.2 Permission matrix

| Action | Owner | Admin | Member |
|---|---|---|---|
| View shared trip data | ✓ | ✓ | ✓ |
| View own private items | ✓ | ✓ | ✓ |
| View someone else's private items | ✗ | ✗ | ✗ |
| Edit trip settings and threshold | ✓ | ✓ | ✗ |
| Manage destinations and shared itinerary | ✓ | ✓ | ✗ |
| Submit suggestions, comment, vote | ✓ | ✓ | ✓ |
| Edit or delete a suggestion | ✓ | ✓ | Own, while `proposed` |
| Mark `pre_agreed` | ✓ | ✓ | ✓ (O1) |
| Issue member invite | ✓ | ✓ | ✗ |
| Issue admin invite | ✓ | ✗ | ✗ |
| Grant or revoke admin | ✓ | ✗ | ✗ |
| Remove members | ✓ (anyone except owner) | ✓ (members only) | ✗ |
| Complete trip | ✓ | ✗ | ✗ |

**Private isolation:** private rows are filtered in SQL with `visibility = 'shared' OR owner_id = :actor`. Admins and the owner have no override for other members' private data.

### 3.3 Permission code location

`packages/shared/permissions` exports pure functions such as `can(actor, action, resource)`. The Worker loads `actor` from D1 on every request. Tests in `packages/shared` cover each row of the matrix.

---

## 4. MapLibre GL JS Strategy (Zero-Cost Tier)

**Principles**
- One map instance. Explore and Navigation are two layer and camera configurations on the same map, so no trip data is duplicated.
- All camera moves are client-side. No per-load API calls.
- Data comes from D1 as GeoJSON for destinations, itinerary and suggestions.

**Free data sources (verify terms and limits in M3 before committing)**
- Basemap vector tiles: a no-key, OpenStreetMap-based provider such as OpenFreeMap. OSM attribution is required.
- Terrain and hillshade: free DEM tiles (Terrarium format).
- 3D buildings: the building layer in the vector tiles, extruded with `fill-extrusion`.
- Do not depend on a paid key-based provider for V1.

### 4.1 Progressive camera stages

| Stage | Trigger | Camera |
|---|---|---|
| 1. Trip created | Trip has no destinations | `fitBounds` to the trip's start country `bbox`, pitch 0 |
| 2. First destination | One destination added | `flyTo` the destination `bbox`, pitch 35 |
| 3. Several destinations | Two or more destinations | `fitBounds` to the union of destination `bbox`es, with padding for markers |
| 4. Destination selected | User taps a destination | `flyTo` zoom 13–14, pitch 55, using the destination's `bbox` |

Transitions use `flyTo` or `easeTo` with a duration capped at about 1.5 seconds. The map never hides other destinations when one is selected.

### 4.2 Explore Mode vs Navigation Mode

| | Explore Mode | Navigation Mode |
|---|---|---|
| Pitch | 45–60° | 0° |
| Terrain | On (`setTerrain`), hillshade layer on | Off |
| Buildings | `fill-extrusion` from zoom 13 | Off |
| Labels | Destination names, landmarks | Roads, transit and place labels |
| Route overlay | None | Route line from the itinerary or a selected pair of stops |
| Style | Softly isometric, semi-realistic palette | Plain, legible palette |

**Switching modes:** call `setPitch`, `setTerrain` and `setLayoutProperty` on the same map. Do not call `setStyle`, which would reload the whole style and every source.

**Travel times and directions:**
- Navigation Mode links out to Google Maps and Apple Maps with origin and destination set. Those links need no key.
- In-app travel times need a routing service. Free routing at production scale is not available, so V1 uses deep links and manually entered transit times.

**Deferred:** animated journeys (plane, train, walking) and weather effects, per the brief.

---

## 5. Incremental V1 Implementation Phases

Each milestone ends with `npm run build` passing in both `web` and `api`, plus tests in `packages/shared`. No milestone starts without approval.

**M1: Foundation**
- npm workspaces: `web`, `api`, `packages/shared`.
- `packages/shared`: types, zod schemas, `can()` and `tally()`, with unit tests for every permission row and the vote rules.
- `api`: Worker with a health route and `migrations/0001_init.sql` applied locally to D1.
- `web`: Vite shell, Tailwind, PWA manifest.
- Done when both builds pass and the shared tests pass.

**M2: Trips, guest join and roles**
- Create a trip with only a title.
- Owner creates invite links. Friends join with a display name.
- KV session, member list, role changes, removals.
- Personal departure and arrival screen.
- My Trips list and a trip overview shell.
- Done when two browsers can join and role rules are enforced by API tests.

**M3: Map and destinations**
- MapLibre with the Explore and Navigation toggle on one map instance.
- Destination CRUD and ordering.
- Progressive camera stages (country, then region, then destination).
- Navigation deep links.
- Done when the Japan → Tokyo → Hakuba sequence works on a phone.

**M4: Suggestions, voting and itinerary**
- Categories and suggestion submission (links, images, prices, notes).
- Comments, votes, threshold tally and `pre_agreed`.
- Shared and private itinerary items, linked to approved suggestions.
- Bookings.
- Done when a suggestion goes through vote to approved to itinerary, and private items are isolated in API tests.
- If M4 is too large, split it into M4a (suggestions and voting) and M4b (itinerary and bookings).

**Reminder (after M4):** do a dedicated custom isometric map palette pass. M3 uses OpenFreeMap's default `liberty` style so camera stages, 3D terrain and Explore/Navigation modes can be validated first. The custom palette should be semi-realistic and softly isometric (see the map direction in `concept/product-design-brief.md`).

**M5 (V1.1): Shared Photo Memories**
- Depends on M4. Adds the `photo` permission actions to `packages/shared/permissions`.
- **Storage:** Cloudflare R2 (free tier: 10 GB storage, zero egress fees). Private bucket, no public access. Keys: `trips/<tripId>/photos/<photoId>.webp`.
- **Upload path:** photos go through the Worker, not presigned URLs. The Worker checks trip membership on every upload, list and download, then reads or writes R2 through its binding. Reject request bodies above 2 MB.
- **Client compression:** re-encode to WebP (canvas `toBlob`), long edge capped at 2048 px, quality tuned to about 250 KB per photo.
- **EXIF extraction:** read `DateTimeOriginal` and GPS on the client before compression, since re-encoding strips EXIF. Use a small EXIF reader (decide at M5 approval: `exifr` or a minimal in-house parser).
- **Privacy:** raw GPS is used only to suggest a destination or day, and is not stored. Map-location links use a point the member chooses, not the photo's EXIF coordinates.
- **`trip_photos` table** (migration `0002_trip_photos.sql`):

```sql
CREATE TABLE trip_photos (
  id             TEXT PRIMARY KEY,
  trip_id        TEXT NOT NULL REFERENCES trips(id),
  uploaded_by    TEXT NOT NULL REFERENCES users(id),
  r2_key         TEXT NOT NULL UNIQUE,
  mime           TEXT NOT NULL,
  bytes          INTEGER NOT NULL,
  width          INTEGER,
  height         INTEGER,
  caption        TEXT,
  taken_at       TEXT,                  -- ISO UTC from EXIF DateTimeOriginal
  day_date       TEXT,                  -- YYYY-MM-DD, links to an itinerary day
  destination_id TEXT REFERENCES destinations(id),
  place_id       TEXT REFERENCES places(id),
  lat            REAL,                  -- member-chosen map point, not EXIF
  lng            REAL,
  deleted_at     TEXT,                  -- soft delete
  created_at     TEXT NOT NULL
);
CREATE INDEX idx_photos_trip_day ON trip_photos(trip_id, day_date);
CREATE INDEX idx_photos_trip_dest ON trip_photos(trip_id, destination_id);
```

- **Links:** each photo may link to a destination, a day, a place or a map point. Links are optional. The UI nudges members to add one.
- **Permissions:** any member can upload and view. The uploader, owner or admin can edit links and captions or delete. Deleting is soft, and R2 objects are purged by a scheduled cleanup.
- **Endpoints:** `POST /trips/:tripId/photos`, `GET /trips/:tripId/photos?destinationId=&day=`, `GET /trips/:tripId/photos/:photoId/file`, `PATCH` and `DELETE /trips/:tripId/photos/:photoId`.
- **Done when:** a member uploads a photo, EXIF suggests the destination and day, the group can browse by destination, day or map, and a non-member gets a 404 for the file URL. API tests cover all of this.

---

## 6. Dependencies (proposed minimum)

| Package | Used in | Why |
|---|---|---|
| react, react-dom | web | UI |
| vite, typescript, tailwindcss | web | Build and styling |
| maplibre-gl | web | Map engine |
| vite-plugin-pwa | web | Manifest and service worker |
| hono | api | Small router that runs on Workers |
| wrangler | api | Cloudflare dev and deploy |
| zod | shared | Validation, shared by web and api |
| vitest | shared, api | Tests |

No ORM. Queries use D1 prepared statements.

---

## 7. Open Decisions

- **O1. Who can mark `pre_agreed`?** Proposed default: any member. Alternative: admins only.
- **O2. Admin-issued member invites.** Proposed default: owner and admins can issue member invites; only the owner issues admin invites.
- **O3. Session storage.** Proposed default: bearer token in `localStorage`. Cookies across Vercel and Workers domains are harder, and the risk is acceptable for a friends-only V1.
- **O4. Image uploads.** V1 uses external URLs only. Uploads would need Cloudflare R2 (free tier, but more setup). Defer unless you want it in V1.
- **O5. Basemap provider.** Confirm the free no-key provider in M3 before committing.
- **O6. Folder name.** `AGENTS.md` lists `app/`, but this document uses `web/`. On approval, I'll rename the layout in `AGENTS.md` to match.

---

## 8. V1.1 / Pass 2 Notes

### Map Interaction & Unified Journey Sheet (Pass 2)

- **Tap-again to overview:** Tapping a selected map pin or journey stop a second time unselects it and returns the camera to the full trip overview (`Stage 3`).
- **No standalone Destinations tab:** Keep stops exclusively inside the collapsible/peekable bottom sheet on the Map.

### Itinerary-Driven Location Hubs (Shibuya / Hakuba Cards) (Pass 2/3)

- **Auto-creating Location Hubs from Itinerary & Stays:** Users shouldn't have to manually create a destination before adding a plan. When an itinerary item or stay is added with a place (e.g., a hotel or activity in Shibuya or Hakuba), the system automatically resolves its area/suburb/town (using Nominatim's suburb/locality/city hierarchy) and links or creates a **Location Hub card** (e.g., **Shibuya**, **Hakuba**).
- **Hub Experience:** Tapping a Location Hub card (on the Map sheet or in the Plan tab) opens a unified area view showing all scheduled plans, agreed stays, and proposed ideas for that specific location—with a one-tap `+ Add idea` or `+ Add plan` button pre-scoped to that area, while keeping nearby POIs grouped cleanly without duplicate destination pins.

### V1.1 Roadmap Additions (Zero-Cost Compliant)

- **Animated Entry Flight Arc:** When opening a trip (if the user has set their personal departure and arrival airports), play a fast, skippable MapLibre great-circle arc animation with a plane marker flying from their home airport to their arrival airport before settling on the trip overview.
- **Structured Flight Details Card:** Extend personal/shared flight bookings with structured fields (airline, flight number, departure/arrival airports, terminal, local departure/arrival times), automatic duration/countdown calculation using airport timezones, and a zero-cost one-tap deep link to Google Flight Status.
