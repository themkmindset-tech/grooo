ALTER TABLE listings ADD COLUMN slug TEXT;
ALTER TABLE listings ADD COLUMN seo_title TEXT;
ALTER TABLE listings ADD COLUMN seo_description TEXT;
ALTER TABLE listings ADD COLUMN canonical_path TEXT;
ALTER TABLE listings ADD COLUMN index_status TEXT NOT NULL DEFAULT 'index';
ALTER TABLE listings ADD COLUMN quality_score INTEGER NOT NULL DEFAULT 80;
ALTER TABLE listings ADD COLUMN last_http_status INTEGER;
ALTER TABLE listings ADD COLUMN last_link_check_at TEXT;
ALTER TABLE listings ADD COLUMN rules_summary TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_listings_slug ON listings (slug);
CREATE INDEX IF NOT EXISTS idx_listings_index_status ON listings (status, index_status);

CREATE TABLE IF NOT EXISTS seo_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug_path TEXT NOT NULL UNIQUE,
  page_type TEXT NOT NULL CHECK (page_type IN ('country', 'language', 'category', 'platform', 'intent')),
  country TEXT,
  language TEXT,
  category TEXT,
  platform TEXT,
  listing_type TEXT,
  primary_keyword TEXT NOT NULL,
  secondary_keywords TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  h1 TEXT NOT NULL,
  intro_copy TEXT NOT NULL DEFAULT '',
  faq_json TEXT NOT NULL DEFAULT '[]',
  min_listings_threshold INTEGER NOT NULL DEFAULT 3,
  index_status TEXT NOT NULL DEFAULT 'auto' CHECK (index_status IN ('auto', 'index', 'noindex')),
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  avg_position REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_seo_pages_type_facets ON seo_pages (page_type, country, language, category, platform);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  seo_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  body_markdown TEXT NOT NULL,
  category TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT 'Editorial Team',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_articles_status_published ON articles (status, published_at DESC);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reviews_listing_status ON reviews (listing_id, status);

CREATE TABLE IF NOT EXISTS link_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL,
  http_status INTEGER,
  is_alive INTEGER NOT NULL DEFAULT 0 CHECK (is_alive IN (0, 1)),
  error_message TEXT,
  checked_at TEXT NOT NULL,
  FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_link_checks_listing_checked ON link_checks (listing_id, checked_at DESC);
