'use strict';

function slugify(input) {
  const raw = String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return raw || 'community';
}

function buildListingSlug(title, id) {
  const base = slugify(title).slice(0, 72).replace(/-+$/g, '');
  return `${base}-${id}`;
}

function buildListingCanonicalPath(slug) {
  return `/group/${slug}/`;
}

function computeListingQualityScore(listing) {
  let score = 50;
  if (listing.verified) score += 20;
  if (listing.description && listing.description.length >= 60) score += 15;
  if (listing.title && listing.title.length >= 8) score += 5;
  if (listing.country && listing.country !== 'Global') score += 5;
  if (listing.language) score += 5;
  if (listing.report_count > 0) score -= Math.min(40, listing.report_count * 15);
  return Math.max(0, Math.min(100, score));
}

function backfillListingSlugs(db) {
  const missing = db.prepare('SELECT * FROM listings WHERE slug IS NULL OR canonical_path IS NULL').all();
  if (missing.length === 0) return 0;

  const updateStmt = db.prepare(
    'UPDATE listings SET slug = ?, canonical_path = ?, seo_title = ?, seo_description = ?, quality_score = ? WHERE id = ?'
  );

  db.exec('BEGIN;');
  try {
    for (const row of missing) {
      const slug = buildListingSlug(row.title, row.id);
      const canonicalPath = buildListingCanonicalPath(slug);
      const seoTitle = row.seo_title || `${row.title} — ${row.platform} ${row.type} Link | Join Group Link`;
      const seoDesc =
        row.seo_description ||
        `${row.description} Join this ${row.language} ${row.platform} ${row.type.toLowerCase()} in ${row.category} (${row.country}).`.slice(
          0,
          155
        );
      const score = computeListingQualityScore(row);
      updateStmt.run(slug, canonicalPath, seoTitle, seoDesc, score, row.id);
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  return missing.length;
}

const INITIAL_SEO_PAGES = [
  {
    slug_path: '/india/',
    page_type: 'country',
    country: 'India',
    language: null,
    category: null,
    platform: null,
    listing_type: null,
    primary_keyword: 'India WhatsApp group links',
    secondary_keywords: 'India Telegram channels, India Arattai groups, active Indian communities',
    seo_title: 'Active India Groups & Channels Directory — Join Group Link',
    meta_description: 'Browse verified WhatsApp, Arattai, Telegram, and Discord communities across India for jobs, tech, UPSC study, and startups.',
    h1: 'Verified Groups & Channels in India',
    intro_copy: 'Explore active Indian communities across English, Tamil, Hindi, and regional languages. Every public listing is checked for active invite links and privacy clarity.',
    faq_json: JSON.stringify([
      {
        q: 'Are Indian WhatsApp and Arattai group links free to join?',
        a: 'Yes. All public directory listings are free to browse and join with no account required.'
      },
      {
        q: 'How can I protect my phone number when joining Indian groups?',
        a: 'Channels on WhatsApp, Arattai, and Telegram keep your phone number hidden. Standard groups may display your number to other members.'
      }
    ]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/india/tamil/',
    page_type: 'language',
    country: 'India',
    language: 'Tamil',
    category: null,
    platform: null,
    listing_type: null,
    primary_keyword: 'Tamil WhatsApp group links',
    secondary_keywords: 'Tamil Arattai groups, Chennai tech groups, Tamil study groups',
    seo_title: 'Tamil Groups & Channels Links (WhatsApp, Arattai, Telegram)',
    meta_description: 'Find active Tamil WhatsApp, Arattai, and Telegram communities for jobs, tech developers, education, and regional updates.',
    h1: 'Tamil Communities & Group Links',
    intro_copy: 'Discover active Tamil-speaking groups and broadcast channels across India and the global Tamil diaspora.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/india/hindi/',
    page_type: 'language',
    country: 'India',
    language: 'Hindi',
    category: null,
    platform: null,
    listing_type: null,
    primary_keyword: 'Hindi WhatsApp group links',
    secondary_keywords: 'Hindi study groups, UPSC WhatsApp groups, Hindi Telegram channels',
    seo_title: 'Hindi Groups & Channels Directory — Study, Jobs & News',
    meta_description: 'Join verified Hindi WhatsApp groups and Telegram channels for competitive exam prep, jobs, and daily current affairs.',
    h1: 'Hindi Groups & Channels Directory',
    intro_copy: 'Curated Hindi communities for UPSC preparation, career alerts, and peer learning.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/india/tamil/jobs/',
    page_type: 'category',
    country: 'India',
    language: 'Tamil',
    category: 'Jobs & Hiring',
    platform: null,
    listing_type: null,
    primary_keyword: 'Tamil jobs WhatsApp group links',
    secondary_keywords: 'Chennai IT jobs WhatsApp group, Tamil Nadu hiring groups',
    seo_title: 'Tamil Jobs & Hiring Group Links — Verified Communities',
    meta_description: 'Browse verified Tamil job alert groups and hiring channels for IT, engineering, and remote opportunities.',
    h1: 'Tamil Jobs & Hiring Groups',
    intro_copy: 'Active Tamil hiring and career discussion communities reviewed for spam and dead links.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/whatsapp-groups/',
    page_type: 'platform',
    country: null,
    language: null,
    category: null,
    platform: 'WhatsApp',
    listing_type: 'Group',
    primary_keyword: 'WhatsApp group links',
    secondary_keywords: 'active WhatsApp group invite links, verified WhatsApp groups',
    seo_title: 'Verified WhatsApp Group Links Directory — Active Invites',
    meta_description: 'Explore freshly checked WhatsApp group invite links by country, language, and category including tech, jobs, and education.',
    h1: 'Active WhatsApp Group Links',
    intro_copy: 'Two-way WhatsApp group communities checked for active invite URLs. Remember that standard WhatsApp groups show member phone numbers.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/whatsapp-channels/',
    page_type: 'intent',
    country: null,
    language: null,
    category: null,
    platform: 'WhatsApp',
    listing_type: 'Channel',
    primary_keyword: 'WhatsApp channel links',
    secondary_keywords: 'follow WhatsApp channels, privacy safe WhatsApp updates',
    seo_title: 'WhatsApp Channels Directory — Privacy-Safe Broadcast Links',
    meta_description: 'Follow verified WhatsApp Channels for news, jobs, and tech updates without exposing your phone number.',
    h1: 'WhatsApp Channels Directory',
    intro_copy: 'One-way WhatsApp broadcast channels let you follow updates while keeping your phone number private.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/telegram-groups/',
    page_type: 'platform',
    country: null,
    language: null,
    category: null,
    platform: 'Telegram',
    listing_type: null,
    primary_keyword: 'Telegram group and channel links',
    secondary_keywords: 'active Telegram channels, tech Telegram groups',
    seo_title: 'Verified Telegram Groups & Channels Directory',
    meta_description: 'Browse active Telegram channels and groups for AI updates, tech deals, and developer communities.',
    h1: 'Telegram Groups & Channels',
    intro_copy: 'Discover active Telegram communities and broadcast channels with username-based privacy.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/arattai-groups/',
    page_type: 'platform',
    country: null,
    language: null,
    category: null,
    platform: 'Arattai',
    listing_type: null,
    primary_keyword: 'Arattai group links',
    secondary_keywords: 'Arattai channels, Indian messaging groups, Zoho Arattai communities',
    seo_title: 'Arattai Groups & Channels Directory — Active Community Links',
    meta_description: 'Join verified Arattai groups and broadcast channels across India for Zoho developers, startups, and regional communities.',
    h1: 'Arattai Groups & Channels',
    intro_copy: 'Browse active Arattai communities and founder broadcast channels across India.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 2
  },
  {
    slug_path: '/jobs-whatsapp-groups/',
    page_type: 'category',
    country: null,
    language: null,
    category: 'Jobs & Hiring',
    platform: 'WhatsApp',
    listing_type: null,
    primary_keyword: 'Jobs WhatsApp group links',
    secondary_keywords: 'remote tech jobs WhatsApp, walk-in jobs WhatsApp channel, hiring groups',
    seo_title: 'Jobs & Hiring WhatsApp Group & Channel Links — Join Group Link',
    meta_description: 'Find verified WhatsApp groups and channels for software engineering, remote design, Dubai expat roles, and daily walk-in hiring drives.',
    h1: 'Jobs & Hiring WhatsApp Groups & Channels',
    intro_copy: 'Browse moderated hiring groups and privacy-safe job broadcast channels verified for active invite links.',
    faq_json: JSON.stringify([
      {
        q: 'How can I receive job alerts without sharing my phone number?',
        a: 'Join a one-way WhatsApp Channel instead of a public Group so other subscribers cannot see your phone number.'
      }
    ]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/tech-whatsapp-groups/',
    page_type: 'category',
    country: null,
    language: null,
    category: 'Tech & Dev',
    platform: null,
    listing_type: null,
    primary_keyword: 'Technology WhatsApp group links',
    secondary_keywords: 'developer WhatsApp groups, AI Telegram channels, coding study groups',
    seo_title: 'Tech & Developer Groups Directory (WhatsApp, Arattai, Telegram)',
    meta_description: 'Join verified software developer, AI engineering, Zoho Deluge, and infosec communities across WhatsApp, Arattai, Telegram, and Signal.',
    h1: 'Tech & Developer Communities',
    intro_copy: 'Active developer, AI release, and cybersecurity communities vetted for spam-free technical discussion.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/education-whatsapp-groups/',
    page_type: 'category',
    country: null,
    language: null,
    category: 'Education & Study',
    platform: null,
    listing_type: null,
    primary_keyword: 'Education WhatsApp group links',
    secondary_keywords: 'UPSC study WhatsApp groups, TNPSC study groups, exam prep channels',
    seo_title: 'Education & Study Group Links — UPSC, TNPSC, GATE & Abroad Prep',
    meta_description: 'Discover active study groups and exam preparation communities in English, Hindi, and Tamil for UPSC, TNPSC, SSC, and scholarships.',
    h1: 'Education & Study Groups',
    intro_copy: 'Peer study communities and syllabus note channels curated for active exam and university preparation.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/business-whatsapp-groups/',
    page_type: 'category',
    country: null,
    language: null,
    category: 'Finance & Business',
    platform: null,
    listing_type: null,
    primary_keyword: 'Business WhatsApp group links',
    secondary_keywords: 'startup founder groups, SME networking WhatsApp, indie hackers community',
    seo_title: 'Business, Startup & Finance Community Links — Join Group Link',
    meta_description: 'Connect with verified founder, D2C, SME, and SaaS communities across WhatsApp, Arattai, Discord, and Slack.',
    h1: 'Finance & Business Communities',
    intro_copy: 'Curated entrepreneur, startup, and small-business communities checked regularly for active invites.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/india/tamil-nadu/',
    page_type: 'state',
    country: 'India',
    state: 'Tamil Nadu',
    city: null,
    language: null,
    category: null,
    platform: null,
    listing_type: null,
    primary_keyword: 'Tamil Nadu WhatsApp group links',
    secondary_keywords: 'Chennai WhatsApp groups, Coimbatore business groups, TNPSC study groups',
    seo_title: 'Tamil Nadu WhatsApp & Arattai Group Links — Chennai, Coimbatore & Madurai',
    meta_description: 'Browse verified Tamil Nadu groups and channels across Chennai, Coimbatore, and Madurai for tech, walk-in jobs, TNPSC study, and MSME startups.',
    h1: 'Tamil Nadu Communities & Group Links',
    geo_answer: 'Tamil Nadu WhatsApp and Arattai groups connect residents, developers, MSME founders, and exam aspirants across Chennai, Coimbatore, Madurai, and Salem. JoinGroupLinks lists verified regional invites with clear language tags, safety warnings, and last-checked timestamps before you join.',
    intro_copy: 'Discover active communities across Tamil Nadu including Chennai developer hubs, Coimbatore MSME networks, and TNPSC study groups.',
    faq_json: JSON.stringify([
      {
        q: 'Which Tamil Nadu cities are covered in this directory?',
        a: 'Featured regional hubs include Chennai, Coimbatore, and Madurai, alongside statewide TNPSC and Tamil tech communities.'
      },
      {
        q: 'Are Tamil Nadu job alert channels phone-number private?',
        a: 'Yes. Broadcast Channels on WhatsApp and Arattai keep follower phone numbers private, while public Groups display participant numbers.'
      }
    ]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/india/tamil-nadu/chennai/',
    page_type: 'city',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Chennai',
    language: null,
    category: null,
    platform: null,
    listing_type: null,
    primary_keyword: 'Chennai WhatsApp group links',
    secondary_keywords: 'Chennai job vacancy WhatsApp groups, Chennai tech groups, Zoho devs Chennai',
    seo_title: 'Chennai WhatsApp & Arattai Group Links — Jobs, Tech & Startups',
    meta_description: 'Join active Chennai communities for walk-in IT jobs, Zoho developers, SaaS startup meetups, and Tamil tech networking.',
    h1: 'Chennai Groups & Channels Directory',
    geo_answer: 'Chennai WhatsApp, Arattai, and Telegram communities help local job seekers, SaaS founders, and software engineers share walk-in hiring drives, Zoho Creator tips, and weekend tech meetups across Chennai.',
    intro_copy: 'Verified Chennai communities covering IT jobs, Tamil coding circles, and local startup meetups.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/india/tamil-nadu/coimbatore/',
    page_type: 'city',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Coimbatore',
    language: null,
    category: null,
    platform: null,
    listing_type: null,
    primary_keyword: 'Coimbatore WhatsApp group links',
    secondary_keywords: 'Coimbatore MSME groups, Coimbatore jobs WhatsApp',
    seo_title: 'Coimbatore WhatsApp Group Links — Engineering, MSME & Jobs',
    meta_description: 'Explore Coimbatore business, manufacturing, and regional WhatsApp communities.',
    h1: 'Coimbatore Groups & Communities',
    geo_answer: 'Coimbatore WhatsApp groups focus on industrial manufacturing, MSME supplier networking, EV engineering, and regional hiring across Western Tamil Nadu.',
    intro_copy: 'Local Coimbatore communities for industrial suppliers, startups, and engineers.',
    faq_json: JSON.stringify([]),
    min_listings_threshold: 3
  },
  {
    slug_path: '/tamil-whatsapp-groups/',
    page_type: 'language',
    country: null,
    state: null,
    city: null,
    language: 'Tamil',
    category: null,
    platform: null,
    listing_type: null,
    primary_keyword: 'Tamil WhatsApp group links',
    secondary_keywords: 'Tamil study groups, Tamil tech WhatsApp groups, Tamil Nadu communities',
    seo_title: 'Tamil WhatsApp Group Links – Join Active Tamil Groups',
    meta_description: 'Discover Tamil WhatsApp group links for jobs, education, business, technology and study abroad. Explore public communities and join safely.',
    h1: 'Tamil WhatsApp Group Links',
    geo_answer: 'Tamil WhatsApp groups help Tamil-speaking people worldwide connect around software engineering, TNPSC preparation, study abroad, and local Tamil Nadu discussions. JoinGroupLinks lets you preview community rules, privacy notices, and invite freshness before joining.',
    intro_copy: 'Explore Tamil-language groups and channels across India, Sri Lanka, and the global Tamil diaspora.',
    faq_json: JSON.stringify([
      {
        q: 'What are Tamil WhatsApp groups?',
        a: 'They are public messaging communities where members communicate primarily in Tamil across tech, education, jobs, and local topics.'
      },
      {
        q: 'Are Tamil WhatsApp groups free to join?',
        a: 'Public invite links in JoinGroupLinks are free to browse and join without an account, subject to group availability.'
      },
      {
        q: 'How can I submit my Tamil WhatsApp group?',
        a: 'Use the Submit Link form on the homepage and provide a valid HTTPS invite URL, Tamil language tag, and category.'
      }
    ]),
    min_listings_threshold: 3
  }
];

function seedInitialSeoPages(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM seo_pages').get();
  if (existing.count > 0) return 0;

  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO seo_pages (
      slug_path, page_type, country, state, city, language, category, platform, listing_type,
      primary_keyword, secondary_keywords, seo_title, meta_description, h1, geo_answer, intro_copy,
      faq_json, min_listings_threshold, index_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'auto', ?, ?)
  `);

  db.exec('BEGIN;');
  try {
    for (const p of INITIAL_SEO_PAGES) {
      stmt.run(
        p.slug_path,
        p.page_type,
        p.country,
        p.state || null,
        p.city || null,
        p.language,
        p.category,
        p.platform,
        p.listing_type,
        p.primary_keyword,
        p.secondary_keywords,
        p.seo_title,
        p.meta_description,
        p.h1,
        p.geo_answer || '',
        p.intro_copy,
        p.faq_json,
        p.min_listings_threshold,
        now,
        now
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  return INITIAL_SEO_PAGES.length;
}

function buildPageWhereClause(page) {
  const clauses = ["status = 'active'"];
  const params = [];
  if (page.country) {
    clauses.push('country = ?');
    params.push(page.country);
  }
  if (page.state) {
    clauses.push('state = ?');
    params.push(page.state);
  }
  if (page.city) {
    clauses.push('city = ?');
    params.push(page.city);
  }
  if (page.language) {
    clauses.push('language = ?');
    params.push(page.language);
  }
  if (page.category) {
    clauses.push('category = ?');
    params.push(page.category);
  }
  if (page.platform) {
    clauses.push('platform = ?');
    params.push(page.platform);
  }
  if (page.listing_type) {
    clauses.push('type = ?');
    params.push(page.listing_type);
  }
  return { whereSql: `WHERE ${clauses.join(' AND ')}`, params };
}

function countMatchingListingsForPage(db, page) {
  const { whereSql, params } = buildPageWhereClause(page);
  return db.prepare(`SELECT COUNT(*) AS count FROM listings ${whereSql}`).get(...params).count;
}

function getMatchingListingsForPage(db, page, limit = 60) {
  const { whereSql, params } = buildPageWhereClause(page);
  return db
    .prepare(`SELECT * FROM listings ${whereSql} ORDER BY verified DESC, last_checked_at DESC, id DESC LIMIT ?`)
    .all(...params, limit);
}

function normalizeSeoPath(rawPath) {
  if (!rawPath || rawPath === '/') return '/';
  const cleaned = '/' + rawPath.replace(/^\/+|\/+$/g, '') + '/';
  return cleaned;
}

function getSeoPageByPath(db, rawPath) {
  const normalized = normalizeSeoPath(rawPath);
  return db.prepare('SELECT * FROM seo_pages WHERE slug_path = ?').get(normalized) || null;
}

function getRelatedSeoPages(db, currentSlugPath) {
  return getIndexableSeoPages(db)
    .filter((entry) => entry.page.slug_path !== currentSlugPath)
    .map((entry) => ({
      slugPath: entry.page.slug_path,
      h1: entry.page.h1,
      primaryKeyword: entry.page.primary_keyword,
      matchingCount: entry.matchingCount
    }));
}

function getRelatedListings(db, listing, limit = 6) {
  return db
    .prepare(
      `SELECT * FROM listings
       WHERE status = 'active' AND id != ?
       ORDER BY
         (CASE WHEN category = ? THEN 2 ELSE 0 END) +
         (CASE WHEN platform = ? THEN 2 ELSE 0 END) +
         (CASE WHEN country = ? THEN 1 ELSE 0 END) +
         (CASE WHEN language = ? THEN 1 ELSE 0 END) DESC,
         verified DESC,
         last_checked_at DESC
       LIMIT ?`
    )
    .all(listing.id, listing.category, listing.platform, listing.country, listing.language, limit);
}

function evaluatePageIndexability(db, page) {
  const matchingCount = countMatchingListingsForPage(db, page);
  if (page.index_status === 'noindex') {
    return { indexable: false, matchingCount, reason: 'forced_noindex' };
  }
  if (page.index_status === 'index') {
    return { indexable: true, matchingCount, reason: 'forced_index' };
  }
  const indexable = matchingCount >= (page.min_listings_threshold || 3);
  return {
    indexable,
    matchingCount,
    reason: indexable ? 'meets_threshold' : 'below_threshold'
  };
}

function resolveBaseUrl(req, config) {
  if (config.publicBaseUrl) return config.publicBaseUrl;
  const protoHeader = config.trustProxy ? req.headers['x-forwarded-proto'] : '';
  const proto = typeof protoHeader === 'string' && protoHeader.split(',')[0].trim() === 'https' ? 'https' : 'http';
  const host = (req.headers.host || `${config.host}:${config.port}`).replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${proto}://${host}`;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildRobotsTxt(baseUrl) {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin.html',
    'Disallow: /api/',
    'Disallow: /*?*',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    ''
  ].join('\n');
}

function buildSitemapIndexXml(baseUrl, lastmodIso) {
  const lastmod = (lastmodIso || new Date().toISOString()).slice(0, 10);
  const sitemaps = ['/sitemap-pages.xml', '/sitemap-groups.xml', '/sitemap-guides.xml'];
  const items = sitemaps
    .map(
      (loc) =>
        `  <sitemap>\n    <loc>${escapeXml(baseUrl + loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n  </sitemap>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}

function buildSitemapUrlSetXml(entries) {
  const urls = entries
    .map((entry) => {
      const lastmod = entry.lastmod ? `\n    <lastmod>${escapeXml(String(entry.lastmod).slice(0, 10))}</lastmod>` : '';
      const changefreq = entry.changefreq ? `\n    <changefreq>${escapeXml(entry.changefreq)}</changefreq>` : '';
      const priority = entry.priority ? `\n    <priority>${escapeXml(entry.priority)}</priority>` : '';
      return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${lastmod}${changefreq}${priority}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function getIndexableSeoPages(db) {
  const rows = db.prepare('SELECT * FROM seo_pages ORDER BY id ASC').all();
  return rows
    .map((page) => {
      const evalResult = evaluatePageIndexability(db, page);
      return { page, ...evalResult };
    })
    .filter((entry) => entry.indexable);
}

function getIndexableListings(db) {
  return db
    .prepare(
      "SELECT id, slug, canonical_path, updated_at FROM listings WHERE status = 'active' AND index_status = 'index' AND canonical_path IS NOT NULL ORDER BY updated_at DESC"
    )
    .all();
}

function getIndexableArticles(db) {
  return db
    .prepare("SELECT slug, published_at, updated_at FROM articles WHERE status = 'published' ORDER BY published_at DESC")
    .all();
}

function buildHomepageJsonLd(baseUrl, listings = []) {
  const graph = [
    {
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: 'Join Group Link',
      url: `${baseUrl}/`
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      url: `${baseUrl}/`,
      name: 'Join Group Link — Verified Social Groups & Channels Directory',
      publisher: { '@id': `${baseUrl}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${baseUrl}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string'
      }
    }
  ];

  if (listings.length > 0) {
    graph.push({
      '@type': 'ItemList',
      name: 'Verified Social Groups & Channels',
      numberOfItems: listings.length,
      itemListElement: listings.slice(0, 12).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.title,
        url: `${baseUrl}${item.canonical_path || `/group/${item.id}/`}`
      }))
    });
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
}

function buildFaqPageJsonLd(faqs) {
  if (!Array.isArray(faqs) || faqs.length === 0) return null;
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a
      }
    }))
  });
}

