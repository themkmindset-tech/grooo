'use strict';

const { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildFaqPageJsonLd, buildArticleJsonLd, buildAggregateRatingJsonLd } = require('./seo');
const { normalizeKeywords, formatPostedWeeksAgo, renderFloatingChannelsDockHtml } = require('../public/catalog-data');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(rawJson) {
  return rawJson.replace(/<\/script>/gi, '<\\/script>');
}

function renderLayout({ title, description, canonicalUrl, robots, jsonLdList = [], bodyHtml, includeGroupScript = false, adsenseClient = '', lang = 'en', alternateLinks = [] }) {
  const jsonLdScripts = jsonLdList
    .map((j) => `<script type="application/ld+json">${safeJsonLd(j)}</script>`)
    .join('\n  ');
  const validClient = /^ca-pub-[0-9]{10,20}$/.test(String(adsenseClient || '').trim())
    ? String(adsenseClient).trim()
    : '';
  const adsenseHeadTag = validClient
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeHtml(validClient)}" crossorigin="anonymous"></script>`
    : '';
  const hreflangTags = alternateLinks
    .map((alt) => `<link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}">`)
    .join('\n  ');

  return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="d6osMlPM9Hy4t1l9mVa6LQFdQB-O9DZmCnGA9Slt5GE">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="icon" type="image/png" href="/favicon.png">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/favicon.png">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${escapeHtml(robots)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  ${hreflangTags}
  <meta property="og:site_name" content="Join Group Link">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  ${jsonLdScripts}
  ${adsenseHeadTag}
  <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
  <script src="/tailwind-config.js"></script>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&amp;family=Red+Hat+Mono:wght@400;500&amp;family=Red+Hat+Text:wght@500;600;700&amp;display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=block" rel="stylesheet">
  <style>
    .material-symbols-outlined {
      display: inline-block;
      width: 1em;
      height: 1em;
      line-height: 1 !important;
      box-sizing: content-box;
      overflow: hidden;
      white-space: nowrap;
      direction: ltr;
      vertical-align: middle;
    }
    @keyframes jgl-hand-blink {
      0%, 100% { opacity: 1; transform: translateY(0) scale(1); }
      50% { opacity: 0.25; transform: translateY(-2px) scale(1.18); }
    }
    .click-hand-blink {
      display: inline-block;
      animation: jgl-hand-blink 1s ease-in-out infinite;
    }
    @media (prefers-reduced-motion: reduce) {
      .click-hand-blink { animation: none; }
    }
  </style>
</head>
<body class="bg-light-surface text-light-on-surface font-body antialiased">
  <div class="min-h-screen flex flex-col">
    <header class="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div class="max-w-[1280px] mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        <a href="/" class="flex items-center gap-gutter-sm text-light-on-surface hover:text-light-primary transition-colors">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-[#16A34A] to-[#0C5D2B] text-white shadow-sm shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="w-5 h-5" fill="none" aria-hidden="true">
              <path d="M12 4.5C7.86 4.5 4.5 7.52 4.5 11.25C4.5 13.18 5.4 14.92 6.85 16.14L6 19.2L9.28 17.78C10.13 17.99 11.05 18.1 12 18.1C16.14 18.1 19.5 15.08 19.5 11.35C19.5 7.52 16.14 4.5 12 4.5Z" fill="#FFFFFF" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
              <path d="M9.6 12.1L8.6 11.1C7.9 10.4 7.9 9.2 8.6 8.5C9.3 7.8 10.5 7.8 11.2 8.5L12 9.3M14.4 10.5L15.4 11.5C16.1 12.2 16.1 13.4 15.4 14.1C14.7 14.8 13.5 14.8 12.8 14.1L12 13.3M10.5 11.3H13.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </span>
          <span class="font-headline text-title-lg">joingrouplink.com</span>
        </a>
        <nav aria-label="Primary navigation" class="hidden md:flex items-center gap-gutter-lg">
          <a href="/" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary">Browse Directory</a>
          <a href="/whatsapp-groups/" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary">WhatsApp Groups</a>
          <a href="/whatsapp-channels/" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary">WhatsApp Channels</a>
          <a href="/india/" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary">India</a>
          <a href="/guides/" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary">Guides</a>
        </nav>
        <div class="flex items-center gap-gutter-sm">
          <a href="/?submit=1" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-lg hover:from-light-primary-container hover:to-light-primary">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add_link</span>
            <span>Submit Link</span>
          </a>
        </div>
      </div>
    </header>

    <main class="flex-1">
      ${bodyHtml}
    </main>

    <footer class="bg-light-surface-container-low border-t border-light-outline-variant py-gutter-xl">
      <div class="max-w-[1280px] mx-auto px-page-margin flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-md">
        <div class="flex flex-col gap-gutter-xs">
          <span class="font-headline text-title-md text-light-on-surface">joingrouplink.com</span>
          <p class="font-body text-body-sm text-light-on-surface-variant">
            Verified social groups &amp; channels directory across WhatsApp, Arattai, Telegram, Discord, Signal &amp; more.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-gutter-lg">
          <a href="/" class="font-label text-label-md text-light-on-surface-variant hover:text-light-primary">Directory Home</a>
          <a href="/whatsapp-groups/" class="font-label text-label-md text-light-on-surface-variant hover:text-light-primary">WhatsApp Groups</a>
          <a href="/whatsapp-channels/" class="font-label text-label-md text-light-on-surface-variant hover:text-light-primary">WhatsApp Channels</a>
          <a href="/telegram-groups/" class="font-label text-label-md text-light-on-surface-variant hover:text-light-primary">Telegram</a>
          <a href="/arattai-groups/" class="font-label text-label-md text-light-on-surface-variant hover:text-light-primary">Arattai</a>
          <a href="/guides/" class="font-label text-label-md text-light-on-surface-variant hover:text-light-primary">Guides</a>
        </div>
      </div>
    </footer>
  </div>
  ${renderFloatingChannelsDockHtml()}
  ${includeGroupScript ? '<script src="/group-page.js"></script>' : ''}
</body>
</html>`;
}

function renderBreadcrumbs(items) {
  const parts = items
    .map((item, idx) => {
      const isLast = idx === items.length - 1;
      if (isLast) {
        return `<li aria-current="page" class="text-light-on-surface font-label text-label-md">${escapeHtml(item.name)}</li>`;
      }
      return `<li class="flex items-center gap-gutter-xs"><a href="${escapeHtml(item.path)}" class="hover:text-light-primary font-label text-label-md">${escapeHtml(item.name)}</a><span aria-hidden="true">/</span></li>`;
    })
    .join('');
  return `<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-gutter-xs text-light-on-surface-variant">${parts}</ol></nav>`;
}

function renderListingCard(item, formatRelativeTime) {
  const isChannel = item.type === 'Channel';
  const badgeClass = isChannel
    ? 'bg-light-tertiary-container text-light-on-tertiary-container'
    : 'bg-light-secondary-container text-light-on-secondary-container';
  const detailPath = item.canonical_path || `/group/${item.id}/`;
  const locationText = [item.city, item.state, item.country].filter(Boolean).join(', ');
  const ctaLabel = isChannel ? 'View &amp; Join Channel' : 'View &amp; Join Group';
  const verifiedHtml = item.verified
    ? `<span class="inline-flex items-center gap-gutter-xs text-light-primary font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>Verified</span>`
    : `<span class="inline-flex items-center gap-gutter-xs text-light-on-surface-variant font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">bolt</span>Active</span>`;
  const isCheckedToday =
    !Number.isNaN(Date.parse(item.last_checked_at)) && Date.now() - Date.parse(item.last_checked_at) <= 86_400_000;
  const freshnessPill = isCheckedToday
    ? `<span class="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-[11px]">Checked Today</span>`
    : '';

  return `
    <article class="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-outline transition-colors">
      <div class="flex flex-col gap-gutter-sm">
        <header class="flex items-start justify-between gap-gutter-sm">
          <div class="flex flex-col gap-gutter-xs">
            <div class="flex items-center gap-gutter-sm flex-wrap">
              <span class="px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${badgeClass}">${escapeHtml(item.platform)} · ${escapeHtml(item.type)}</span>
              ${verifiedHtml}
              ${freshnessPill}
              <span class="font-label text-label-md text-light-on-surface-variant">${escapeHtml(item.category)}</span>
            </div>
            <h2 class="font-headline text-title-lg text-light-on-surface">
              <a href="${escapeHtml(detailPath)}" class="hover:text-light-primary">${escapeHtml(item.title)}</a>
            </h2>
          </div>
        </header>
        <p class="font-body text-body-md text-light-on-surface-variant text-pretty">${escapeHtml(item.description)}</p>
      </div>
      <footer class="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-surface-container-high">
        <div class="font-mono text-mono-sm text-light-on-surface-variant truncate">
          ${escapeHtml(locationText)} · ${escapeHtml(item.language)} · ${escapeHtml(formatPostedWeeksAgo(item.created_at))} · ${escapeHtml(formatRelativeTime(item.last_checked_at))}
        </div>
        <a href="${escapeHtml(detailPath)}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-md hover:from-light-primary-container hover:to-light-primary shrink-0">
          <span>${ctaLabel}</span>
          <span aria-hidden="true">→</span>
          <span class="click-hand-blink text-[15px]" aria-hidden="true">👆</span>
        </a>
      </footer>
    </article>
  `;
}

