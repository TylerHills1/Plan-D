# Product & Design Brief — V1

**Status:** Initial product direction agreed  
**Product:** Universal collaborative travel planner  
**Initial test case:** Japan group trip  
**Platform:** Responsive web application / PWA  
**Primary objective:** Validate the core product with a real group of friends before expanding functionality.

---

# 1. Product vision

Build a universal travel-planning platform that makes organising trips with other people intuitive, visual and collaborative.

The product addresses a common problem: group travel planning happens across fragmented conversations, particularly messaging applications. Recommendations, accommodation options, booking details and important decisions become buried, duplicated or forgotten.

The product should bring everything together into one organised, interactive travel workspace.

**Core principle: Nothing useful should get lost in the group chat again.**

This is not intended to be another itinerary spreadsheet or generic trip-management dashboard.

It should be an experience-led, map-first travel planner that makes users excited about their trip while giving them the practical tools to organise it.

Japan will be the first real-world use case, but the underlying product must support travel anywhere in the world.

# 2. Product philosophy

The product should be:

- Visual and geographically engaging.
- Collaborative without becoming a social-media platform.
- Practical without feeling like administrative software.
- Flexible enough to accommodate different travel styles.
- Simple enough that someone can join and contribute without extensive onboarding.
- Structured enough that important information remains organised and accessible.

The map is the central interface, but the map is not the entire product.

The itinerary, suggestions, bookings, destinations and group information must all connect to the same underlying trip.

Avoid:
- Generic administrative dashboards.
- Spreadsheet-like interfaces.
- Childish cartoon or game aesthetics.
- Excessive navigation menus.
- Unnecessary gamification.
- Complicated onboarding.
- Features that add complexity without improving the travel experience.

# 3. Users and trip structure

The product is individual-first.

Every user has their own account or identity and can participate in multiple trips.

Users can:
- Create trips for themselves.
- Create trips with friends.
- Create trips on behalf of a group.
- Join trips created by someone else.
- Participate in multiple trips simultaneously.

The person who creates a trip becomes its initial owner.

The creator does not automatically become the decision-maker for the group.

## Separate trip workspaces

Different groups travelling to the same country or destination can have separate trip workspaces.

Example:
- Japan — Boys Trip.
- Japan — Personal Trip with Partner.

An individual can participate in both.

Their personal travel journey can connect the two trips, without forcing everyone into the same workspace.

## Shared and personal information

The system must distinguish between:

**Shared trip information**
- Destinations.
- Shared itinerary.
- Group accommodation.
- Shared transport.
- Group suggestions and decisions.
- Shared bookings, documents and costs.

**Personal information**
- Individual flights.
- Personal arrival and departure details.
- Private bookings.
- Individual activities.
- Private detours.
- Personal travel arrangements.

A member's personal information must not accidentally overwrite shared trip information.

## Reusable resources

Information about an actual place or service can be referenced across multiple trips.

For example, a hotel or restaurant can have reusable location information, while individual trips retain their own:
- Dates.
- Prices.
- Booking references.
- Group arrangements.
- Notes and decisions.

The system should support linking and unlinking resources without unnecessarily duplicating information.

# 4. Main application navigation

The proposed navigation hierarchy is:

**My Trips → Trip Workspace → Destination Experience**

## My Trips

The user's home screen.

It should display:
- Upcoming trips.
- Active trips.
- Completed trips.
- Invitations.
- Create trip action.
- Account and personal settings.

Users should be able to create a basic trip quickly without completing every detail first.

Initial trip creation should require only a trip name. Dates and destinations can be added immediately or later.

## Trip Workspace

The main environment for organising a trip.

The map is the default home screen.

Other major areas:
- Map overview.
- Destinations.
- Itinerary.
- Ideas.
- Bookings.
- Group.
- Trip information.

These should be accessible through simple navigation and contextual panels rather than excessive menus.

## Destination Experience

Selecting a destination opens a more detailed environment focused on that location.

It should provide:
- Detailed destination map.
- Explore and Navigation map modes.
- Accommodation.
- Activities.
- Food and entertainment.
- Transport.
- Destination itinerary.
- Destination-specific suggestions and information.

# 5. The evolving map experience

The map is one of the product's defining features.

It should visually represent the journey as it develops.

The map is not simply a static image or conventional navigation map.

It should be a geographically recognisable, stylised 3D environment.

## Visual direction

Primary direction: stylised 3D with elements of realistic geographical illustration.

Characteristics:
- Predominantly isometric perspective.
- Recognisable geography.
- Realistic proportions with restrained artistic stylisation.
- Terrain depth, mountains, rivers and coastlines.
- Buildings and landmarks that provide a sense of place.
- Appropriate lighting, shadows and atmospheric detail.
- Premium appearance without feeling childish or cartoonish.

