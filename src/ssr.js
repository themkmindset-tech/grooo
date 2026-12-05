'use strict';

const { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildFaqPageJsonLd, buildArticleJsonLd, buildAggregateRatingJsonLd } = require('./seo');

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

function renderLayout({ title, description, canonicalUrl, robots, jsonLdList = [], bodyHtml, includeGroupScript = false }) {
  const jsonLdScripts = jsonLdList
    .map((j) => `<script type="application/ld+json">${safeJsonLd(j)}</script>`)
    .join('\n  ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${escapeHtml(robots)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:site_name" content="Join Group Link">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  ${jsonLdScripts}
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
  </style>
</head>
<body class="bg-light-surface text-light-on-surface font-body antialiased">
  <div class="min-h-screen flex flex-col">
    <header class="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div class="max-w-[1280px] mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        <a href="/" class="flex items-center gap-gutter-sm text-light-on-surface hover:text-light-primary transition-colors">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded bg-gradient-to-br from-light-primary to-light-primary-container text-light-on-primary">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">forum</span>
          </span>
          <span class="font-headline text-title-lg">Join Group Link</span>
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
          <span class="font-headline text-title-md text-light-on-surface">Join Group Link</span>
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
  const verifiedHtml = item.verified
    ? `<span class="inline-flex items-center gap-gutter-xs text-light-primary font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>Verified</span>`
    : `<span class="inline-flex items-center gap-gutter-xs text-light-on-surface-variant font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">bolt</span>Active</span>`;

  return `
    <article class="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-outline transition-colors">
      <div class="flex flex-col gap-gutter-sm">
        <header class="flex items-start justify-between gap-gutter-sm">
          <div class="flex flex-col gap-gutter-xs">
            <div class="flex items-center gap-gutter-sm flex-wrap">
              <span class="px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${badgeClass}">${escapeHtml(item.platform)} · ${escapeHtml(item.type)}</span>
              ${verifiedHtml}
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
          ${escapeHtml(item.country)} · ${escapeHtml(item.language)} · ${escapeHtml(formatRelativeTime(item.last_checked_at))}
        </div>
        <a href="${escapeHtml(detailPath)}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-md hover:from-light-primary-container hover:to-light-primary shrink-0">
          <span>View &amp; Join</span>
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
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

function renderSeoLandingPageHtml({ baseUrl, page, listings, indexability, relatedPages, formatRelativeTime }) {
  const breadcrumbs = buildPageBreadcrumbs(page);
  const canonicalUrl = `${baseUrl}${page.slug_path}`;
  const robots = indexability.indexable ? 'index, follow' : 'noindex, follow';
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

  const faqHtml =
    faqs.length > 0
      ? `<section class="mt-gutter-xl flex flex-col gap-gutter-md">
           <h2 class="font-headline text-headline-md text-light-on-surface">Frequently Asked Questions</h2>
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
           <h2 class="font-headline text-title-lg text-light-on-surface">Explore Related Communities</h2>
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
         <h2 class="font-label text-label-md text-light-primary uppercase tracking-wide">Quick Answer</h2>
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
        <div class="flex flex-wrap items-center gap-gutter-sm font-mono text-mono-sm text-light-on-surface-variant">
          <span>${listings.length} active ${listings.length === 1 ? 'listing' : 'listings'}</span>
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
    bodyHtml
  });
}