function buildPageBreadcrumbs(page) {
  const crumbs = [{ name: 'Home', path: '/' }];
  if (page.country && page.page_type !== 'country') {
    crumbs.push({ name: page.country, path: `/${page.country.toLowerCase().replace(/\s+/g, '-')}/` });
  }
  if (page.state && page.page_type === 'city' && page.country) {
    crumbs.push({
      name: page.state,
      path: `/${page.country.toLowerCase().replace(/\s+/g, '-')}/${page.state.toLowerCase().replace(/\s+/g, '-')}/`
    });
  }
  if (page.language && page.page_type === 'category' && page.country) {
    crumbs.push({
      name: page.language,
      path: `/${page.country.toLowerCase().replace(/\s+/g, '-')}/${page.language.toLowerCase().replace(/\s+/g, '-')}/`
    });
  }
  crumbs.push({ name: page.h1, path: page.slug_path });
  return crumbs;
}

function buildHubAggregateData(page, listings) {
  const platformCounts = new Map();
  const languageSet = new Set();
  const locationSet = new Set();
  let verifiedCount = 0;
  let latestCheckIso = '';

  for (const item of listings) {
    if (item.verified) verifiedCount += 1;
    if (item.platform) {
      platformCounts.set(item.platform, (platformCounts.get(item.platform) || 0) + 1);
    }
    if (item.language) languageSet.add(item.language);
    const loc = item.city || item.state || item.country;
    if (loc) locationSet.add(loc);
    if (item.last_checked_at && item.last_checked_at > latestCheckIso) {
      latestCheckIso = item.last_checked_at;
    }
  }

  const sortedPlatforms = Array.from(platformCounts.entries()).sort((a, b) => b[1] - a[1]);
  const languages = Array.from(languageSet);
  const locations = Array.from(locationSet);

  const summaryParts = [
    `Currently tracking ${listings.length} active ${listings.length === 1 ? 'community' : 'communities'}`,
    sortedPlatforms.length > 0
      ? `across ${sortedPlatforms.length} ${sortedPlatforms.length === 1 ? 'platform' : 'platforms'} (${verifiedCount} verified)`
      : `(${verifiedCount} verified)`
  ];
  if (languages.length > 0) summaryParts.push(`Languages: ${languages.slice(0, 4).join(', ')}`);
  if (latestCheckIso) summaryParts.push(`Last checked ${latestCheckIso.slice(0, 10)}`);

  const dataFaqs = [];
  if (sortedPlatforms.length > 0) {
    const breakdown = sortedPlatforms.map(([p, c]) => `${p} (${c})`).join(', ');
    dataFaqs.push({
      q: `Which platforms host the most communities in ${page.h1}?`,
      a: `Based on live directory listings for ${page.h1}, active groups and channels are hosted on ${breakdown}. Choose Broadcast Channels when you want to keep your phone number private.`
    });
  }
  if (languages.length > 0 || locations.length > 0) {
    dataFaqs.push({
      q: `Which languages and locations are covered under ${page.h1}?`,
      a: `Current active listings cover ${languages.length > 0 ? languages.join(', ') : 'English'} across ${locations.length > 0 ? locations.slice(0, 5).join(', ') : 'India and global regions'}. Always check the community rules before joining.`
    });
  }

  return {
    verifiedCount,
    platformCount: sortedPlatforms.length,
    summaryLine: summaryParts.join(' · '),
    dataFaqs
  };
}

function renderSeoLandingPageHtml({ baseUrl, page, listings, indexability, relatedPages, formatRelativeTime }) {
  const breadcrumbs = buildPageBreadcrumbs(page);
  const canonicalUrl = `${baseUrl}${page.slug_path}`;
  const robots = indexability.indexable ? 'index, follow' : 'noindex, follow';
  const aggregates = buildHubAggregateData(page, listings);
  const cardsHtml =
    listings.length > 0
      ? listings.map((item) => renderListingCard(item, formatRelativeTime)).join('')
      : `<div class="col-span-full p-gutter-xl rounded-md bg-light-surface-container-low border border-light-outline-variant text-center">
           <p class="font-body text-body-md text-light-on-surface-variant">No active communities listed in this category yet. Submit a verified invite link to get started.</p>
           <a href="/" class="inline-flex mt-gutter-md px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md">Browse All Communities</a>
         </div>`;

  let faqs = [];
  try {
    faqs = JSON.parse(page.faq_json || '[]');
  } catch {
    faqs = [];
  }
  const existingQuestions = new Set(faqs.map((f) => String(f.q || '').toLowerCase()));
  for (const df of aggregates.dataFaqs) {
    if (!existingQuestions.has(df.q.toLowerCase())) {
      faqs.push(df);
    }
  }

  const isTamilPage = String(page.slug_path || '').startsWith('/ta/');
  const faqHeading = isTamilPage ? 'அடிக்கடி கேட்கப்படும் கேள்விகள்' : 'Frequently Asked Questions';
  const relatedHeading = isTamilPage ? 'தொடர்புடைய சமூக மையங்கள்' : 'Explore Related Communities';
  const quickAnswerHeading = isTamilPage ? 'சுருக்கமான பதில்' : 'Quick Answer';

  const alternateLinks = [];
  if (page.slug_path === '/ta/india/tamil-nadu/' || page.slug_path === '/india/tamil-nadu/') {
    alternateLinks.push(
      { hreflang: 'en-IN', href: `${baseUrl}/india/tamil-nadu/` },
      { hreflang: 'ta-IN', href: `${baseUrl}/ta/india/tamil-nadu/` },
      { hreflang: 'x-default', href: `${baseUrl}/india/tamil-nadu/` }
    );
  }

  const faqHtml =
    faqs.length > 0
      ? `<section class="mt-gutter-xl flex flex-col gap-gutter-md">
           <h2 class="font-headline text-headline-md text-light-on-surface">${faqHeading}</h2>
           <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
             ${faqs
               .map(
                 (f) => `
               <article class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
                 <h3 class="font-headline text-title-md text-light-on-surface">${escapeHtml(f.q)}</h3>
                 <p class="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">${escapeHtml(f.a)}</p>
               </article>`
               )
               .join('')}
           </div>
         </section>`
      : '';

  const relatedHtml =
    relatedPages.length > 0
      ? `<section class="mt-gutter-xl p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
           <h2 class="font-headline text-title-lg text-light-on-surface">${relatedHeading}</h2>
           <div class="flex flex-wrap gap-gutter-sm">
             ${relatedPages
               .map(
                 (rp) =>
                   `<a href="${escapeHtml(rp.slugPath)}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-md">${escapeHtml(rp.h1)} <span class="font-mono text-mono-sm text-light-on-surface-variant">(${rp.matchingCount})</span></a>`
               )
               .join('')}
           </div>
         </section>`
      : '';

  const geoAnswerHtml = page.geo_answer
    ? `<section aria-label="Quick Answer" class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-primary/25 max-w-3xl">
         <h2 class="font-label text-label-md text-light-primary uppercase tracking-wide">${quickAnswerHeading}</h2>
         <p class="font-body text-body-md text-light-on-surface mt-1">${escapeHtml(page.geo_answer)}</p>
       </section>`
    : '';

  const bodyHtml = `
    <section class="bg-gradient-to-br from-light-surface-container-lowest via-light-surface-container-low to-light-secondary-container border-b border-light-outline-variant py-gutter-xl">
      <div class="max-w-[1280px] mx-auto px-page-margin flex flex-col gap-gutter-md">
        ${renderBreadcrumbs(breadcrumbs)}
        <h1 class="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">${escapeHtml(page.h1)}</h1>
        <p class="font-body text-body-lg text-light-on-surface-variant max-w-3xl">${escapeHtml(page.intro_copy || page.meta_description)}</p>
        ${geoAnswerHtml}
        <div id="hub-live-stats" class="flex flex-wrap items-center gap-gutter-sm font-mono text-mono-sm text-light-on-surface-variant">
          <span>${escapeHtml(aggregates.summaryLine)}</span>
          <span aria-hidden="true">·</span>
          <span>Topic: ${escapeHtml(page.primary_keyword)}</span>
        </div>
      </div>
    </section>

    <section class="max-w-[1280px] mx-auto px-page-margin py-gutter-xl">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
        ${cardsHtml}
      </div>
      ${faqHtml}
      ${relatedHtml}
    </section>
  `;

  const jsonLdList = [buildBreadcrumbJsonLd(baseUrl, breadcrumbs), buildCollectionJsonLd(baseUrl, page, listings)];
  const faqJsonLd = buildFaqPageJsonLd(faqs);
  if (faqJsonLd) jsonLdList.push(faqJsonLd);

  return renderLayout({
    title: page.seo_title,
    description: page.meta_description,
    canonicalUrl,
    robots,
    jsonLdList,
    bodyHtml,
    lang: isTamilPage ? 'ta' : 'en',
    alternateLinks
  });
}