The map should retain a consistent visual identity across different zoom levels.

Perspective and detail can adjust with zoom, but isometric presentation should remain the dominant direction.

## Progressive geographical coverage

The map should automatically adjust its geographical coverage as destinations are added.

Example:

**Stage 1 — Trip creation**

A trip is created for Japan.

The map initially displays Japan as a whole, with a country-level geographical view.

**Stage 2 — First destination**

Tokyo is added.

The map adjusts to show Tokyo and its surrounding region.

**Stage 3 — Additional destinations**

Hakuba is added.

The map expands its coverage to include Tokyo and Hakuba, showing their geographical relationship.

**Stage 4 — Destination exploration**

A user selects Hakuba.

The map transitions into a detailed local representation, showing mountains, accommodation, transport, restaurants and other points of interest.

The map should accommodate the whole trip rather than unnecessarily hiding destinations when another is selected.

## Progressive detail

The geographical representation should remain accurate and complete.

However, additional detail and interactive elements should progressively appear as users zoom in and develop their trip.

At country level, show geographical features and major destinations.

At regional level, show cities, towns, transport connections and important landmarks.

At destination level, show detailed local places and experiences.

## Two map modes

**Explore mode**

A visually engaging illustrated map designed for discovery.

Users can:
- Explore destinations.
- Discover places.
- View accommodation and activities.
- Select landmarks.
- Discover transport options.
- Save interesting locations as suggestions.

**Navigation mode**

A conventional geographical map designed for practical navigation.

Users can:
- View accurate roads and labels.
- Follow routes.
- View walking and transport directions.
- See pickup and drop-off points.
- Access travel times and connections.

Both modes must use the same underlying location and trip data.

Switching between them should not create separate versions of the trip.

## Map transitions

Selecting a destination from the overview should create a continuous transition into its detailed map.

The experience should feel like zooming into the actual geography rather than loading an unrelated screen.

## Animation

Animated journeys, moving transport, changing weather, seasonal effects and other environmental movement are future possibilities.

They are explicitly excluded from V1.

The architecture and visual system should not prevent their introduction later.

# 6. Trip destinations and organisation

Destinations provide the primary organisational structure for a trip.

The hierarchy is:

**Trip → Destination → Category → Suggestions / Plans**

A destination can contain:
- Accommodation.
- Transport.
- Activities.
- Food and drink.
- Entertainment.
- General information.

Categories should be configurable and reusable across different destinations and trip types.

They must not be hardcoded around Japan or winter travel.

## Example category templates

**Transport**
- Flights.
- Trains.
- Buses.
- Public transport.
- Car hire.
- Transfers.

**Accommodation**
- Hotels.
- Hostels.
- Airbnb.
- Ryokan.
- Other stays.

**Activities**
- Sightseeing.
- Attractions.
- Experiences.
- Day trips.
- Sports and recreation.

**Entertainment**
- Restaurants.
- Food.
- Drinks.
- Bars.
- Nightlife.
- Events.

**Other**
- Shopping.
- Travel tips.
- General ideas.
- Miscellaneous.

Categories should be manually selectable in V1. AI-assisted categorisation and extraction can be considered later.

# 7. Ideas and suggestions

This is a core V1 feature.

Users must be able to submit recommendations quickly without navigating complicated forms.

Examples include:
- Airbnb links.
- Booking.com links.
- Google Maps locations.
- Instagram and TikTok links.
- Photos and screenshots.
- Prices.
- Descriptions.
- Personal notes.

The submission process should be particularly simple.

For example, a user should be able to paste an accommodation link, select its destination and category, and submit it within seconds.

Each suggestion should retain:
- Contributor attribution.
- Original link.
- Supporting images.
- Description and notes.
- Price information where available.
- Discussion history.
- Voting history.
- Decision status.

## Suggestion lifecycle

Suggested workflow:

1. Proposed.
2. Discussion.
3. Voting.
4. Approved or rejected.
5. Added to the official itinerary where appropriate.

Users must also be able to record something as already agreed outside the app, bypassing the voting process.

Suggestions should not disappear once approved.

Their original discussion and decision history should remain accessible.

# 8. Group decisions and voting

Administrative authority and decision-making authority are separate.

Every trip member has equal voting rights, regardless of whether they are an administrator.

Approval thresholds should be configurable per trip.

Potential options:
- Unanimous agreement.
- Majority agreement.
- Fixed number of approvals, such as five out of six members.

The system should clearly display voting progress and the applicable approval threshold.

The group should be able to discuss and compare suggestions before making decisions.

Future functionality may include optional reapproval when significant changes are made to previously agreed arrangements.

# 9. Trip roles and permissions

The trip creator becomes the initial owner.

The owner is primarily the creator and administrator of the trip, not the person who controls group decisions.

## Owner