function renderGroupDetailPageHtml({ baseUrl, listing, platformHubPath = '/', reviews = [], relatedListings, relatedPages, formatRelativeTime }) {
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
  const privacyNotice = isChannel
    ? `${listing.platform} Channels keep your phone number private from admins and other followers.`
    : `Public ${listing.platform} groups may expose your phone number or profile to other members. Never share OTPs, passwords, or banking details.`;

  const safeHref = listing.url.startsWith('https://') ? listing.url : '#';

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
    <section class="max-w-[1280px] mx-auto px-page-margin py-gutter-xl">
      ${renderBreadcrumbs(breadcrumbs)}

      <div class="mt-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <article class="lg:col-span-8 p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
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

          <dl class="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
            <div>
              <dt class="font-label text-label-md text-light-on-surface-variant">Platform</dt>
              <dd class="font-headline text-title-md text-light-on-surface">${escapeHtml(listing.platform)}</dd>
            </div>
            <div>
              <dt class="font-label text-label-md text-light-on-surface-variant">Country</dt>
              <dd class="font-headline text-title-md text-light-on-surface">${escapeHtml(listing.country)}</dd>
            </div>
            <div>
              <dt class="font-label text-label-md text-light-on-surface-variant">Language</dt>
              <dd class="font-headline text-title-md text-light-on-surface">${escapeHtml(listing.language)}</dd>
            </div>
            <div>
              <dt class="font-label text-label-md text-light-on-surface-variant">Freshness</dt>
              <dd class="font-mono text-mono-sm text-light-primary mt-1">Checked ${escapeHtml(formatRelativeTime(listing.last_checked_at))}</dd>
            </div>
          </dl>

          <div role="note" class="flex items-start gap-gutter-sm p-gutter-md rounded-md bg-warning-container text-on-warning-container border border-warning/20">
            <span class="material-symbols-outlined text-[20px] text-warning shrink-0 mt-0.5" aria-hidden="true">shield_person</span>
            <p class="font-body text-body-md">${escapeHtml(privacyNotice)}</p>
          </div>
        </article>

        <aside class="lg:col-span-4 p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
          <h2 class="font-headline text-title-lg text-light-on-surface">Invite Link Preview</h2>
          <div class="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface break-all">
            ${escapeHtml(listing.url)}
          </div>
          <a id="detail-join-link" data-listing-id="${listing.id}" href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-lg hover:from-light-primary-container hover:to-light-primary">
            <span>${isChannel ? `Follow on ${escapeHtml(listing.platform)}` : `Join ${escapeHtml(listing.platform)} ${escapeHtml(listing.type)}`}</span>
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_outward</span>
          </a>
          <div class="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
            <span class="font-label text-label-md text-light-on-surface">Admin Share &amp; Verified Link</span>
            <input type="text" readonly value="${escapeHtml(canonicalUrl)}" aria-label="Canonical listing URL" class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm px-2 py-1 text-light-on-surface">
          </div>
          <button id="detail-report-btn" type="button" data-listing-id="${listing.id}" class="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-error hover:border-light-error font-label text-label-md">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">flag</span>
            <span>Report Dead or Spam Link</span>
          </button>
          <p id="detail-report-status" class="hidden font-body text-body-sm text-light-primary"></p>
        </aside>
      </div>

      ${reviewsHtml}
      ${relatedHtml}
      ${hubsHtml}
    </section>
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
    includeGroupScript: true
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
  let inList = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }
    if (line.startsWith('## ')) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<h2 class="font-headline text-headline-md text-light-on-surface mt-gutter-md">${formatInlineMarkdown(escapeHtml(line.slice(3)))}</h2>`);
    } else if (line.startsWith('### ')) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<h3 class="font-headline text-title-lg text-light-on-surface mt-gutter-sm">${formatInlineMarkdown(escapeHtml(line.slice(4)))}</h3>`);
    } else if (line.startsWith('- ')) {
      if (!inList) {
        out.push('<ul class="list-disc pl-6 space-y-2 text-light-on-surface-variant font-body text-body-lg">');
        inList = true;
      }
      out.push(`<li>${formatInlineMarkdown(escapeHtml(line.slice(2)))}</li>`);
    } else {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<p class="font-body text-body-lg text-light-on-surface-variant leading-relaxed">${formatInlineMarkdown(escapeHtml(line))}</p>`);
    }
  }
  if (inList) out.push('</ul>');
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

function renderGuideDetailPageHtml({ baseUrl, article, relatedArticles, relatedPages }) {
  const canonicalPath = `/guides/${article.slug}/`;
  const canonicalUrl = `${baseUrl}${canonicalPath}`;
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Guides', path: '/guides/' },
    { name: article.title, path: canonicalPath }
  ];

  let faqs = [];
  try {
    faqs = JSON.parse(article.faq_json || '[]');
  } catch {
    faqs = [];
  }

  const geoBox = article.geo_answer
    ? `<section aria-label="Quick Answer" class="p-gutter-md rounded-md bg-light-secondary-container/40 border border-light-primary/20">
         <h2 class="font-label text-label-md text-light-primary uppercase tracking-wide">Quick Answer</h2>
         <p class="font-body text-body-md text-light-on-surface mt-1">${escapeHtml(article.geo_answer)}</p>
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

  const bodyHtml = `
    <article class="max-w-[900px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-md">
      ${renderBreadcrumbs(breadcrumbs)}
      <span class="self-start px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">${escapeHtml(article.category)}</span>
      <h1 class="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">${escapeHtml(article.title)}</h1>
      <div class="font-mono text-mono-sm text-light-on-surface-variant">
        By ${escapeHtml(article.author)} · Updated ${escapeHtml(String(article.updated_at).slice(0, 10))}
      </div>
      ${geoBox}
      <div class="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
        ${renderSafeMarkdown(article.body_markdown)}
      </div>
      ${faqBox}

      ${
        relatedArticles.length > 0
          ? `<section class="mt-gutter-lg flex flex-col gap-gutter-sm">
               <h2 class="font-headline text-title-lg text-light-on-surface">More Guides</h2>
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
          ? `<section class="mt-gutter-md p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center gap-gutter-sm">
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
  renderNotFoundHtml
};
