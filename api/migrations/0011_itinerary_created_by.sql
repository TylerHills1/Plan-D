-- Creator of each plan item. Shared items previously stored no creator (owner_id is NULL).
ALTER TABLE itinerary_items ADD COLUMN created_by TEXT REFERENCES users(id);

-- Private items already record their creator in owner_id.
UPDATE itinerary_items SET created_by = owner_id WHERE owner_id IS NOT NULL;