- Creates the trip.
- Can grant or revoke administrator access.
- Has the same administrative controls as other administrators.
- Is the only person who can close or complete the trip.

## Administrators

- Have the same administrative controls as the owner.
- Can manage members.
- Can manage trip settings.
- Can manage trip content.
- Can manage suggestions and itinerary arrangements.
- Can issue invitations if that permission is enabled.
- Cannot close or complete the trip.

Administrator status can be revoked without removing someone from the trip.

## Members

- Can submit suggestions.
- Can discuss suggestions.
- Can vote.
- Can participate in the trip.
- Can access shared information according to trip permissions.

More granular member permissions can be introduced later.

## Invitations

Two invitation types:

**General member invitation**
- Recipient joins as a standard member.

**Administrator invitation**
- Recipient joins with administrator privileges.

The owner can issue either invitation type.

# 10. Joining trips and identity

V1 should prioritise ease of use.

For the initial Japan group trip, a person should be able to:
1. Open an invitation link.
2. Enter their display name.
3. Join the trip.

No mandatory email, password or account registration for this initial guest experience.

The underlying system must still assign each participant a unique internal member identity.

Names alone must not be used as the identity or permission mechanism.

Guest identities should be associated with a secure guest session and invitation mechanism.

Future account registration and authentication should be capable of connecting to existing guest identities without redesigning the member model.

The owner should be able to choose invitation access settings in future versions, including:
- Link access.
- Account-required access.
- Owner approval before joining.

# 11. Itinerary

The itinerary is a first-class part of the product.

The primary structure is:

**Destination → Calendar Day → Chronological Activities**

The itinerary should be accessible directly from the trip workspace.

Each day should support:
- Date.
- Destination.
- Activities.
- Start and end times.
- Locations.
- Notes.
- Transport connections.
- Booking references.
- Relevant links.

Unscheduled activities and free time must be supported.

An activity does not necessarily need to have a fixed time.

## Map integration

Itinerary items should appear on the map automatically where applicable.

Selecting an itinerary item should allow users to access its location and relevant details.

Selecting a map location should also provide access to the relevant itinerary information.

## Personal and shared schedules

Members can have individual schedules alongside the shared itinerary.

For example:
- One member arrives a day later.
- Another leaves early.
- Someone takes a personal detour.
- Members split up and reunite later.

Personal activities must not automatically become shared activities.

# 12. Bookings and confirmed arrangements

Bookings should be connected to the relevant destination and itinerary item.

Examples:
- Flights.
- Accommodation.
- Train tickets.
- Transfers.
- Activities.
- Restaurant reservations.

Booking information may include:
- Provider.
- Booking reference.
- Dates and times.
- Price.
- Confirmation links.
- Supporting documents.
- Relevant notes.

Ideas, agreed plans and confirmed bookings must remain distinguishable.

An activity can be agreed without being booked.

A booking should not automatically be treated as a group-approved itinerary item unless the relevant group decision has been made.

# 13. Privacy and security

Security is a fundamental product requirement.

However, V1 should focus on sensible baseline protections rather than implementing every advanced privacy feature immediately.

## V1 requirements

- Trip information is private to authorised participants.
- No public trip pages or search indexing.
- Secure, unguessable invitation tokens.
- Ability to remove members.
- Revocable invitations.
- Basic server-side access controls.
- Protected guest sessions.
- Appropriate protection of personal information.

Permissions must be enforced by the backend, not simply by hiding interface elements.

## Future privacy features

The architecture should allow future implementation of:
- More granular access permissions.
- Advanced account authentication.
- More configurable invitation policies.
- Private activities.
- Selective information visibility.
- Detailed privacy controls.
- Advanced audit history.

## Location sharing

Exact location sharing is OFF by default.

It must never be enabled automatically or prompted during onboarding.

Future functionality should allow each user to independently control:
- Whether location sharing is enabled.
- Who can see their location.
- When location sharing is active.
- Whether their location is exact or approximate.

Potential precision settings:
- Exact location.
- Approximate location within 300 metres.
- Approximate location within 5 kilometres.

Potential audience settings:
- Everyone in the trip.
- Selected members.
- Specific individuals.

Potential timing settings:
- While using the app.
- Always while enabled.
- During selected hours.

Users must be able to stop sharing immediately.

No location history should be exposed to other members by default.

These advanced location features are excluded from V1.

# 14. Visual and interaction design

The application should feel:
- Premium.
- Modern.
- Playful but mature.
- Visually engaging.
- Practical.
- Intuitive.

It should not feel like a corporate dashboard or a childish game.

The map should provide the visual identity, while supporting panels and information cards should remain clean and readable.

## Responsive design

The product should be designed mobile-first.

Mobile:
- Map remains the primary experience.
- Contextual information appears in sliding panels.
- Navigation remains accessible without clutter.
- Important actions are easy to reach.