function buildRssFeedXml(baseUrl, listings = [], articles = []) {
  const items = [
    ...listings.slice(0, 20).map((item) => ({
      title: `${item.title} (${item.platform} ${item.type})`,
      link: `${baseUrl}${item.canonical_path || `/group/${item.id}/`}`,
      guid: `${baseUrl}${item.canonical_path || `/group/${item.id}/`}`,
      pubDate: new Date(item.updated_at || item.created_at || Date.now()).toUTCString(),
      description: `${item.description} [${item.country} · ${item.language} · ${item.category}]`
    })),
    ...articles.slice(0, 10).map((art) => ({
      title: `Guide: ${art.title}`,
      link: `${baseUrl}/guides/${art.slug}/`,
      guid: `${baseUrl}/guides/${art.slug}/`,
      pubDate: new Date(art.published_at || art.updated_at || Date.now()).toUTCString(),
      description: art.excerpt
    }))
  ];

  const itemsXml = items
    .map(
      (i) => `  <item>
    <title>${escapeXml(i.title)}</title>
    <link>${escapeXml(i.link)}</link>
    <guid isPermaLink="true">${escapeXml(i.guid)}</guid>
    <pubDate>${escapeXml(i.pubDate)}</pubDate>
    <description>${escapeXml(i.description)}</description>
  </item>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Join Group Link — Newly Verified Communities &amp; Guides</title>
  <link>${escapeXml(baseUrl)}/</link>
  <atom:link href="${escapeXml(baseUrl)}/feed.xml" rel="self" type="application/rss+xml" />
  <description>Verified WhatsApp, Arattai, Telegram, and Discord communities plus privacy &amp; safety guides.</description>
  <language>en</language>
${itemsXml}
</channel>
</rss>\n`;
}

function buildBreadcrumbJsonLd(baseUrl, items) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${baseUrl}${item.path}`
    }))
  });
}

function buildCollectionJsonLd(baseUrl, page, listings) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: page.h1,
    description: page.meta_description,
    url: `${baseUrl}${page.slug_path}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: listings.length,
      itemListElement: listings.slice(0, 20).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.title,
        url: `${baseUrl}${item.canonical_path || `/group/${item.id}/`}`
      }))
    }
  });
}