function renderAdSlot({ id, placement, format = 'auto', clientId = '', slotId = '', minHeightClass = 'min-h-[120px]' }) {
  const validClient = /^ca-pub-[0-9]{10,20}$/.test(String(clientId || '').trim()) ? String(clientId).trim() : '';
  const cleanSlot = String(slotId || '').replace(/[^0-9]/g, '');

  const innerHtml =
    validClient && cleanSlot
      ? `<ins class="adsbygoogle block w-full" style="display:block" data-ad-client="${escapeHtml(validClient)}" data-ad-slot="${escapeHtml(cleanSlot)}" data-ad-format="${escapeHtml(format)}" data-full-width-responsive="true"></ins>`
      : `<div class="w-full h-full ${minHeightClass} rounded border border-dashed border-light-outline-variant bg-light-surface-container flex flex-col items-center justify-center gap-1 px-4 py-3 text-center">
           <span class="font-mono text-[11px] uppercase tracking-wider text-light-on-surface-variant">Google AdSense Placement · ${escapeHtml(placement)}</span>
           <span class="font-body text-body-sm text-light-on-surface-variant/80">Configure ADSENSE_CLIENT_ID to display live Google Ads here</span>
         </div>`;

  return `
    <aside id="${escapeHtml(id)}" data-ad-placement="${escapeHtml(placement)}" aria-label="Advertisement" class="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-sm">
      <div class="text-center font-mono text-[11px] uppercase tracking-wider text-light-on-surface-variant mb-1">Advertisement</div>
      <div class="${minHeightClass} w-full flex items-center justify-center overflow-hidden">
        ${innerHtml}
      </div>
    </aside>
  `;
}

