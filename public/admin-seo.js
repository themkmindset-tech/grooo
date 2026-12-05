'use strict';

(() => {
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function apiJson(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const json = await res.json().catch(() => ({ success: false, error: { message: 'Invalid response' } }));
    return { res, json };
  }

  let seoPagesCache = [];
  let articlesCache = [];

  const sectionTabs = document.querySelectorAll('.admin-section-tab');
  const panels = {
    listings: document.getElementById('panel-listings'),
    'seo-pages': document.getElementById('panel-seo-pages'),
    topics: document.getElementById('panel-topics'),
    articles: document.getElementById('panel-articles'),
    reviews: document.getElementById('panel-reviews'),
    quality: document.getElementById('panel-quality')
  };

  function switchSection(section) {
    sectionTabs.forEach((tab) => {
      const active = tab.getAttribute('data-admin-section') === section;
      tab.className = active
        ? 'admin-section-tab px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md'
        : 'admin-section-tab px-gutter-md py-gutter-xs rounded text-light-on-surface-variant hover:text-light-on-surface font-label text-label-md';
    });
    Object.entries(panels).forEach(([key, el]) => {
      if (!el) return;
      if (key === section) {
        el.classList.remove('hidden');
        el.classList.add('flex');
      } else {
        el.classList.add('hidden');
        el.classList.remove('flex');
      }
    });

    if (section === 'seo-pages') loadSeoPages();
    if (section === 'topics') loadTopics();
    if (section === 'articles') loadArticles();
    if (section === 'reviews') loadReviews();
    if (section === 'quality') loadQualityReport();
  }

  sectionTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchSection(tab.getAttribute('data-admin-section')));
  });

  // --- SEO PAGES & KEYWORD MAPPING ---
  const seoPageModal = document.getElementById('seo-page-modal');
  const seoPageForm = document.getElementById('seo-page-form');

  async function loadSeoPages() {
    const tbody = document.getElementById('seo-pages-tbody');
    const { res, json } = await apiJson('/api/v1/admin/seo/pages');
    if (!res.ok || !json.success) return;
    seoPagesCache = json.data.items;

    tbody.innerHTML = seoPagesCache
      .map((p) => {
        const idxBadge = p.indexable
          ? '<span class="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">INDEX</span>'
          : '<span class="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md">NOINDEX</span>';

        return `
          <tr class="hover:bg-light-surface-container-low/60">
            <td class="p-gutter-md">
              <a href="${escapeHtml(p.slugPath)}" target="_blank" rel="noopener noreferrer" class="font-mono text-mono-sm text-light-primary hover:underline">${escapeHtml(p.slugPath)}</a>
              <div class="font-headline text-title-md text-light-on-surface">${escapeHtml(p.h1)}</div>
            </td>
            <td class="p-gutter-md font-body text-body-sm">
              <div class="font-semibold text-light-on-surface">${escapeHtml(p.primaryKeyword)}</div>
              <div class="text-light-on-surface-variant">${escapeHtml(p.pageType)}</div>
            </td>
            <td class="p-gutter-md font-mono text-mono-sm tabular-nums">${p.matchingCount} / ${p.minListingsThreshold}</td>
            <td class="p-gutter-md">
              ${idxBadge}
              <div class="font-mono text-mono-sm text-light-on-surface-variant mt-1">${escapeHtml(p.indexStatus)} (${escapeHtml(p.indexabilityReason)})</div>
            </td>
            <td class="p-gutter-md font-mono text-mono-sm tabular-nums">${p.impressions} / ${p.clicks}</td>
            <td class="p-gutter-md text-right whitespace-nowrap">
              <button type="button" data-sp-edit="${p.id}" class="sp-edit-btn px-gutter-xs py-gutter-xs rounded text-light-on-surface-variant hover:bg-light-surface-container" title="Edit SEO Page"><span class="material-symbols-outlined text-[18px]">edit</span></button>
              <button type="button" data-sp-del="${p.id}" class="sp-del-btn px-gutter-xs py-gutter-xs rounded text-light-error hover:bg-light-error-container" title="Delete SEO Page"><span class="material-symbols-outlined text-[18px]">delete</span></button>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.sp-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openSeoPageModal(Number(btn.getAttribute('data-sp-edit'))));
    });
    tbody.querySelectorAll('.sp-del-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-sp-del'));
        if (!window.confirm('Delete this SEO landing page?')) return;
        const { res: delRes } = await apiJson(`/api/v1/admin/seo/pages/${id}`, { method: 'DELETE' });
        if (delRes.ok) loadSeoPages();
      });
    });
  }

  function openSeoPageModal(id = null) {
    document.getElementById('seo-page-error').classList.add('hidden');
    const draftBtn = document.getElementById('sp-generate-draft-btn');
    if (!id) {
      document.getElementById('seo-page-modal-title').textContent = 'New SEO Landing Page';
      document.getElementById('seo-page-id').value = '';
      seoPageForm.reset();
      document.getElementById('sp-threshold').value = '3';
      document.getElementById('sp-index').value = 'auto';
      draftBtn.classList.add('hidden');
    } else {
      const p = seoPagesCache.find((x) => x.id === id);
      if (!p) return;
      document.getElementById('seo-page-modal-title').textContent = `Edit ${p.slugPath}`;
      document.getElementById('seo-page-id').value = String(p.id);
      document.getElementById('sp-slug').value = p.slugPath;
      document.getElementById('sp-type').value = p.pageType;
      document.getElementById('sp-country').value = p.country;
      document.getElementById('sp-state').value = p.state || '';
      document.getElementById('sp-city').value = p.city || '';
      document.getElementById('sp-language').value = p.language;
      document.getElementById('sp-category').value = p.category;
      document.getElementById('sp-platform').value = p.platform;
      document.getElementById('sp-primary-kw').value = p.primaryKeyword;
      document.getElementById('sp-secondary-kw').value = p.secondaryKeywords;
      document.getElementById('sp-h1').value = p.h1;
      document.getElementById('sp-threshold').value = String(p.minListingsThreshold);
      document.getElementById('sp-index').value = p.indexStatus;
      document.getElementById('sp-title').value = p.seoTitle;
      document.getElementById('sp-meta').value = p.metaDescription;
      document.getElementById('sp-geo-answer').value = p.geoAnswer || '';
      document.getElementById('sp-intro').value = p.introCopy;
      draftBtn.classList.remove('hidden');
    }
    seoPageModal.classList.remove('hidden');
    seoPageModal.classList.add('flex');
  }

  document.getElementById('open-seo-page-modal').addEventListener('click', () => openSeoPageModal(null));
  document.getElementById('close-seo-page-modal').addEventListener('click', () => {
    seoPageModal.classList.add('hidden');
    seoPageModal.classList.remove('flex');
  });
  document.getElementById('cancel-seo-page-modal').addEventListener('click', () => {
    seoPageModal.classList.add('hidden');
    seoPageModal.classList.remove('flex');
  });

  document.getElementById('sp-generate-draft-btn').addEventListener('click', async () => {
    const id = document.getElementById('seo-page-id').value;
    if (!id) return;
    const { res, json } = await apiJson(`/api/v1/admin/seo/pages/${id}/generate-draft`, { method: 'POST', body: '{}' });
    if (res.ok && json.success) {
      const d = json.data.draft;
      document.getElementById('sp-title').value = d.seoTitle;
      document.getElementById('sp-meta').value = d.metaDescription;
      document.getElementById('sp-h1').value = d.h1;
      document.getElementById('sp-intro').value = d.introCopy;
    }
  });

  seoPageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('seo-page-error');
    errBox.classList.add('hidden');
    const id = document.getElementById('seo-page-id').value;
    const payload = {
      slugPath: document.getElementById('sp-slug').value.trim(),
      pageType: document.getElementById('sp-type').value,
      country: document.getElementById('sp-country').value.trim(),
      state: document.getElementById('sp-state').value.trim(),
      city: document.getElementById('sp-city').value.trim(),
      language: document.getElementById('sp-language').value.trim(),
      category: document.getElementById('sp-category').value.trim(),
      platform: document.getElementById('sp-platform').value.trim(),
      primaryKeyword: document.getElementById('sp-primary-kw').value.trim(),
      secondaryKeywords: document.getElementById('sp-secondary-kw').value.trim(),
      h1: document.getElementById('sp-h1').value.trim(),
      minListingsThreshold: Number(document.getElementById('sp-threshold').value || 3),
      indexStatus: document.getElementById('sp-index').value,
      seoTitle: document.getElementById('sp-title').value.trim(),
      metaDescription: document.getElementById('sp-meta').value.trim(),
      geoAnswer: document.getElementById('sp-geo-answer').value.trim(),
      introCopy: document.getElementById('sp-intro').value.trim()
    };

    const { res, json } = await apiJson(id ? `/api/v1/admin/seo/pages/${id}` : '/api/v1/admin/seo/pages', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    if (!res.ok || !json.success) {
      errBox.textContent = json?.error?.message || 'Save failed.';
      errBox.classList.remove('hidden');
      return;
    }
    seoPageModal.classList.add('hidden');
    seoPageModal.classList.remove('flex');
    loadSeoPages();
  });

  // --- EDITORIAL GUIDES CMS ---
  const articleModal = document.getElementById('article-modal');
  const articleForm = document.getElementById('article-form');

  async function loadArticles() {
    const tbody = document.getElementById('articles-tbody');
    const { res, json } = await apiJson('/api/v1/admin/articles');
    if (!res.ok || !json.success) return;
    articlesCache = json.data.items;

    tbody.innerHTML = articlesCache
      .map(
        (a) => `
      <tr class="hover:bg-light-surface-container-low/60">
        <td class="p-gutter-md">
          <div class="font-headline text-title-md text-light-on-surface">${escapeHtml(a.title)}</div>
          <a href="/guides/${escapeHtml(a.slug)}/" target="_blank" rel="noopener noreferrer" class="font-mono text-mono-sm text-light-primary hover:underline">/guides/${escapeHtml(a.slug)}/</a>
        </td>
        <td class="p-gutter-md font-label text-label-md">${escapeHtml(a.category)}</td>
        <td class="p-gutter-md font-mono text-mono-sm capitalize">${escapeHtml(a.status)}</td>
        <td class="p-gutter-md text-right whitespace-nowrap">
          <button type="button" data-art-edit="${a.id}" class="art-edit-btn px-gutter-xs py-gutter-xs rounded text-light-on-surface-variant hover:bg-light-surface-container" title="Edit Guide"><span class="material-symbols-outlined text-[18px]">edit</span></button>
          <button type="button" data-art-del="${a.id}" class="art-del-btn px-gutter-xs py-gutter-xs rounded text-light-error hover:bg-light-error-container" title="Delete Guide"><span class="material-symbols-outlined text-[18px]">delete</span></button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('.art-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openArticleModal(Number(btn.getAttribute('data-art-edit'))));
    });
    tbody.querySelectorAll('.art-del-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-art-del'));
        if (!window.confirm('Delete this guide permanently?')) return;
        const { res: delRes } = await apiJson(`/api/v1/admin/articles/${id}`, { method: 'DELETE' });
        if (delRes.ok) loadArticles();
      });
    });
  }

  function openArticleModal(id = null) {
    document.getElementById('article-error').classList.add('hidden');
    if (!id) {
      document.getElementById('article-modal-title').textContent = 'New Editorial Guide';
      document.getElementById('art-id').value = '';
      articleForm.reset();
      document.getElementById('art-category').value = 'Guides';
      document.getElementById('art-author').value = 'Editorial Team';
      document.getElementById('art-status').value = 'published';
    } else {
      const a = articlesCache.find((x) => x.id === id);
      if (!a) return;
      document.getElementById('article-modal-title').textContent = `Edit Guide #${a.id}`;
      document.getElementById('art-id').value = String(a.id);
      document.getElementById('art-title').value = a.title;
      document.getElementById('art-slug').value = a.slug;
      document.getElementById('art-category').value = a.category;
      document.getElementById('art-author').value = a.author;
      document.getElementById('art-status').value = a.status;
      document.getElementById('art-excerpt').value = a.excerpt;
      document.getElementById('art-geo-answer').value = a.geo_answer || '';
      document.getElementById('art-body').value = a.body_markdown;
    }
    articleModal.classList.remove('hidden');
    articleModal.classList.add('flex');
  }

  document.getElementById('open-article-modal').addEventListener('click', () => openArticleModal(null));
  document.getElementById('close-article-modal').addEventListener('click', () => {
    articleModal.classList.add('hidden');
    articleModal.classList.remove('flex');
  });
  document.getElementById('cancel-article-modal').addEventListener('click', () => {
    articleModal.classList.add('hidden');
    articleModal.classList.remove('flex');
  });

  articleForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('article-error');
    errBox.classList.add('hidden');
    const id = document.getElementById('art-id').value;
    const payload = {
      title: document.getElementById('art-title').value.trim(),
      slug: document.getElementById('art-slug').value.trim(),
      category: document.getElementById('art-category').value.trim(),
      author: document.getElementById('art-author').value.trim(),
      status: document.getElementById('art-status').value,
      excerpt: document.getElementById('art-excerpt').value.trim(),
      metaDescription: document.getElementById('art-excerpt').value.trim(),
      geoAnswer: document.getElementById('art-geo-answer').value.trim(),
      bodyMarkdown: document.getElementById('art-body').value
    };
    const { res, json } = await apiJson(id ? `/api/v1/admin/articles/${id}` : '/api/v1/admin/articles', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    if (!res.ok || !json.success) {
      errBox.textContent = json?.error?.message || 'Save failed.';
      errBox.classList.remove('hidden');
      return;
    }
    articleModal.classList.add('hidden');
    articleModal.classList.remove('flex');
    loadArticles();
  });

  // --- 50 SEO + GEO TOPICS ROADMAP ---
  async function loadTopics() {
    const tbody = document.getElementById('topics-tbody');
    const cluster = document.getElementById('topics-cluster-filter').value;
    const status = document.getElementById('topics-status-filter').value;
    const params = new URLSearchParams();
    if (cluster !== 'all') params.set('cluster', cluster);
    if (status !== 'all') params.set('status', status);

    const { res, json } = await apiJson(`/api/v1/admin/seo/topics?${params.toString()}`);
    if (!res.ok || !json.success) return;

    tbody.innerHTML = json.data.items
      .map((t) => {
        const actionHtml =
          t.status === 'planned'
            ? `<button type="button" data-topic-draft="${t.id}" class="topic-draft-btn px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container">Generate GEO Draft</button>`
            : t.article_id
            ? `<a href="/guides/${escapeHtml(t.target_slug)}/" target="_blank" rel="noopener noreferrer" class="font-label text-label-md text-light-primary hover:underline">View / Edit in Guides</a>`
            : `<a href="/${escapeHtml(t.target_slug)}/" target="_blank" rel="noopener noreferrer" class="font-label text-label-md text-light-primary hover:underline">View Hub</a>`;

        return `
          <tr class="hover:bg-light-surface-container-low/60">
            <td class="p-gutter-md font-mono text-mono-sm">${t.topic_number}</td>
            <td class="p-gutter-md">
              <div class="font-headline text-title-md text-light-on-surface">${escapeHtml(t.title)}</div>
              <div class="font-mono text-mono-sm text-light-on-surface-variant">/${escapeHtml(t.target_slug)}/ (${escapeHtml(t.intent_type)})</div>
            </td>
            <td class="p-gutter-md font-body text-body-sm">
              <div class="text-light-on-surface">${escapeHtml(t.cluster)}</div>
              <div class="font-mono text-mono-sm text-light-on-surface-variant">${escapeHtml(t.primary_keyword)}</div>
            </td>
            <td class="p-gutter-md font-mono text-mono-sm capitalize">${escapeHtml(t.status)}</td>
            <td class="p-gutter-md text-right whitespace-nowrap">${actionHtml}</td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.topic-draft-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-topic-draft'));
        btn.disabled = true;
        const banner = document.getElementById('topics-status-banner');
        try {
          const { res: dRes, json: dJson } = await apiJson(`/api/v1/admin/seo/topics/${id}/draft`, {
            method: 'POST',
            body: '{}'
          });
          if (dRes.ok && dJson.success) {
            banner.textContent = `Draft ready in Editorial Guides: "${dJson.data.article.title}" (${dJson.data.article.status}).`;
            banner.classList.remove('hidden');
            loadTopics();
          }
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  document.getElementById('topics-cluster-filter').addEventListener('change', loadTopics);
  document.getElementById('topics-status-filter').addEventListener('change', loadTopics);

  // --- UGC REVIEWS MODERATION ---
  async function loadReviews() {
    const tbody = document.getElementById('reviews-tbody');
    const { res, json } = await apiJson('/api/v1/admin/reviews');
    if (!res.ok || !json.success) return;
    if (json.data.items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="p-gutter-md text-center text-light-on-surface-variant">No UGC reviews submitted yet.</td></tr>';
      return;
    }
    tbody.innerHTML = json.data.items
      .map(
        (r) => `
      <tr class="hover:bg-light-surface-container-low/60">
        <td class="p-gutter-md font-label text-label-md">${escapeHtml(r.listing_title)}</td>
        <td class="p-gutter-md font-body text-body-sm"><strong>${escapeHtml(r.author_name)}</strong> (${r.rating}/5)</td>
        <td class="p-gutter-md font-body text-body-sm text-light-on-surface-variant max-w-md">${escapeHtml(r.comment)}</td>
        <td class="p-gutter-md font-mono text-mono-sm capitalize">${escapeHtml(r.status)}</td>
        <td class="p-gutter-md text-right whitespace-nowrap">
          <button type="button" data-rev-act="approved" data-rev-id="${r.id}" class="rev-btn px-gutter-xs py-gutter-xs rounded text-light-primary hover:bg-light-secondary-container" title="Approve"><span class="material-symbols-outlined text-[18px]">check_circle</span></button>
          <button type="button" data-rev-act="rejected" data-rev-id="${r.id}" class="rev-btn px-gutter-xs py-gutter-xs rounded text-light-error hover:bg-light-error-container" title="Reject"><span class="material-symbols-outlined text-[18px]">cancel</span></button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('.rev-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-rev-id'));
        const status = btn.getAttribute('data-rev-act');
        const { res: pRes } = await apiJson(`/api/v1/admin/reviews/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status })
        });
        if (pRes.ok) loadReviews();
      });
    });
  }

  // --- CONTENT QUALITY, LINK SWEEP & GSC ---
  async function loadQualityReport() {
    const { res, json } = await apiJson('/api/v1/admin/seo/quality');
    if (!res.ok || !json.success) return;
    const q = json.data;
    const summaryGrid = document.getElementById('quality-summary-grid');
    summaryGrid.innerHTML = [
      { label: 'Thin Landing Pages', val: q.summary.thinPagesCount },
      { label: 'Low Quality Listings', val: q.summary.lowQualityListingsCount },
      { label: 'Broken / Flagged Links', val: q.summary.brokenOrFlaggedCount },
      { label: 'Low-CTR GSC Pages', val: q.summary.lowCtrPagesCount }
    ]
      .map(
        (c) => `
      <div class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
        <div class="font-label text-label-md text-light-on-surface-variant">${escapeHtml(c.label)}</div>
        <div class="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">${c.val}</div>
      </div>`
      )
      .join('');

    const detailsGrid = document.getElementById('quality-details-grid');
    detailsGrid.innerHTML = `
      <div class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
        <h3 class="font-headline text-title-md text-light-on-surface mb-2">Thin / Noindexed Landing Pages</h3>
        <ul class="space-y-1 font-body text-body-sm text-light-on-surface-variant">
          ${q.thinPages.length ? q.thinPages.map((p) => `<li><span class="font-mono">${escapeHtml(p.slugPath)}</span> — ${p.matchingCount}/${p.threshold} active (${escapeHtml(p.reason)})</li>`).join('') : '<li>All SEO landing pages meet indexation thresholds.</li>'}
        </ul>
      </div>
      <div class="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
        <h3 class="font-headline text-title-md text-light-on-surface mb-2">Broken, Flagged &amp; Low-CTR Items</h3>
        <ul class="space-y-1 font-body text-body-sm text-light-on-surface-variant">
          ${q.brokenOrFlagged.map((b) => `<li>#${b.id} ${escapeHtml(b.title)} — ${b.report_count} flags, HTTP ${b.last_http_status ?? 'N/A'}</li>`).join('')}
          ${q.lowCtrPages.map((p) => `<li>Low CTR: <span class="font-mono">${escapeHtml(p.slugPath)}</span> (${p.ctrPercent}% CTR on ${p.impressions} impr)</li>`).join('')}
          ${!q.brokenOrFlagged.length && !q.lowCtrPages.length ? '<li>No broken links or low-CTR alerts detected.</li>' : ''}
        </ul>
      </div>
    `;
  }

  document.getElementById('run-link-sweep-btn').addEventListener('click', async () => {
    const btn = document.getElementById('run-link-sweep-btn');
    const banner = document.getElementById('sweep-result-banner');
    btn.disabled = true;
    try {
      const { res, json } = await apiJson('/api/v1/admin/seo/link-sweep', {
        method: 'POST',
        body: JSON.stringify({ limit: 15 })
      });
      if (res.ok && json.success) {
        const d = json.data;
        banner.textContent = `Sweep complete: checked ${d.checkedCount} link(s) — ${d.aliveCount} alive, ${d.brokenCount} flagged/broken.`;
        banner.classList.remove('hidden');
        loadQualityReport();
      }
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('gsc-import-btn').addEventListener('click', async () => {
    const raw = document.getElementById('gsc-import-csv').value.trim();
    const statusEl = document.getElementById('gsc-import-status');
    if (!raw) return;

    const rows = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [urlPath, impressions, clicks, avgPosition] = line.split(',').map((s) => s.trim());
        return { urlPath, impressions: Number(impressions), clicks: Number(clicks), avgPosition: Number(avgPosition) };
      });

    const { res, json } = await apiJson('/api/v1/admin/seo/gsc-import', {
      method: 'POST',
      body: JSON.stringify({ rows })
    });
    if (res.ok && json.success) {
      statusEl.textContent = `Updated GSC metrics on ${json.data.updatedCount} SEO landing page(s).`;
      loadQualityReport();
    } else {
      statusEl.textContent = json?.error?.message || 'GSC import failed.';
    }
  });
})();