function renderSsrHomepageCard(item) {
  const isChannel = item.type === 'Channel';
  const badgeClass = isChannel
    ? 'bg-light-tertiary-container text-light-on-tertiary-container'
    : 'bg-light-secondary-container text-light-on-secondary-container';
  const detailPath = item.canonical_path || `/group/${item.id}/`;
  const verifiedHtml = item.verified
    ? '<span class="inline-flex items-center gap-gutter-xs text-light-primary font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>Verified</span>'
    : '<span class="inline-flex items-center gap-gutter-xs text-light-on-surface-variant font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">bolt</span>Instant</span>';

  return `<article class="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
    <div class="flex flex-col gap-gutter-sm">
      <header class="flex items-start justify-between gap-gutter-sm">
        <div class="flex flex-col gap-gutter-xs">
          <div class="flex items-center gap-gutter-sm flex-wrap">
            <span class="px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${badgeClass}">${escapeHtmlAttr(item.platform)} · ${escapeHtmlAttr(item.type)}</span>
            ${verifiedHtml}
            <span class="font-label text-label-md text-light-on-surface-variant">${escapeHtmlAttr(item.category)}</span>
          </div>
          <h3 class="font-headline text-title-lg text-light-on-surface"><a href="${escapeHtmlAttr(detailPath)}" class="hover:text-light-primary">${escapeHtmlAttr(item.title)}</a></h3>
        </div>
      </header>
      <p class="font-body text-body-md text-light-on-surface-variant text-pretty">${escapeHtmlAttr(item.description)}</p>
    </div>
    <footer class="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-surface-container-high">
      <div class="font-mono text-mono-sm text-light-on-surface-variant truncate">${escapeHtmlAttr(item.country)} · ${escapeHtmlAttr(item.language)}</div>
      <a href="${escapeHtmlAttr(detailPath)}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-lg shrink-0"><span>${isChannel ? 'Follow' : `Join ${escapeHtmlAttr(item.platform)}`}</span></a>
    </footer>
  </article>`;
}