Desktop:
- Larger map presentation.
- Side panels for contextual information.
- More effective use of available screen space.
- Efficient group planning and comparison workflows.

The desktop and mobile experiences should share the same underlying product logic.

# 15. V1 scope

The initial version is a feasibility product for real-world testing with the creator's friends.

The objective is to validate whether the core experience genuinely improves group travel planning.

## Essential V1 functionality

1. Create and manage trips.
2. Invite participants through links.
3. Join using a display name.
4. Basic owner, admin and member roles.
5. Create and manage destinations.
6. Map-led trip overview.
7. Destination-level map experience.
8. Explore and Navigation map modes, subject to feasible implementation.
9. Destination categories.
10. Submit suggestions with links, images, prices and notes.
11. Discuss suggestions.
12. Vote on suggestions.
13. Configurable approval thresholds.
14. Record directly agreed suggestions.
15. Create and manage a shared itinerary.
16. View the itinerary chronologically.
17. Connect locations to itinerary items.
18. Record basic booking information.
19. Maintain personal travel details separately from shared trip information.
20. Basic member and invitation management.

## Explicitly deferred

- Advanced location sharing.
- Complex privacy configurations.
- Full account and identity management.
- AI-assisted categorisation.
- Automated extraction of booking information.
- Advanced analytics.
- Live transport tracking.
- Animated map environments.
- Complex expense management.
- Native iOS and Android applications.
- Shared trip photo memories (see V1.1 Roadmap).

These features should not be implemented merely because they are possible.

# 16. Technical design principles

The first release should be a responsive web application/PWA.

However, the product must be designed so a future standalone mobile application can use the same underlying backend and product logic.

The following principles should guide future technical decisions:

**Platform-independent core**

Trip data, permissions, business logic and workflows should not be tightly coupled to the web interface.

**API-first architecture**

The frontend should communicate with the backend through clear interfaces that a future mobile application can also use.

**Separation of concerns**

Map functionality, itinerary management, suggestions, bookings, membership and permissions should have clear boundaries.

**Maintainable code**

Avoid unnecessary abstractions, excessive dependencies and tightly coupled components.

**Scalable data relationships**

The data model should support:
- Multiple trips per user.
- Multiple users per trip.
- Shared and personal information.
- Reusable geographical resources.
- Trip-specific booking information.
- Configurable permissions.
- Destination and itinerary relationships.

**Security boundaries**

Access checks must be performed server-side.

**Future compatibility without overengineering**

Build what V1 needs, but make deliberate architectural choices that avoid unnecessary rewrites.

The web application and future native applications should be different interfaces to the same product, not separate implementations of its underlying logic.

# 17. Development philosophy

Development should be incremental and approval-driven.

The product should not be built all at once.

Before implementation:
- Review the proposed technical architecture.
- Establish the project structure.
- Define the data model.
- Establish development rules.
- Agree on the initial implementation stages.

Build and validate the core experience before adding secondary features.

Do not install packages, scaffold the application, modify the interface or begin implementation until explicitly approved.

All significant changes should be reviewed and tested.

---

# 18. Product success criteria

V1 should be considered successful if a real group can use it to organise a trip without relying on fragmented group-chat conversations as their primary planning system.

The key tests are:

- Can someone create a trip quickly?
- Can friends join without friction?
- Can the group build its trip geographically?
- Can suggestions be submitted and found again?
- Can the group compare and agree on options?
- Can agreed decisions become an organised itinerary?
- Can members access booking information easily?
- Can individual travel arrangements coexist with shared plans?
- Does the map make the experience more engaging and useful than a conventional itinerary?

The objective is not to launch a fully featured travel platform immediately.

It is to prove that the central experience is worth building further.

---

# V1.1 Roadmap: Shared Trip Photo Memories

Not in V1 scope. Planned after the V1 milestones (M4).

**Goal:** give the group one shared place for trip photos, so memories don't get lost in personal camera rolls or chat threads.

**Behaviour**
- Any trip member can upload photos to the trip's shared photo folder.
- Each photo can link to a **Destination** (for example, Nara), a **day** in the itinerary, or a **map location**.
- Members browse memories by place, by day, or on the map, during and after the trip.
- Photos are compressed on the phone before upload.
- Photo metadata (date and GPS) is read automatically and suggests a destination or day. The member confirms or changes the suggestion.
- The uploader, owner or admin can edit links and captions, or delete a photo.

**Privacy**
- Photos are visible to trip members only. No public pages.
- Raw GPS from photos is used only to suggest a link and is never stored or shown.

**Out of scope for V1.1**
- Private photos.
- Photo albums outside a trip.
- Video.

---

# Technical Architecture V1

**Status:** Draft for approval. No scaffolding, packages or UI until approved.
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
