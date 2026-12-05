ALTER TABLE listings ADD COLUMN join_clicks INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_listings_popularity ON listings (status, verified DESC, join_clicks DESC, last_checked_at DESC);