function injectHomepageSeoHtml(html, { baseUrl, isFiltered, stats, listings = [], hubPages = [] }) {
  const title = 'Join Group Link — Verified WhatsApp, Telegram & Arattai Groups';
  const description = `Browse ${stats.totalActive} active and freshly checked social groups & channels across ${stats.platformsCount} platforms and ${stats.countriesCount} countries. No login required.`;
  const canonical = `${baseUrl}/`;
  const robots = isFiltered ? 'noindex, follow' : 'index, follow';
  const jsonLd = buildHomepageJsonLd(baseUrl, listings).replace(/<\/script>/gi, '<\\/script>');

  const seoHeadBlock = [
    `<title>${escapeHtmlAttr(title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(description)}">`,
    `<meta name="robots" content="${robots}">`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonical)}">`,
    `<link rel="alternate" type="application/rss+xml" title="Join Group Link RSS Feed" href="${escapeHtmlAttr(`${baseUrl}/feed.xml`)}">`,
    `<meta property="og:site_name" content="Join Group Link">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escapeHtmlAttr(title)}">`,
    `<meta property="og:description" content="${escapeHtmlAttr(description)}">`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonical)}">`,
    `<meta name="twitter:card" content="summary">`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(title)}">`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(description)}">`,
    `<script type="application/ld+json">${jsonLd}</script>`
  ].join('\n  ');

  let out = html.replace(/<title>[\s\S]*?<\/title>/i, seoHeadBlock);
  if (listings.length > 0) {
    const cardsHtml = listings.slice(0, 12).map(renderSsrHomepageCard).join('\n');
    out = out.replace('<!-- SSR_CARDS_PLACEHOLDER -->', cardsHtml);
    out = out.replace('Loading listings...', `Showing ${Math.min(listings.length, 12)} of ${stats.totalActive} active listings`);
  }
  if (hubPages.length > 0) {
    const hubLinksHtml = hubPages
      .map(
        (h) =>
          `<a href="${escapeHtmlAttr(h.slugPath)}" class="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-md">${escapeHtmlAttr(h.h1)}</a>`
      )
      .join('\n            ');
    out = out.replace('<!-- SSR_HUBS_PLACEHOLDER -->', hubLinksHtml);
  }
  return out;
}

const INITIAL_ARTICLES = [
  {
    slug: 'whatsapp-channels-vs-groups-privacy-guide',
    title: 'WhatsApp Channels vs Groups: How to Protect Your Phone Number',
    seo_title: 'WhatsApp Channels vs Groups: Phone Number Privacy Guide — Join Group Link',
    meta_description: 'Understand the privacy difference between WhatsApp Groups and Channels, plus practical steps to protect your phone number in public communities.',
    excerpt: 'Learn when to choose a one-way broadcast Channel instead of a public Group so your phone number and profile stay hidden.',
    category: 'Privacy & Safety',
    author: 'Editorial Team',
    geo_answer: 'Public WhatsApp Groups expose your phone number to every group participant, whereas WhatsApp Channels, Arattai Channels, and Telegram Channels keep follower phone numbers private. Choose Channels for job or news alerts and reserve Groups for interactive discussions.',
    faq_json: JSON.stringify([
      {
        q: 'Do WhatsApp Channels show my phone number?',
        a: 'No. Admins and other followers cannot see your phone number when you follow a WhatsApp Channel.'
      },
      {
        q: 'Can strangers see my phone number in a WhatsApp Group?',
        a: 'Yes. Members in the same public WhatsApp Group can view participant phone numbers unless hidden by community announcement settings.'
      }
    ]),
    body_markdown: `## Why Channel vs Group Matters for Privacy

