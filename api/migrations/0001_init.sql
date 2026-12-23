-- 0001_init.sql: Plan'd V1 schema (concept/product-design-brief.md, Technical Architecture V1 §2)

CREATE TABLE users (
  id           TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  account_id   TEXT UNIQUE,              -- NULL for guests; set when accounts arrive
  created_at   TEXT NOT NULL
);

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

CREATE TABLE categories (
  id         TEXT PRIMARY KEY,
  trip_id    TEXT REFERENCES trips(id),  -- NULL = system default shared by all trips
  parent_id  TEXT REFERENCES categories(id),
  name       TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE places (
  id             TEXT PRIMARY KEY,
  level          TEXT NOT NULL CHECK (level IN ('country','region','city','venue')),
  name           TEXT NOT NULL,
  lat            REAL NOT NULL,
  lng            REAL NOT NULL,
  bbox           TEXT,                    -- JSON [west,south,east,north]
  address        TEXT,
  category_id    TEXT REFERENCES categories(id),
  provider_ref   TEXT UNIQUE,
  external_links TEXT NOT NULL DEFAULT '[]',  -- JSON [{ label, url }]
  created_by     TEXT REFERENCES users(id),
  created_at     TEXT NOT NULL
);

CREATE TABLE trip_members (
  trip_id            TEXT NOT NULL REFERENCES trips(id),
  user_id            TEXT NOT NULL REFERENCES users(id),
  role               TEXT NOT NULL CHECK (role IN ('owner','admin','member')),
  departure_place_id TEXT REFERENCES places(id),
  arrival_place_id   TEXT REFERENCES places(id),
  joined_at          TEXT NOT NULL,
  removed_at         TEXT,                -- soft remove; NULL = active
  PRIMARY KEY (trip_id, user_id)
);
CREATE INDEX idx_members_user ON trip_members(user_id);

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

CREATE TABLE destinations (
  id         TEXT PRIMARY KEY,
  trip_id    TEXT NOT NULL REFERENCES trips(id),
  place_id   TEXT NOT NULL REFERENCES places(id),
  sort_order INTEGER NOT NULL,
  arrive_on  TEXT,                       -- YYYY-MM-DD
  depart_on  TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (trip_id, place_id)
);
CREATE INDEX idx_destinations_trip ON destinations(trip_id, sort_order);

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
  image_urls     TEXT NOT NULL DEFAULT '[]',   -- JSON; external URLs only in V1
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

CREATE TABLE bookings (
  id                TEXT PRIMARY KEY,
  trip_id           TEXT NOT NULL REFERENCES trips(id),
  visibility        TEXT NOT NULL CHECK (visibility IN ('shared','private')),
  owner_id          TEXT REFERENCES users(id),     -- required when private
  booking_type      TEXT NOT NULL CHECK (booking_type IN
                    ('flight','train','bus','stay','activity','restaurant','transfer','other')),
  provider          TEXT,
  reference         TEXT,
  itinerary_item_id TEXT REFERENCES itinerary_items(id),
  suggestion_id     TEXT REFERENCES suggestions(id),
  destination_id    TEXT REFERENCES destinations(id),
  place_id          TEXT REFERENCES places(id),
  starts_at         TEXT,
  ends_at           TEXT,
  price_minor       INTEGER,
  currency          TEXT,
  confirmation_url  TEXT,
  document_url      TEXT,
  notes             TEXT,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  CHECK ((visibility = 'private') = (owner_id IS NOT NULL))
);