function renderGroupDetailPageHtml({ baseUrl, listing, platformHubPath = '/', reviews = [], relatedListings, relatedPages, formatRelativeTime, adsense = {} }) {
  const canonicalPath = listing.canonical_path || `/group/${listing.id}/`;
  const canonicalUrl = `${baseUrl}${canonicalPath}`;
  const title = listing.seo_title || `${listing.title} — ${listing.platform} ${listing.type} | Join Group Link`;
  const description = listing.seo_description || listing.description;
  const robots = listing.index_status === 'noindex' ? 'noindex, follow' : 'index, follow';

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    ...(platformHubPath && platformHubPath !== '/'
      ? [{ name: listing.platform, path: platformHubPath }]
      : []),
    { name: listing.title, path: canonicalPath }
  ];

  const isChannel = listing.type === 'Channel';
  const platformUpper = String(listing.platform || '').toUpperCase();
  const typeUpper = String(listing.type || 'GROUP').toUpperCase();
  const locationLabel = [listing.city, listing.state, listing.country].filter(Boolean).join(', ') || listing.country;
  const privacyNotice = isChannel
    ? `${listing.platform} Channels keep your phone number private from admins and other followers.`
    : `Public ${listing.platform} groups may expose your phone number or profile to other members. Never share OTPs, passwords, or banking details.`;

  const safeHref = listing.url.startsWith('https://') ? listing.url : '#';

  const adClient = adsense.clientId || '';
  const adTopHtml = renderAdSlot({
    id: 'ad-slot-top',
    placement: 'Top Leaderboard Display',
    format: 'horizontal',
    clientId: adClient,
    slotId: adsense.slotTop || '',
    minHeightClass: 'min-h-[100px] sm:min-h-[120px]'
  });
  const adMidHtml = renderAdSlot({
    id: 'ad-slot-mid',
    placement: 'Mid-Page In-Article Responsive',
    format: 'auto',
    clientId: adClient,
    slotId: adsense.slotMid || '',
    minHeightClass: 'min-h-[250px]'
  });
  const adPreJoinHtml = renderAdSlot({
    id: 'ad-slot-pre-join',
    placement: 'Pre-Step-2 High-Intent Display',
    format: 'auto',
    clientId: adClient,
    slotId: adsense.slotPreJoin || '',
    minHeightClass: 'min-h-[250px]'
  });
  const adSidebarHtml = renderAdSlot({
    id: 'ad-slot-sidebar',
    placement: 'Sidebar Sticky 300×600',
    format: 'vertical',
    clientId: adClient,
    slotId: adsense.slotSidebar || '',
    minHeightClass: 'min-h-[280px] lg:min-h-[600px]'
  });
  const adPostJoinHtml = renderAdSlot({
    id: 'ad-slot-post-join',
    placement: 'Post-Join Responsive Banner',
    format: 'auto',
    clientId: adClient,
    slotId: adsense.slotMid || adsense.slotTop || '',
    minHeightClass: 'min-h-[140px] sm:min-h-[180px]'
  });

  const groupFaqs = [
    {
      q: `Is ${listing.title} free to join?`,
      a: `Yes. Public invite links listed on Join Group Link are free to open, subject to ${listing.platform} group capacity and admin approval rules.`
    },
    {
      q: `How do I join this ${listing.platform} ${listing.type.toLowerCase()} safely?`,
      a: `Review the community rules and privacy notice above, scroll to Step 2 at the bottom of this page, and click JOIN ${platformUpper} ${typeUpper} NOW to open the official HTTPS invite.`
    },
    {
      q: `What should I do if the invite link says full or expired?`,
      a: `Use the Report Dead or Spam Link button below Step 2 so our moderators can mark the listing for review or update the invite URL.`
    },
    {
      q: `Are my phone number and profile visible inside ${listing.platform} ${listing.type.toLowerCase()}s?`,
      a: privacyNotice
    }
  ];

  const faqHtml = `
    <section aria-labelledby="group-faq-heading" class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
      <h2 id="group-faq-heading" class="font-headline text-headline-md text-light-on-surface">Frequently Asked Questions</h2>
      <div class="flex flex-col gap-gutter-sm">
        ${groupFaqs
          .map(
            (faq) => `
          <details class="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md">
            <summary class="cursor-pointer font-headline text-title-md text-light-on-surface">${escapeHtml(faq.q)}</summary>
            <p class="mt-2 font-body text-body-md text-light-on-surface-variant">${escapeHtml(faq.a)}</p>
          </details>`
          )
          .join('')}
      </div>
    </section>
  `;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

  const reviewsHtml = `
    <section class="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      <div class="lg:col-span-7 flex flex-col gap-gutter-md">
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 class="font-headline text-headline-md text-light-on-surface">Community Reviews (${reviews.length})</h2>
          ${avgRating ? `<span class="font-mono text-mono-sm text-light-primary">Avg ${escapeHtml(avgRating)} / 5</span>` : ''}
        </div>
        ${
          reviews.length > 0
            ? `<div class="flex flex-col gap-gutter-sm">
                ${reviews
                  .map(
                    (r) => `
                  <article class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
                    <div class="flex items-center justify-between gap-gutter-sm">
                      <span class="font-label text-label-md text-light-on-surface">${escapeHtml(r.author_name)}</span>
                      <span class="font-mono text-mono-sm text-light-primary">${escapeHtml(r.rating)} / 5</span>
                    </div>
                    <p class="font-body text-body-md text-light-on-surface-variant">${escapeHtml(r.comment)}</p>
                  </article>`
                  )
                  .join('')}
              </div>`
            : `<p class="font-body text-body-md text-light-on-surface-variant p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">No verified member reviews yet. Share your experience to help others stay safe.</p>`
        }
      </div>

      <div class="lg:col-span-5 p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
        <h3 class="font-headline text-title-lg text-light-on-surface">Leave a Community Review</h3>
        <form id="review-form" data-listing-id="${listing.id}" class="flex flex-col gap-gutter-sm">
          <div class="flex flex-col gap-gutter-xs">
            <label for="rev-author" class="font-label text-label-md text-light-on-surface">Your Name</label>
            <input id="rev-author" type="text" required minlength="2" maxlength="50" placeholder="e.g. Karthik" class="rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-light-primary focus:ring-0">
          </div>
          <div class="flex flex-col gap-gutter-xs">
            <label for="rev-rating" class="font-label text-label-md text-light-on-surface">Rating</label>
            <select id="rev-rating" class="rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-light-primary focus:ring-0">
              <option value="5">5 — Active &amp; helpful</option>
              <option value="4">4 — Good</option>
              <option value="3">3 — Okay</option>
              <option value="2">2 — Noisy / low quality</option>
              <option value="1">1 — Spam or inactive</option>
            </select>
          </div>
          <div class="flex flex-col gap-gutter-xs">
            <label for="rev-comment" class="font-label text-label-md text-light-on-surface">Comment</label>
            <textarea id="rev-comment" rows="3" required minlength="10" maxlength="400" placeholder="Share how active, moderated, and useful this group is..." class="rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-light-primary focus:ring-0"></textarea>
          </div>
          <button type="submit" class="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">Submit Review</button>
        </form>
        <p id="review-status" class="hidden font-body text-body-sm text-light-primary"></p>
      </div>
    </section>
  `;

  const relatedHtml =
    relatedListings.length > 0
      ? `<section class="mt-gutter-xl flex flex-col gap-gutter-md">
           <h2 class="font-headline text-headline-md text-light-on-surface">Related Active Communities</h2>
           <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
             ${relatedListings.map((r) => renderListingCard(r, formatRelativeTime)).join('')}
           </div>
         </section>`
      : '';

  const hubsHtml =
    relatedPages.length > 0
      ? `<section class="mt-gutter-xl p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
           <h2 class="font-headline text-title-lg text-light-on-surface">Browse Directory Hubs</h2>
           <div class="flex flex-wrap gap-gutter-sm">
             ${relatedPages
               .map(
                 (rp) =>
                   `<a href="${escapeHtml(rp.slugPath)}" class="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-md">${escapeHtml(rp.h1)}</a>`
               )
               .join('')}
           </div>
         </section>`
      : '';

  const bodyHtml = `
    <section class="max-w-[1280px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      ${renderBreadcrumbs(breadcrumbs)}

      <!-- STEP 1 TOP BANNER -->
      <div id="step-1-box" class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border-2 border-[#EAB308] shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
        <div class="flex flex-col gap-1">
          <span class="self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF08A] text-[#713F12] font-mono text-mono-sm font-semibold">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">verified_user</span>
            <span>STEP 1: INVITE LINK READY</span>
          </span>
          <h2 class="font-headline text-title-lg text-light-on-surface">Read community overview below, then jump to Step 2 to join</h2>
          <p class="font-body text-body-md text-light-on-surface-variant">
            Verify rules, location, language, and safety details first—or scroll straight to the bottom invite button.
          </p>
        </div>
        <a id="go-to-step-2-btn" href="#step-2-join" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#FACC15] hover:bg-[#EAB308] text-[#181D1A] font-headline text-title-md font-bold shadow-sm transition-colors shrink-0">
          <span>GO TO STEP 2 TO JOIN ↓</span>
          <span class="click-hand-blink text-[18px]" aria-hidden="true">👆</span>
        </a>
      </div>

      <!-- AD SLOT 1: TOP LEADERBOARD -->
      ${adTopHtml}

      <!-- MIDDLE SECTION: COMMUNITY DETAILS + STICKY SIDEBAR AD -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div class="lg:col-span-8 flex flex-col gap-gutter-lg">
          <article class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
            <div class="flex flex-wrap items-center gap-gutter-sm">
              <span class="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">${escapeHtml(listing.platform)} · ${escapeHtml(listing.type)}</span>
              ${
                listing.verified
                  ? '<span class="inline-flex items-center gap-gutter-xs text-light-primary font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>Verified Link</span>'
                  : '<span class="inline-flex items-center gap-gutter-xs text-light-on-surface-variant font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">bolt</span>Active Listing</span>'
              }
              <span class="font-label text-label-md text-light-on-surface-variant">${escapeHtml(listing.category)}</span>
            </div>

            <h1 class="font-display text-display-lg-mobile md:text-headline-lg text-light-on-surface">${escapeHtml(listing.title)}</h1>

            <p class="font-body text-body-lg text-light-on-surface-variant">${escapeHtml(listing.description)}</p>

            ${(() => {
              const kwList = normalizeKeywords(listing.keywords || '');
              if (kwList.length === 0) return '';
              return `<div class="flex flex-wrap gap-1.5" aria-label="Community keywords">${kwList
                .map(
                  (kw) =>
                    `<span class="px-2.5 py-0.5 rounded-full bg-light-surface-container border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant">#${escapeHtml(kw)}</span>`
                )
                .join('')}</div>`;
            })()}

            <dl class="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <div>
                <dt class="font-label text-label-md text-light-on-surface-variant">Platform</dt>
                <dd class="font-headline text-title-md text-light-on-surface">${escapeHtml(listing.platform)}</dd>
              </div>
              <div>
                <dt class="font-label text-label-md text-light-on-surface-variant">Location</dt>
                <dd class="font-headline text-title-md text-light-on-surface">${escapeHtml(locationLabel)}</dd>
              </div>
              <div>
                <dt class="font-label text-label-md text-light-on-surface-variant">Language</dt>
                <dd class="font-headline text-title-md text-light-on-surface">${escapeHtml(listing.language)}</dd>
              </div>
              <div>
                <dt class="font-label text-label-md text-light-on-surface-variant">Posted</dt>
                <dd class="font-mono text-mono-sm text-light-on-surface mt-1">${escapeHtml(formatPostedWeeksAgo(listing.created_at))}</dd>
              </div>
              <div>
                <dt class="font-label text-label-md text-light-on-surface-variant">Freshness</dt>
                <dd class="font-mono text-mono-sm text-light-primary mt-1">Checked ${escapeHtml(formatRelativeTime(listing.last_checked_at))}</dd>
              </div>
              <div>
                <dt class="font-label text-label-md text-light-on-surface-variant">Active Retention</dt>
                <dd class="font-mono text-mono-sm text-light-on-surface-variant mt-1">${escapeHtml(listing.expires_at ? `Until ${String(listing.expires_at).slice(0, 10)}` : '6 months active')}</dd>
              </div>
            </dl>

            <div role="note" class="flex items-start gap-gutter-sm p-gutter-md rounded-md bg-warning-container text-on-warning-container border border-warning/20">
              <span class="material-symbols-outlined text-[20px] text-warning shrink-0 mt-0.5" aria-hidden="true">shield_person</span>
              <p class="font-body text-body-md">${escapeHtml(privacyNotice)}</p>
            </div>
          </article>

          <!-- AD SLOT 2: IN-ARTICLE RESPONSIVE -->
          ${adMidHtml}

          <!-- COMMUNITY GUIDELINES & JOINING INSTRUCTIONS -->
          <section class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
            <h2 class="font-headline text-headline-md text-light-on-surface">Community Guidelines &amp; Joining Checklist</h2>
            ${
              listing.rules_summary
                ? `<p class="font-body text-body-md text-light-on-surface-variant">${escapeHtml(listing.rules_summary)}</p>`
                : ''
            }
            <ul class="list-disc pl-6 space-y-2 font-body text-body-md text-light-on-surface-variant">
              <li>Stay on-topic inside <strong>${escapeHtml(listing.category)}</strong> discussions (${escapeHtml(listing.language)}).</li>
              <li>Do not post unsolicited affiliate spam, phishing links, or promotional forwards.</li>
              <li>Verify admin identities before joining side chats or sending payments.</li>
              <li>Use the <strong>STEP 2</strong> card below to open the official <code>${escapeHtml(listing.platform)}</code> invite link.</li>
            </ul>
          </section>

          ${faqHtml}

          <!-- AD SLOT 3: PRE-STEP-2 HIGH INTENT -->
          ${adPreJoinHtml}

          <!-- STEP 2 BELOW LAST: OFFICIAL VERIFIED JOIN LINK -->
          <section id="step-2-join" aria-labelledby="step-2-heading" class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border-2 border-[#EAB308] shadow-md flex flex-col gap-gutter-md">
            <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF08A] text-[#713F12] font-mono text-mono-sm font-semibold">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">lock_open</span>
                <span>STEP 2: OFFICIAL VERIFIED JOIN LINK</span>
              </span>
              <span class="font-mono text-mono-sm text-light-primary">Status: ${escapeHtml(listing.status)}</span>
            </div>

            <h2 id="step-2-heading" class="font-headline text-headline-md text-light-on-surface">Ready to Join ${escapeHtml(listing.title)}</h2>

            <a id="detail-join-link" data-listing-id="${listing.id}" href="${escapeHtml(safeHref)}" target="_blank" rel="ugc nofollow noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-md bg-[#FACC15] hover:bg-[#EAB308] text-[#181D1A] font-headline text-title-lg font-bold shadow-sm transition-colors">
              <span>JOIN ${escapeHtml(platformUpper)} ${escapeHtml(typeUpper)} NOW ↗</span>
            </a>

            <div id="join-click-hint" class="flex flex-col items-center justify-center pt-1" aria-hidden="true">
              <span class="click-hand-blink text-[28px] leading-none">👆</span>
              <span class="font-label text-label-md text-light-on-surface-variant mt-1">Click the button above to join</span>
            </div>

            <div class="pt-gutter-sm border-t border-light-surface-container-high flex justify-end">
              <button id="detail-report-btn" type="button" data-listing-id="${listing.id}" class="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-error hover:border-light-error font-label text-label-md">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">flag</span>
                <span>Report Dead Link</span>
              </button>
            </div>
            <p id="detail-report-status" class="hidden font-body text-body-sm text-light-primary"></p>

            <details id="admin-growth-box" class="p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <summary class="cursor-pointer font-label text-label-md text-light-on-surface">Group Admin? Share to Boost Rank &amp; Get Verified Badge</summary>
              <div class="mt-2 flex flex-col gap-2">
                <p class="font-body text-body-sm text-light-on-surface-variant">
                  Share your referral boost URL inside your community—every member visit bumps your listing rank automatically:
                </p>
                <div class="flex flex-wrap gap-2">
                  <a href="${escapeHtml(`https://wa.me/?text=${encodeURIComponent(`Join ${listing.title} (${listing.platform}) verified on JoinGroupLinks.com: ${baseUrl}/r/${listing.id}`)}`)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container">
                    <span>Share on WhatsApp to Boost Rank</span>
                  </a>
                  <button id="copy-badge-btn" type="button" data-badge-text="${escapeHtml(`Featured on JoinGroupLinks.com — Verified Community: ${baseUrl}/r/${listing.id}`)}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:border-light-primary">
                    <span>Copy Verified Group Badge</span>
                  </button>
                </div>
                <p id="copy-badge-status" class="hidden font-body text-body-sm text-light-primary"></p>
              </div>
            </details>
          </section>

          <!-- AD SLOT 5: POST-JOIN BANNER -->
          ${adPostJoinHtml}
        </div>

        <!-- RIGHT SIDEBAR: STICKY ADS + QUICK NAVIGATION -->
        <aside class="lg:col-span-4 lg:sticky lg:top-20 flex flex-col gap-gutter-md">
          ${adSidebarHtml}

          <div class="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-sm">
            <h3 class="font-headline text-title-md text-light-on-surface">Quick Step Jump</h3>
            <p class="font-body text-body-sm text-light-on-surface-variant">
              Skip straight down to the official ${escapeHtml(listing.platform)} invite link at Step 2.
            </p>
            <a id="sidebar-step-2-btn" href="#step-2-join" class="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-[#FACC15] hover:bg-[#EAB308] text-[#181D1A] font-label text-label-lg font-bold transition-colors">
              <span>STEP 2 · Join Here ↓</span>
              <span class="click-hand-blink text-[16px]" aria-hidden="true">👆</span>
            </a>
          </div>
        </aside>
      </div>

      ${reviewsHtml}
      ${relatedHtml}
      ${hubsHtml}
    </section>

    <!-- RIGHT-SIDE FLOATING SCROLL HELPER RAIL -->
    <nav id="right-page-scroll-rail" aria-label="Quick step navigation" class="fixed bottom-[17rem] right-2.5 sm:top-24 sm:bottom-auto sm:translate-y-0 sm:right-5 z-40 flex flex-col items-center gap-1.5 p-2 rounded-lg bg-light-surface-container-lowest/95 border border-light-outline-variant shadow-lg backdrop-blur-sm">
      <a id="rail-step-1-btn" href="#step-1-box" class="px-2 py-1 rounded bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface font-mono text-[11px] font-semibold">
        STEP 1
      </a>
      <div aria-hidden="true" class="hidden sm:block w-1.5 h-24 rounded-full bg-light-surface-container-high overflow-hidden">
        <div id="rail-progress-bar" class="w-full bg-[#EAB308] rounded-full transition-all duration-150" style="height: 15%;"></div>
      </div>
      <a id="rail-step-2-btn" href="#step-2-join" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#FACC15] hover:bg-[#EAB308] text-[#181D1A] font-label text-[11px] font-bold shadow-sm whitespace-nowrap">
        <span>STEP 2 · Join Here</span>
        <span class="click-hand-blink text-[13px]" aria-hidden="true">👆</span>
      </a>
    </nav>
  `;

  const jsonLdList = [buildBreadcrumbJsonLd(baseUrl, breadcrumbs)];
  const ratingJsonLd = buildAggregateRatingJsonLd(baseUrl, listing, reviews);
  if (ratingJsonLd) jsonLdList.push(ratingJsonLd);

  return renderLayout({
    title,
    description,
    canonicalUrl,
    robots,
    jsonLdList,
    bodyHtml,
    includeGroupScript: true,
    adsenseClient: adClient
  });
}

function formatInlineMarkdown(escapedLine) {
  return escapedLine
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, rawHref) => {
      const href = rawHref.trim();
      const isRelative = href.startsWith('/') && !href.startsWith('//');
      const isHttps = href.startsWith('https://');
      const hasUnsafeChars = /[\s<>"']/.test(href);
      const safe = !hasUnsafeChars && (isRelative || isHttps) ? href : '#';
      const external = safe.startsWith('https://') ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${safe}"${external} class="text-light-primary underline hover:text-light-primary-container">${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-light-on-surface">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-light-surface-container font-mono text-mono-sm">$1</code>');
}

function renderSafeMarkdown(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const out = [];
  let listTag = null;
  let tableRows = [];

  function closeList() {
    if (listTag) {
      out.push(`</${listTag}>`);
      listTag = null;
    }
  }

  function flushTable() {
    if (tableRows.length === 0) return;
    const rows = tableRows
      .map((r) =>
        r
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim())
      )
      .filter((cells) => cells.length > 0 && !cells.every((c) => /^:?-{2,}:?$/.test(c)));
    if (rows.length > 0) {
      const [head, ...body] = rows;
      out.push('<div class="overflow-x-auto my-2"><table class="w-full text-left border-collapse border border-light-outline-variant rounded-md">');
      out.push(
        `<thead class="bg-light-surface-container-low"><tr>${head
          .map((h) => `<th class="px-3 py-2 border-b border-light-outline-variant font-label text-label-md text-light-on-surface">${formatInlineMarkdown(escapeHtml(h))}</th>`)
          .join('')}</tr></thead>`
      );
      if (body.length > 0) {
        out.push(
          `<tbody>${body
            .map(
              (r) =>
                `<tr class="border-b border-light-surface-container-high">${r
                  .map((c) => `<td class="px-3 py-2 font-body text-body-md text-light-on-surface-variant">${formatInlineMarkdown(escapeHtml(c))}</td>`)
                  .join('')}</tr>`
            )
            .join('')}</tbody>`
        );
      }
      out.push('</table></div>');
    }
    tableRows = [];
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      flushTable();
      continue;
    }
    if (line.startsWith('|') && line.includes('|', 1)) {
      closeList();
      tableRows.push(line);
      continue;
    }
    flushTable();
    if (line.startsWith('## ')) {
      closeList();
      out.push(`<h2 class="font-headline text-headline-md text-light-on-surface mt-gutter-md">${formatInlineMarkdown(escapeHtml(line.slice(3)))}</h2>`);
    } else if (line.startsWith('### ')) {
      closeList();
      out.push(`<h3 class="font-headline text-title-lg text-light-on-surface mt-gutter-sm">${formatInlineMarkdown(escapeHtml(line.slice(4)))}</h3>`);
    } else if (line.startsWith('- ')) {
      if (listTag !== 'ul') {
        closeList();
        out.push('<ul class="list-disc pl-6 space-y-2 text-light-on-surface-variant font-body text-body-lg">');
        listTag = 'ul';
      }
      out.push(`<li>${formatInlineMarkdown(escapeHtml(line.slice(2)))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (listTag !== 'ol') {
        closeList();
        out.push('<ol class="list-decimal pl-6 space-y-2 text-light-on-surface-variant font-body text-body-lg">');
        listTag = 'ol';
      }
      out.push(`<li>${formatInlineMarkdown(escapeHtml(line.replace(/^\d+\.\s+/, '')))}</li>`);
    } else {
      closeList();
      out.push(`<p class="font-body text-body-lg text-light-on-surface-variant leading-relaxed">${formatInlineMarkdown(escapeHtml(line))}</p>`);
    }
  }
  closeList();
  flushTable();
  return out.join('\n');
}