Public **WhatsApp Groups** allow two-way discussion, which means every participant in the group can view the phone numbers of other members unless your privacy settings restrict profile details. By contrast, **WhatsApp Channels**, **Arattai Channels**, and **Telegram Channels** are one-way broadcast feeds where followers cannot see each other's phone numbers.

## Quick Comparison

- **Use Channels** when you want job alerts, tech news, exam PDFs, or deal notifications without exposing your number.
- **Use Groups** when you want active Q&A, peer study feedback, or local networking—and consider using a secondary number for unfamiliar public groups.
- **Telegram & Discord** let you participate in discussions using a username while hiding your phone number in privacy settings.

## Next Steps

Browse verified [WhatsApp Channels](/whatsapp-channels/) for privacy-safe updates, or explore moderated [WhatsApp Groups](/whatsapp-groups/) and [Telegram Communities](/telegram-groups/).`
  },
  {
    slug: 'verify-active-community-invite-links-avoid-scams',
    title: 'How to Verify Active Community Invite Links and Avoid Scams',
    seo_title: 'How to Verify Social Group Invite Links & Avoid Scams — Join Group Link',
    meta_description: 'A practical checklist for checking WhatsApp, Arattai, Telegram, and Discord invite URLs before joining public communities.',
    excerpt: 'Spot official invite domains, verify community rules, and protect yourself from phishing or fake job groups.',
    category: 'Safety Guide',
    author: 'Editorial Team',
    body_markdown: `## Check the Invite Domain First

