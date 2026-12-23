-- 0003_seed_categories.sql: system default categories (trip_id NULL), from concept/product-design-brief.md.
-- Country-neutral by design. Trips add their own categories via POST /trips/:tripId/categories.

INSERT INTO categories (id, trip_id, parent_id, name, sort_order) VALUES
  ('cat-transport',     NULL, NULL, 'Transport',     1),
  ('cat-accommodation', NULL, NULL, 'Accommodation', 2),
  ('cat-activities',    NULL, NULL, 'Activities',    3),
  ('cat-entertainment', NULL, NULL, 'Entertainment', 4),
  ('cat-other',         NULL, NULL, 'Other',         5);

INSERT INTO categories (id, trip_id, parent_id, name, sort_order) VALUES
  ('cat-transport-flights',           NULL, 'cat-transport', 'Flights',           1),
  ('cat-transport-trains',            NULL, 'cat-transport', 'Trains',            2),
  ('cat-transport-buses',             NULL, 'cat-transport', 'Buses',             3),
  ('cat-transport-public',            NULL, 'cat-transport', 'Public transport',  4),
  ('cat-transport-car-hire',          NULL, 'cat-transport', 'Car hire',          5),
  ('cat-transport-transfers',         NULL, 'cat-transport', 'Transfers',         6),

  ('cat-accommodation-hotel',         NULL, 'cat-accommodation', 'Hotel',               1),
  ('cat-accommodation-hostel',        NULL, 'cat-accommodation', 'Hostel',              2),
  ('cat-accommodation-rental',        NULL, 'cat-accommodation', 'Vacation Rental',     3),
  ('cat-accommodation-guesthouse',    NULL, 'cat-accommodation', 'Guesthouse / Lodge',  4),
  ('cat-accommodation-other',         NULL, 'cat-accommodation', 'Other Stay',          5),

  ('cat-activities-sightseeing',      NULL, 'cat-activities', 'Sightseeing',           1),
  ('cat-activities-attractions',      NULL, 'cat-activities', 'Attractions',           2),
  ('cat-activities-experiences',      NULL, 'cat-activities', 'Experiences',           3),
  ('cat-activities-day-trips',        NULL, 'cat-activities', 'Day trips',             4),
  ('cat-activities-sports',           NULL, 'cat-activities', 'Sports and recreation', 5),

  ('cat-entertainment-restaurants',   NULL, 'cat-entertainment', 'Restaurants', 1),
  ('cat-entertainment-food',          NULL, 'cat-entertainment', 'Food',        2),
  ('cat-entertainment-drinks',        NULL, 'cat-entertainment', 'Drinks',      3),
  ('cat-entertainment-bars',          NULL, 'cat-entertainment', 'Bars',        4),
  ('cat-entertainment-nightlife',     NULL, 'cat-entertainment', 'Nightlife',   5),
  ('cat-entertainment-events',        NULL, 'cat-entertainment', 'Events',      6),

  ('cat-other-shopping',              NULL, 'cat-other', 'Shopping',       1),
  ('cat-other-travel-tips',           NULL, 'cat-other', 'Travel tips',    2),
  ('cat-other-general-ideas',         NULL, 'cat-other', 'General ideas',  3),
  ('cat-other-misc',                  NULL, 'cat-other', 'Miscellaneous',  4);