function renderGuidesIndexHtml({ baseUrl, articles, relatedPages }) {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Guides & Safety', path: '/guides/' }
  ];
  const canonicalUrl = `${baseUrl}/guides/`;
  const cards =
    articles.length > 0
      ? articles
          .map(
            (a) => `
          <article class="flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-outline">
            <div class="flex flex-col gap-gutter-xs">
              <span class="self-start px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">${escapeHtml(a.category)}</span>
              <h2 class="font-headline text-title-lg text-light-on-surface">
                <a href="/guides/${escapeHtml(a.slug)}/" class="hover:text-light-primary">${escapeHtml(a.title)}</a>
              </h2>
              <p class="font-body text-body-md text-light-on-surface-variant">${escapeHtml(a.excerpt)}</p>
            </div>
            <div class="flex items-center justify-between pt-gutter-sm border-t border-light-surface-container-high font-mono text-mono-sm text-light-on-surface-variant">
              <span>${escapeHtml(a.author)}</span>
              <a href="/guides/${escapeHtml(a.slug)}/" class="font-label text-label-md text-light-primary hover:underline">Read Guide →</a>
            </div>
          </article>`
          )
          .join('')
      : '<p class="col-span-full font-body text-body-md text-light-on-surface-variant">No editorial guides published yet.</p>';

  const hubsHtml =
    relatedPages.length > 0
      ? `<section class="mt-gutter-xl p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
           <h2 class="font-headline text-title-lg text-light-on-surface">Explore Verified Hubs</h2>
           <div class="flex flex-wrap gap-gutter-sm">
             ${relatedPages
               .map(
                 (rp) =>
                   `<a href="${escapeHtml(rp.slugPath)}" class="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-md">${escapeHtml(rp.h1)}</a>`
               )
               .join('')}
           </div>
         </section>`
      : '';

  const bodyHtml = `
    <section class="bg-gradient-to-br from-light-surface-container-lowest via-light-surface-container-low to-light-secondary-container border-b border-light-outline-variant py-gutter-xl">
      <div class="max-w-[1280px] mx-auto px-page-margin flex flex-col gap-gutter-md">
        ${renderBreadcrumbs(breadcrumbs)}
        <h1 class="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">Community Guides &amp; Safety Resources</h1>
        <p class="font-body text-body-lg text-light-on-surface-variant max-w-3xl">Practical guides on protecting phone privacy, verifying invite links, and finding active regional communities.</p>
      </div>
    </section>
    <section class="max-w-[1280px] mx-auto px-page-margin py-gutter-xl">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">${cards}</div>
      ${hubsHtml}
    </section>
  `;

  return renderLayout({
    title: 'Community Guides & Safety Resources — Join Group Link',
    description: 'Editorial guides on WhatsApp Channels vs Groups privacy, invite verification, and top verified regional communities.',
    canonicalUrl,
    robots: 'index, follow',
    jsonLdList: [buildBreadcrumbJsonLd(baseUrl, breadcrumbs)],
    bodyHtml
  });
}