Before tapping any community link, inspect the exact hostname:
- Official WhatsApp invites use \`chat.whatsapp.com\` or \`whatsapp.com/channel/\`
- Official Arattai invites use \`arattai.in\`
- Official Telegram invites use \`t.me\`
- Official Discord invites use \`discord.gg\` or \`discord.com/invite/\`

## Red Flags in Public Communities

- Never share **OTPs, UPI PINs, bank details, or government IDs** with group admins or strangers.
- Be cautious of guaranteed remote job offers asking for upfront registration or training fees.
- Report expired, spammy, or hijacked groups using the **Report Dead Link** button on any listing page.

## Explore Verified Communities

Start from our [India Communities Hub](/india/) or return to the [Main Directory](/) to filter by Verified listings only.`
  },
  {
    slug: 'tamil-indian-tech-career-communities-arattai-whatsapp',
    title: 'Verified Indian & Tamil Tech, Startup, and Career Communities',
    seo_title: 'Verified Indian & Tamil Tech, Jobs & Startup Communities — Join Group Link',
    meta_description: 'Discover active Tamil and pan-India communities across WhatsApp, Arattai, and Telegram for software engineering, Zoho devs, and startups.',
    excerpt: 'Where developers, founders, and job seekers across Chennai, Bengaluru, and pan-India collaborate without noisy spam.',
    category: 'Regional Highlights',
    author: 'Editorial Team',
    geo_answer: 'Indian and Tamil developer communities thrive across WhatsApp, Arattai, and Telegram, connecting Zoho Creator builders, SaaS founders in Chennai and Bengaluru, and TNPSC or UPSC study peers with moderated, region-specific invite links.',
    faq_json: JSON.stringify([]),
    body_markdown: `## Growing Regional Tech Networks

India's developer and startup ecosystem collaborates heavily across **WhatsApp**, **Arattai**, and **Telegram**—especially for Tamil, Hindi, and English regional hiring and SaaS engineering.

## Where to Start

- [India Communities Directory](/india/) — Pan-India tech, UPSC study, and remote hiring communities.
- [Tamil Communities Hub](/india/tamil/) — Tamil-speaking Zoho developers, SaaS builders, and regional tech networks.
- [Arattai Groups & Channels](/arattai-groups/) — Indian messaging communities for founders and engineering peers.

## Submitting Your Own Community

Admins of active, moderated groups can submit an HTTPS invite link directly from the homepage with no account required.`
  }
];

