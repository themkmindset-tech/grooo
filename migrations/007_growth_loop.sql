ALTER TABLE listings ADD COLUMN bump_score INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_listings_growth_rank ON listings (status, verified DESC, bump_score DESC, join_clicks DESC, last_checked_at DESC);