function renderGuideDetailPageHtml({
  baseUrl,
  article,
  relatedArticles,
  relatedPages,
  relatedListings = [],
  formatRelativeTime = (v) => String(v || ''),
  totalStats = null,
  adsense = {}
}) {
  const canonicalPath = `/guides/${article.slug}/`;
  const canonicalUrl = `${baseUrl}${canonicalPath}`;
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Guides', path: '/guides/' },
    { name: article.title, path: canonicalPath }
  ];
  const wordCount = String(article.body_markdown || '').trim().split(/\s+/).filter(Boolean).length;
  const readMins = Math.max(4, Math.ceil(wordCount / 180));
  const adClient = adsense.clientId || '';
  const guideAdTopHtml = renderAdSlot({
    id: 'guide-ad-top',
    placement: 'Guide Top Contextual Display',
    format: 'horizontal',
    clientId: adClient,
    slotId: adsense.slotTop || '',
    minHeightClass: 'min-h-[100px]'
  });
  const guideAdBottomHtml = renderAdSlot({
    id: 'guide-ad-bottom',
    placement: 'Guide In-Content Responsive',
    format: 'auto',
    clientId: adClient,
    slotId: adsense.slotMid || adsense.slotTop || '',
    minHeightClass: 'min-h-[250px]'
  });

  let faqs = [];
  try {
    faqs = JSON.parse(article.faq_json || '[]');
  } catch {
    faqs = [];
  }

  const geoBox = article.geo_answer
    ? `<section aria-label="Quick Answer" class="p-gutter-md rounded-md bg-light-secondary-container/40 border border-light-primary/20">
         <h2 class="font-label text-label-md text-light-primary uppercase tracking-wide">Quick Answer · Key Takeaways</h2>
         <p class="font-body text-body-md text-light-on-surface mt-1">${escapeHtml(article.geo_answer)}</p>
       </section>`
    : '';

  const roadmapShowcaseHtml =
    article.slug === 'whatsapp-group-links-2027'
      ? `<section aria-label="2027 Directory Growth Roadmap" class="p-gutter-lg rounded-lg bg-gradient-to-br from-light-surface-container-lowest to-light-secondary-container/30 border border-light-outline-variant flex flex-col gap-gutter-md">
           <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
             <div>
               <h2 class="font-headline text-title-lg text-light-on-surface">2027 Directory Growth Roadmap</h2>
               <p class="font-body text-body-sm text-light-on-surface-variant mt-1">
                 Proposed multi-phase targets for JoinGroupLinks.com in 2027 (roadmap ambitions, not pre-verified target totals).
               </p>
             </div>
             ${
               totalStats
                 ? `<span class="px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm">Live now: ${Number(totalStats.totalActive || 0).toLocaleString('en-US')} active links · ${Number(totalStats.totalCountries || 0)} countries</span>`
                 : ''
             }
           </div>
           <div class="grid grid-cols-2 md:grid-cols-4 gap-gutter-sm">
             <div class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
               <div class="font-display text-headline-md text-light-primary tabular-nums">10,000+</div>
               <div class="font-label text-label-md text-light-on-surface-variant mt-1">Group listing target</div>
             </div>
             <div class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
               <div class="font-display text-headline-md text-light-primary tabular-nums">500+</div>
               <div class="font-label text-label-md text-light-on-surface-variant mt-1">SEO guides target</div>
             </div>
             <div class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
               <div class="font-display text-headline-md text-light-primary tabular-nums">100+</div>
               <div class="font-label text-label-md text-light-on-surface-variant mt-1">Location hubs target</div>
             </div>
             <div class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
               <div class="font-display text-headline-md text-light-primary tabular-nums">200+</div>
               <div class="font-label text-label-md text-light-on-surface-variant mt-1">Categories supported</div>
             </div>
           </div>
         </section>`
      : '';

  const verifiedListingsHtml =
    relatedListings.length > 0
      ? `<section aria-label="Verified Public Groups Related to This Topic" class="mt-gutter-md flex flex-col gap-gutter-md">
           <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
             <div>
               <h2 class="font-headline text-title-lg text-light-on-surface">Verified Public Groups Related to This Topic</h2>
               <p class="font-body text-body-sm text-light-on-surface-variant">Reviewed &amp; Domain-Validated active communities from JoinGroupLinks.com</p>
             </div>
             <a href="/" class="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container shrink-0">
               <span>Browse All Active Groups</span>
               <span aria-hidden="true">→</span>
             </a>
           </div>
           <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
             ${relatedListings.map((item) => renderListingCard(item, formatRelativeTime)).join('')}
           </div>
         </section>`
      : '';

  const faqBox =
    faqs.length > 0
      ? `<section class="mt-gutter-md flex flex-col gap-gutter-sm">
           <h2 class="font-headline text-title-lg text-light-on-surface">Frequently Asked Questions</h2>
           <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
             ${faqs
               .map(
                 (f) => `
               <article class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
                 <h3 class="font-headline text-title-md text-light-on-surface">${escapeHtml(f.q)}</h3>
                 <p class="font-body text-body-sm text-light-on-surface-variant mt-1">${escapeHtml(f.a)}</p>
               </article>`
               )
               .join('')}
           </div>
         </section>`
      : '';

  const exploreLinks = [
    { href: '/', label: 'Browse Live Public Groups Directory' },
    { href: '/guides/find-best-whatsapp-groups-india/', label: 'How to Find Best WhatsApp Groups in India' },
    { href: '/guides/whatsapp-groups-for-students/', label: 'Best WhatsApp Groups for Students' },
    { href: '/guides/whatsapp-groups-for-job-updates-india/', label: 'WhatsApp Groups for Job Updates' },
    { href: '/guides/whatsapp-groups-for-business-owners/', label: 'Best WhatsApp Groups for Business Owners' },
    { href: '/guides/whatsapp-groups-for-coding-programming/', label: 'WhatsApp Groups for Coding & Programming' },
    { href: '/guides/tamil-nadu-whatsapp-groups/', label: 'Tamil Nadu WhatsApp Groups Hub' },
    { href: '/guides/whatsapp-group-safety-tips/', label: 'WhatsApp Group Safety Tips & Rules' },
    { href: '/guides/how-to-join-whatsapp-group-link/', label: 'How to Join a WhatsApp Group Link' },
    { href: '/?submit=1', label: 'Submit Your Group Free' }
  ];

  const bodyHtml = `
    <article class="max-w-[920px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-md">
      ${renderBreadcrumbs(breadcrumbs)}
      <div class="flex flex-wrap items-center gap-gutter-sm">
        <span class="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">${escapeHtml(article.category)}</span>
        <span class="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-on-surface-variant">India &amp; 56+ Countries · English · 2026–2027 Guide</span>
      </div>
      <h1 class="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">${escapeHtml(article.title)}</h1>
      <div class="font-mono text-mono-sm text-light-on-surface-variant">
        By ${escapeHtml(article.author)} · Published ${escapeHtml(String(article.published_at || article.created_at).slice(0, 10))} · Updated ${escapeHtml(String(article.updated_at).slice(0, 10))} · ${readMins} min read
      </div>
      ${geoBox}
      ${guideAdTopHtml}
      <div class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
        ${renderSafeMarkdown(article.body_markdown)}
      </div>
      ${roadmapShowcaseHtml}
      ${guideAdBottomHtml}
      ${verifiedListingsHtml}
      ${faqBox}

      <section aria-label="Editorial author and policy" class="mt-gutter-md p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
        <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 class="font-headline text-title-md text-light-on-surface">${escapeHtml(article.author)}</h2>
            <p class="font-label text-label-md text-light-on-surface-variant">Global &amp; India Directory Research Desk</p>
          </div>
          <a href="/about/" class="font-label text-label-md text-light-primary hover:underline">About &amp; Editorial Policy →</a>
        </div>
        <p class="font-body text-body-sm text-light-on-surface-variant">
          Editorial Note: Group invitation links, participant limits, and messaging app settings are subject to platform updates and group admin rules. JoinGroupLinks.com does not endorse financial, employment, or commercial offers shared inside third-party communities.
        </p>
      </section>

      <section aria-label="Sources and Official References" class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
        <h2 class="font-headline text-title-md text-light-on-surface">Sources &amp; Official References</h2>
        <ul class="list-disc pl-5 flex flex-col gap-1 font-body text-body-sm text-light-on-surface-variant">
          <li><a href="https://faq.whatsapp.com/" target="_blank" rel="noopener noreferrer" class="text-light-primary hover:underline">WhatsApp Help Center – Groups &amp; Privacy Settings</a> — Official guide to group member limits, invite links, and privacy protection.</li>
          <li><a href="/guides/whatsapp-group-safety-tips/" class="text-light-primary hover:underline">JoinGroupLinks.com Community Safety Guidelines</a> — Independent directory review, zero-scam policy, and link moderation standards.</li>
        </ul>
      </section>

      <section aria-label="Explore Categories and Related Guides" class="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
        <h2 class="font-headline text-title-md text-light-on-surface">Explore Categories &amp; Related Guides</h2>
        <div class="flex flex-wrap gap-gutter-xs">
          ${exploreLinks
            .map(
              (item) =>
                `<a href="${escapeHtml(item.href)}" class="px-gutter-sm py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md hover:border-light-primary hover:text-light-primary">${escapeHtml(item.label)}</a>`
            )
            .join('')}
        </div>
      </section>

      ${
        relatedArticles.length > 0
          ? `<section class="mt-gutter-md flex flex-col gap-gutter-sm">
               <h2 class="font-headline text-title-lg text-light-on-surface">More Community Guides</h2>
               <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                 ${relatedArticles
                   .map(
                     (ra) => `
                   <a href="/guides/${escapeHtml(ra.slug)}/" class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary">
                     <div class="font-headline text-title-md text-light-on-surface">${escapeHtml(ra.title)}</div>
                     <p class="font-body text-body-sm text-light-on-surface-variant mt-1">${escapeHtml(ra.excerpt)}</p>
                   </a>`
                   )
                   .join('')}
               </div>
             </section>`
          : ''
      }

      ${
        relatedPages.length > 0
          ? `<section class="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center gap-gutter-sm">
               <span class="font-label text-label-md text-light-on-surface">Directory Hubs:</span>
               ${relatedPages
                 .map(
                   (rp) =>
                     `<a href="${escapeHtml(rp.slugPath)}" class="px-gutter-sm py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md hover:border-light-primary hover:text-light-primary">${escapeHtml(rp.h1)}</a>`
                 )
                 .join('')}
             </section>`
          : ''
      }

      <div class="flex flex-wrap items-center gap-2 font-mono text-mono-sm text-light-on-surface-variant">
        <span>#WhatsAppGroupLinks</span>
        <span>#WhatsAppGroups2027</span>
        <span>#IndiaWhatsAppGroups</span>
        <span>#ActiveWhatsAppGroups</span>
        <span>#JoinGroupLinks</span>
      </div>

      <section aria-label="Safety Reminder" class="p-gutter-md rounded-md bg-warning-container text-on-warning-container border border-warning/20 font-body text-body-sm">
        <strong>Safety Note:</strong> Never share OTPs, banking passwords, or personal documents in public chats. Official directory pages use <code>joingrouplinks.com</code>—always verify invite domains before joining.
      </section>
    </article>
  `;

  const jsonLdList = [buildBreadcrumbJsonLd(baseUrl, breadcrumbs), buildArticleJsonLd(baseUrl, article)];
  const artFaqLd = buildFaqPageJsonLd(faqs);
  if (artFaqLd) jsonLdList.push(artFaqLd);

  return renderLayout({
    title: article.seo_title || article.title,
    description: article.meta_description || article.excerpt,
    canonicalUrl,
    robots: article.status === 'published' ? 'index, follow' : 'noindex, nofollow',
    jsonLdList,
    bodyHtml,
    includeGroupScript: true,
    adsenseClient: adClient
  });
}