function seedInitialArticles(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM articles').get();
  if (existing.count > 0) return 0;

  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO articles (
      slug, title, seo_title, meta_description, excerpt, body_markdown,
      category, author, status, geo_answer, faq_json, published_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN;');
  try {
    for (const a of INITIAL_ARTICLES) {
      stmt.run(
        a.slug,
        a.title,
        a.seo_title,
        a.meta_description,
        a.excerpt,
        a.body_markdown,
        a.category,
        a.author,
        a.geo_answer || '',
        a.faq_json || '[]',
        now,
        now,
        now
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  return INITIAL_ARTICLES.length;
}

function buildLlmsTxt(baseUrl, indexablePages = [], articles = []) {
  const lines = [
    '# Join Group Link',
    '',
    '> Verified social groups and broadcast channels directory across WhatsApp, Arattai, Telegram, Discord, Signal, Facebook Groups, Slack, and Reddit. No login required to browse or submit.',
    '',
    '## Core Endpoints',
    `- Directory Home: ${baseUrl}/`,
    `- Editorial & Safety Guides: ${baseUrl}/guides/`,
    `- XML Sitemap: ${baseUrl}/sitemap.xml`,
    `- RSS Feed: ${baseUrl}/feed.xml`,
    '',
    '## Indexable Regional, Language & Category Hubs',
    ...indexablePages.map(({ page, matchingCount }) => `- [${page.h1}](${baseUrl}${page.slug_path}): ${page.meta_description} (${matchingCount} active listings)`),
    '',
    '## Published Safety & Community Guides',
    ...articles.map((a) => `- [${a.title}](${baseUrl}/guides/${a.slug}/): ${a.excerpt || a.meta_description}`),
    ''
  ];
  return lines.join('\n');
}

function buildArticleJsonLd(baseUrl, article) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.meta_description,
    author: {
      '@type': 'Organization',
      name: article.author || 'Join Group Link'
    },
    publisher: {
      '@type': 'Organization',
      name: 'Join Group Link',
      url: `${baseUrl}/`
    },
    datePublished: article.published_at || article.created_at,
    dateModified: article.updated_at,
    mainEntityOfPage: `${baseUrl}/guides/${article.slug}/`
  });
}

function buildAggregateRatingJsonLd(baseUrl, listing, reviews) {
  if (!reviews || reviews.length === 0) return null;
  const total = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
  const avg = Number((total / reviews.length).toFixed(2));
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: listing.title,
    url: `${baseUrl}${listing.canonical_path || `/group/${listing.id}/`}`,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: avg,
      reviewCount: reviews.length,
      bestRating: 5,
      worstRating: 1
    }
  });
}

const SPAM_PHRASES = [
  'guaranteed money',
  '100% profit',
  'crypto doubling',
  'free iphone',
  'click here earn',
  'casino bonus',
  'betting tips'
];

function screenSubmission(db, data) {
  const warnings = [];
  const lowerCombined = `${data.title} ${data.description}`.toLowerCase();
  for (const phrase of SPAM_PHRASES) {
    if (lowerCombined.includes(phrase)) {
      warnings.push(`Flagged spam phrase: "${phrase}"`);
    }
  }

  const dupTitle = db
    .prepare('SELECT id FROM listings WHERE LOWER(title) = ?')
    .get(data.title.toLowerCase());
  if (dupTitle) {
    warnings.push(`Duplicate title matches listing #${dupTitle.id}`);
  }

  if (data.description.length < 40) {
    warnings.push('Short description (< 40 chars); consider expanding before verification.');
  }

  const qualityScore = computeListingQualityScore({
    ...data,
    verified: 0,
    report_count: warnings.length > 0 ? 1 : 0
  });

  return {
    qualityScore,
    riskLevel: warnings.length > 0 ? 'review' : 'low',
    warnings
  };
}

