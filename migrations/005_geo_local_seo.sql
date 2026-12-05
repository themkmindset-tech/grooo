ALTER TABLE listings ADD COLUMN state TEXT;
ALTER TABLE listings ADD COLUMN city TEXT;
CREATE INDEX IF NOT EXISTS idx_listings_location ON listings (country, state, city);

CREATE TABLE seo_pages_v2 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug_path TEXT NOT NULL UNIQUE,
  page_type TEXT NOT NULL CHECK (page_type IN ('country', 'state', 'city', 'language', 'category', 'platform', 'intent')),
  country TEXT,
  state TEXT,
  city TEXT,
  language TEXT,
  category TEXT,
  platform TEXT,
  listing_type TEXT,
  primary_keyword TEXT NOT NULL,
  secondary_keywords TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  h1 TEXT NOT NULL,
  geo_answer TEXT NOT NULL DEFAULT '',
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

INSERT INTO seo_pages_v2 (
  id, slug_path, page_type, country, language, category, platform, listing_type,
  primary_keyword, secondary_keywords, seo_title, meta_description, h1, intro_copy,
  faq_json, min_listings_threshold, index_status, impressions, clicks, avg_position,
  created_at, updated_at
)
SELECT
  id, slug_path, page_type, country, language, category, platform, listing_type,
  primary_keyword, secondary_keywords, seo_title, meta_description, h1, intro_copy,
  faq_json, min_listings_threshold, index_status, impressions, clicks, avg_position,
  created_at, updated_at
FROM seo_pages;

DROP TABLE seo_pages;
ALTER TABLE seo_pages_v2 RENAME TO seo_pages;
CREATE INDEX IF NOT EXISTS idx_seo_pages_type_facets ON seo_pages (page_type, country, state, city, language, category, platform);

ALTER TABLE articles ADD COLUMN geo_answer TEXT NOT NULL DEFAULT '';
ALTER TABLE articles ADD COLUMN faq_json TEXT NOT NULL DEFAULT '[]';

CREATE TABLE IF NOT EXISTS content_topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_number INTEGER NOT NULL UNIQUE,
  cluster TEXT NOT NULL,
  title TEXT NOT NULL,
  primary_keyword TEXT NOT NULL,
  target_slug TEXT NOT NULL,
  intent_type TEXT NOT NULL DEFAULT 'guide' CHECK (intent_type IN ('guide', 'hub')),
  category TEXT,
  language TEXT,
  country TEXT DEFAULT 'India',
  state TEXT,
  city TEXT,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'drafted', 'published')),
  article_id INTEGER,
  seo_page_id INTEGER,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_content_topics_cluster_status ON content_topics (cluster, status);