function renderTrustPageHtml({ baseUrl, pageKey }) {
  const trustPages = {
    about: {
      path: '/about/',
      title: 'About & Editorial Policy — JoinGroupLinks.com',
      description: 'Learn about JoinGroupLinks.com (joingrouplink.com), our editorial verification standards, zero-scam policy, and global community discovery guidelines.',
      heading: 'About JoinGroupLinks.com & Editorial Policy',
      paragraphs: [
        'JoinGroupLinks.com (also branded as joingrouplink.com) is an independent, curated community discovery directory built to help visitors across India and 50+ countries find active, topic-specific communities on WhatsApp, Telegram, Arattai, Discord, Signal, and Slack.',
        'Every public listing is screened against invite-domain allowlists, keyword risk filters, and regular availability sweeps. Submitted groups include visible metadata—platform, category, country, language, posted age in weeks, and last verification timestamp.',
        'Editorial Standards: JoinGroupLinks.com never charges users to join public communities, does not fabricate member counts or fake invite links, and removes revoked or spam-reported invitations promptly. We are independent and not affiliated with WhatsApp, Meta Platforms Inc., Telegram, or Arattai.'
      ]
    },
    'privacy-policy': {
      path: '/privacy-policy/',
      title: 'Privacy Policy — JoinGroupLinks.com',
      description: 'Privacy Policy explaining how JoinGroupLinks.com handles public community directory browsing, submissions, cookies, and Google AdSense disclosures.',
      heading: 'Privacy Policy',
      paragraphs: [
        'Visitors can browse, search, filter, and open public community invitations on JoinGroupLinks.com without creating an account or submitting personal contact information.',
        'When a group administrator submits a public invite link, only the submitted community metadata (title, platform, category, country, language, keywords, description, and invite URL) is stored for directory display and safety review.',
        'We do not publish personal phone numbers or private chat logs. Standard server logs and optional privacy-respecting analytics/advertising partners (such as Google AdSense when configured) operate strictly to maintain service security, anti-spam rate limits, and relevant content delivery.'
      ]
    },
    terms: {
      path: '/terms/',
      title: 'Terms of Use — JoinGroupLinks.com',
      description: 'Terms and acceptable use guidelines for browsing and submitting public group links on JoinGroupLinks.com.',
      heading: 'Terms of Use',
      paragraphs: [
        'By accessing JoinGroupLinks.com, you agree to browse responsibly and comply with applicable laws and each messaging platform’s Terms of Service.',
        'Community administrators submitting public links confirm that the invitation URL is intentionally shared for public discovery and does not promote fraud, impersonation, malware, phishing, or illegal content.',
        'JoinGroupLinks.com reserves the right to unlist, archive, or block any group or channel link that generates user safety reports, becomes inactive, or violates our zero-scam guidelines.'
      ]
    },
    disclaimer: {
      path: '/disclaimer/',
      title: 'Disclaimer — JoinGroupLinks.com',
      description: 'Independent platform disclaimer and third-party community notice for JoinGroupLinks.com.',
      heading: 'Independent Platform Disclaimer',
      paragraphs: [
        'JoinGroupLinks.com is an independent online directory and is not affiliated with, endorsed by, or sponsored by WhatsApp LLC, Meta Platforms Inc., Telegram Messenger Inc., Zoho Arattai, Discord, Signal, or Slack.',
        'All listed third-party groups and channels are owned and moderated exclusively by their respective administrators. JoinGroupLinks.com cannot control messages posted inside external chats.',
        'Users are strongly advised never to share OTPs, banking passwords, UPI PINs, registration fees, or sensitive personal documents in public chats. Use the Report Dead Link tool on any listing page if you encounter an invalid or unsafe community.'
      ]
    }
  };
  const info = trustPages[pageKey] || trustPages.about;
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: info.heading, path: info.path }
  ];
  const bodyHtml = `
    <article class="max-w-[900px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-md">
      ${renderBreadcrumbs(breadcrumbs)}
      <span class="self-start px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">Trust &amp; Governance</span>
      <h1 class="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">${escapeHtml(info.heading)}</h1>
      <div class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
        ${info.paragraphs.map((p) => `<p class="font-body text-body-lg text-light-on-surface-variant leading-relaxed">${escapeHtml(p)}</p>`).join('')}
      </div>
      <div class="flex flex-wrap gap-gutter-sm pt-gutter-sm">
        <a href="/" class="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container">Browse Directory</a>
        <a href="/guides/whatsapp-group-links-2027/" class="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:border-light-primary">2027 WhatsApp Groups Guide</a>
        <a href="/guides/whatsapp-group-safety-tips/" class="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:border-light-primary">Safety Guidelines</a>
      </div>
    </article>
  `;
  return renderLayout({
    title: info.title,
    description: info.description,
    canonicalUrl: `${baseUrl}${info.path}`,
    robots: 'index, follow',
    jsonLdList: [buildBreadcrumbJsonLd(baseUrl, breadcrumbs)],
    bodyHtml
  });
}

function renderNotFoundHtml({ baseUrl, requestedPath }) {
  return renderLayout({
    title: 'Page Not Found — Join Group Link',
    description: 'The requested community or directory page could not be found.',
    canonicalUrl: `${baseUrl}${requestedPath}`,
    robots: 'noindex, nofollow',
    bodyHtml: `
      <section class="max-w-[1280px] mx-auto px-page-margin py-section text-center flex flex-col items-center gap-gutter-md">
        <span class="material-symbols-outlined text-[48px] text-light-on-surface-variant" aria-hidden="true">search_off</span>
        <h1 class="font-display text-headline-lg text-light-on-surface">Community or Page Not Found</h1>
        <p class="font-body text-body-lg text-light-on-surface-variant max-w-md">
          This group link may have been archived, revoked, or moved. Explore verified active communities in the directory.
        </p>
        <a href="/" class="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">
          Back to Directory
        </a>
      </section>
    `
  });
}

module.exports = {
  renderSeoLandingPageHtml,
  renderGroupDetailPageHtml,
  renderGuidesIndexHtml,
  renderGuideDetailPageHtml,
  renderTrustPageHtml,
  renderNotFoundHtml
};