function generateSeoDraftForPage(db, page) {
  const listings = getMatchingListingsForPage(db, page, 12);
  const count = countMatchingListingsForPage(db, page);
  const platforms = [...new Set(listings.map((l) => l.platform))];
  const categories = [...new Set(listings.map((l) => l.category))];
  const scopeLabel = [page.language, page.country, page.category, page.platform, page.listing_type]
    .filter(Boolean)
    .join(' ') || page.h1;

  const h1 = page.h1 || `${scopeLabel} Communities Directory`;
  const seoTitle = `${h1} (${count} Active Links) — Join Group Link`.slice(0, 155);
  const platformSummary = platforms.length > 0 ? platforms.join(', ') : 'WhatsApp, Arattai, Telegram & Discord';
  const catSummary = categories.length > 0 ? categories.slice(0, 3).join(', ') : 'jobs, tech, and study';
  const metaDescription = `Browse ${count} active ${scopeLabel} links across ${platformSummary} covering ${catSummary}. Checked for live invites and privacy safety.`.slice(0, 160);

  const introCopy =
    count > 0
      ? `Explore ${count} active ${scopeLabel} communities across ${platformSummary}. Highlighted topics include ${catSummary}, with direct safety notices before you join.`
      : `This ${scopeLabel} hub is currently below the minimum active-listing threshold (${page.min_listings_threshold || 3}) and remains noindexed until enough verified communities are published.`;

  const faqs = [
    {
      q: `How are ${scopeLabel} links checked?`,
      a: `Directory submissions are screened for valid HTTPS invite URLs, duplicate entries, and community-reported dead links.`
    },
    {
      q: `Are ${scopeLabel} groups or channels safer for phone privacy?`,
      a: `Broadcast channels keep follower phone numbers private, while public groups on phone-based apps may show your number to members.`
    }
  ];

  return {
    seoTitle,
    metaDescription,
    h1,
    introCopy,
    faqs,
    matchingCount: count
  };
}

function getContentQualityReport(db) {
  const allSeoPages = db.prepare('SELECT * FROM seo_pages ORDER BY id ASC').all();
  const thinPages = [];
  const lowCtrPages = [];

  for (const page of allSeoPages) {
    const evalRes = evaluatePageIndexability(db, page);
    if (!evalRes.indexable) {
      thinPages.push({
        id: page.id,
        slugPath: page.slug_path,
        h1: page.h1,
        matchingCount: evalRes.matchingCount,
        threshold: page.min_listings_threshold,
        reason: evalRes.reason
      });
    }
    if (page.impressions >= 100) {
      const ctr = page.clicks / page.impressions;
      if (ctr < 0.02) {
        lowCtrPages.push({
          id: page.id,
          slugPath: page.slug_path,
          seoTitle: page.seo_title,
          impressions: page.impressions,
          clicks: page.clicks,
          ctrPercent: Number((ctr * 100).toFixed(2)),
          avgPosition: page.avg_position
        });
      }
    }
  }

  const duplicateTitles = db
    .prepare(
      `SELECT LOWER(title) AS norm_title, COUNT(*) AS cnt, GROUP_CONCAT(id) AS ids
       FROM listings
       GROUP BY LOWER(title)
       HAVING cnt > 1`
    )
    .all();

  const duplicateDescriptions = db
    .prepare(
      `SELECT LOWER(description) AS norm_desc, COUNT(*) AS cnt, GROUP_CONCAT(id) AS ids
       FROM listings
       GROUP BY LOWER(description)
       HAVING cnt > 1`
    )
    .all();

  const lowQualityListings = db
    .prepare(
      `SELECT id, title, platform, quality_score, LENGTH(description) AS desc_len, status
       FROM listings
       WHERE quality_score < 65 OR LENGTH(description) < 40
       ORDER BY quality_score ASC LIMIT 30`
    )
    .all();

  const staleCutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const staleListings = db
    .prepare(
      `SELECT id, title, platform, last_checked_at, last_http_status
       FROM listings
       WHERE status = 'active' AND last_checked_at < ?
       ORDER BY last_checked_at ASC LIMIT 30`
    )
    .all(staleCutoff);

  const brokenOrFlagged = db
    .prepare(
      `SELECT id, title, platform, url, report_count, last_http_status, last_link_check_at
       FROM listings
       WHERE report_count > 0 OR (last_http_status IS NOT NULL AND last_http_status >= 400)
       ORDER BY report_count DESC, updated_at DESC LIMIT 30`
    )
    .all();

  return {
    summary: {
      thinPagesCount: thinPages.length,
      duplicateTitlesCount: duplicateTitles.length,
      duplicateDescriptionsCount: duplicateDescriptions.length,
      lowQualityListingsCount: lowQualityListings.length,
      staleListingsCount: staleListings.length,
      brokenOrFlaggedCount: brokenOrFlagged.length,
      lowCtrPagesCount: lowCtrPages.length
    },
    thinPages,
    duplicateTitles,
    duplicateDescriptions,
    lowQualityListings,
    staleListings,
    brokenOrFlagged,
    lowCtrPages
  };
}

module.exports = {
  slugify,
  buildListingSlug,
  buildListingCanonicalPath,
  computeListingQualityScore,
  backfillListingSlugs,
  seedInitialSeoPages,
  seedInitialArticles,
  countMatchingListingsForPage,
  getMatchingListingsForPage,
  normalizeSeoPath,
  getSeoPageByPath,
  getRelatedSeoPages,
  getRelatedListings,
  evaluatePageIndexability,
  resolveBaseUrl,
  buildRobotsTxt,
  buildLlmsTxt,
  buildSitemapIndexXml,
  buildSitemapUrlSetXml,
  getIndexableSeoPages,
  getIndexableListings,
  getIndexableArticles,
  buildHomepageJsonLd,
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildFaqPageJsonLd,
  buildRssFeedXml,
  buildArticleJsonLd,
  buildAggregateRatingJsonLd,
  injectHomepageSeoHtml,
  screenSubmission,
  generateSeoDraftForPage,
  getContentQualityReport
};
