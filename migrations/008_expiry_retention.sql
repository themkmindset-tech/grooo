ALTER TABLE listings ADD COLUMN expires_at TEXT;

UPDATE listings
SET expires_at = strftime('%Y-%m-%dT%H:%M:%fZ', COALESCE(last_checked_at, created_at), '+180 days')
WHERE expires_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_expires_at ON listings (expires_at);
