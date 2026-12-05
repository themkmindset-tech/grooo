'use strict';

(() => {
  const state = {
    query: '',
    type: 'all',
    platform: 'all',
    category: 'all',
    country: 'all',
    language: 'all',
    verifiedOnly: false,
    listings: []
  };

  const grid = document.getElementById('cards-grid');
  const emptyState = document.getElementById('empty-state');
  const resultsCount = document.getElementById('results-count');
  const statActive = document.getElementById('stat-active-links');
  const statCountries = document.getElementById('stat-countries');
  const statPlatforms = document.getElementById('stat-platforms');
  const footerSweep = document.getElementById('footer-last-sweep');

  const joinModal = document.getElementById('join-modal');
  const submitModal = document.getElementById('submit-modal');
  const submitForm = document.getElementById('submit-link-form');
  const submitError = document.getElementById('submit-error');
  const submitSuccess = document.getElementById('submit-success');

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function inferPlatform(urlStr) {
    const lower = urlStr.toLowerCase();
    if (lower.includes('whatsapp.com') || lower.includes('wa.me')) return 'WhatsApp';
    if (lower.includes('arattai.in')) return 'Arattai';
    if (lower.includes('t.me') || lower.includes('telegram.me')) return 'Telegram';
    if (lower.includes('discord.gg') || lower.includes('discord.com')) return 'Discord';
    if (lower.includes('signal.group') || lower.includes('signal.me')) return 'Signal';
    if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Facebook';
    if (lower.includes('slack.com')) return 'Slack';
    if (lower.includes('reddit.com')) return 'Reddit';
    return null;
  }

  function syncSelectOptions(selectEl, values, allLabel) {
    const current = selectEl.value;
    const options = [`<option value="all">${escapeHtml(allLabel)}</option>`];
    for (const val of values) {
      options.push(`<option value="${escapeHtml(val)}">${escapeHtml(val)}</option>`);
    }
    selectEl.innerHTML = options.join('');
    if (values.includes(current)) {
      selectEl.value = current;
    } else {
      selectEl.value = 'all';
    }
  }

  let fetchSeq = 0;

  async function fetchListings() {
    const seq = ++fetchSeq;
    const params = new URLSearchParams();
    if (state.query.trim()) params.set('q', state.query.trim());
    if (state.type !== 'all') params.set('type', state.type);
    if (state.platform !== 'all') params.set('platform', state.platform);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.country !== 'all') params.set('country', state.country);
    if (state.language !== 'all') params.set('language', state.language);
    if (state.verifiedOnly) params.set('verifiedOnly', 'true');
    params.set('limit', '100');

    try {
      const res = await fetch(`/api/v1/listings?${params.toString()}`);
      const json = await res.json();
      if (seq !== fetchSeq) return;
      if (!res.ok || !json.success) {
        resultsCount.textContent = 'Unable to load listings';
        return;
      }

      const { items, total, stats, facets } = json.data;
      state.listings = items;

      statActive.textContent = String(stats.totalActive);
      statCountries.textContent = String(stats.countriesCount);
      statPlatforms.textContent = String(stats.platformsCount);
      footerSweep.textContent = `Last sweep: ${stats.lastSweep}`;
      resultsCount.textContent = `Showing ${items.length} of ${total} active listings`;

      if (facets?.countries?.length) {
        syncSelectOptions(document.getElementById('country-filter'), facets.countries, 'All Countries');
      }
      if (facets?.languages?.length) {
        syncSelectOptions(document.getElementById('language-filter'), facets.languages, 'All Languages');
      }

      renderCards(items);
    } catch {
      if (seq === fetchSeq) {
        resultsCount.textContent = 'Connection error while loading listings';
      }
    }
  }

  function renderCards(items) {
    if (items.length === 0) {
      grid.innerHTML = '';
      grid.classList.add('hidden');
      emptyState.classList.remove('hidden');
      emptyState.classList.add('flex');
      return;
    }

    emptyState.classList.add('hidden');
    emptyState.classList.remove('flex');
    grid.classList.remove('hidden');

    grid.innerHTML = items
      .map((item) => {
        const isChannel = item.type === 'Channel';
        const ctaLabel = isChannel ? 'Follow' : `Join ${item.platform}`;
        const badgeClass = isChannel
          ? 'bg-light-tertiary-container text-light-on-tertiary-container'
          : 'bg-light-secondary-container text-light-on-secondary-container';
        const verifiedHtml = item.verified
          ? `<span class="inline-flex items-center gap-gutter-xs text-light-primary font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>Verified</span>`
          : `<span class="inline-flex items-center gap-gutter-xs text-light-on-surface-variant font-label text-label-md"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">bolt</span>Instant</span>`;

        return `
          <article class="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-outline transition-colors duration-card-hover ease-card-hover">
            <div class="flex flex-col gap-gutter-sm">
              <header class="flex items-start justify-between gap-gutter-sm">
                <div class="flex flex-col gap-gutter-xs">
                  <div class="flex items-center gap-gutter-sm flex-wrap">
                    <span class="px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${badgeClass}">${escapeHtml(item.platform)} · ${escapeHtml(item.type)}</span>
                    ${verifiedHtml}
                    <span class="font-label text-label-md text-light-on-surface-variant">${escapeHtml(item.category)}</span>
                  </div>
                  <h3 class="font-headline text-title-lg text-light-on-surface">
                    ${item.canonicalPath ? `<a href="${escapeHtml(item.canonicalPath)}" class="hover:text-light-primary transition-colors">${escapeHtml(item.title)}</a>` : escapeHtml(item.title)}
                  </h3>
                </div>
                <button type="button" data-report-id="${item.id}" aria-label="Report dead link" title="Report dead link" class="report-btn inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low shrink-0">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">flag</span>
                </button>
              </header>
              <p class="font-body text-body-md text-light-on-surface-variant text-pretty">
                ${escapeHtml(item.description)}
              </p>
            </div>
            <footer class="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-surface-container-high">
              <div class="flex items-center gap-gutter-xs text-light-on-surface-variant font-mono text-mono-sm tabular-nums truncate">
                <span>${escapeHtml(item.country)} · ${escapeHtml(item.language)}</span>
                <span aria-hidden="true">·</span>
                <span>${escapeHtml(item.checked)}</span>
              </div>
              <button
                type="button"
                data-join-id="${item.id}"
                class="join-btn inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-lg hover:from-light-primary-container hover:to-light-primary transition-colors duration-state-change ease-state-change shrink-0"
              >
                <span>${escapeHtml(ctaLabel)}</span>
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_outward</span>
              </button>
            </footer>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('.join-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-join-id'));
        const item = state.listings.find((l) => l.id === id);
        if (item) openJoinModal(item);
      });
    });

    grid.querySelectorAll('.report-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (btn.dataset.reported === '1') return;
        const id = Number(btn.getAttribute('data-report-id'));
        btn.disabled = true;
        try {
          const res = await fetch(`/api/v1/listings/${id}/report`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason: 'Reported dead or invalid link from directory' })
          });
          if (res.ok) {
            btn.dataset.reported = '1';
            btn.innerHTML = '<span class="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">check</span>';
            btn.setAttribute('aria-label', 'Link flagged for review');
            btn.setAttribute('title', 'Flagged for admin review');
          }
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  function openJoinModal(item) {
    document.getElementById('join-modal-badge').textContent = `${item.platform} · ${item.type}`;
    document.getElementById('join-modal-title').textContent = item.title;
    document.getElementById('join-modal-desc').textContent = item.description;
    document.getElementById('join-modal-url').textContent = item.url;
    document.getElementById('confirm-join-text').textContent = `Continue to ${item.platform}`;
    const confirmLink = document.getElementById('confirm-join-link');
    confirmLink.href = item.url.startsWith('https://') ? item.url : '#';
    confirmLink.dataset.listingId = String(item.id);
    document.getElementById('join-modal-privacy').textContent =
      item.type === 'Channel'
        ? `${item.platform} Channels keep your phone number private from admins and other followers.`
        : `Public ${item.platform} groups may show your profile or phone number to other members. Never share OTPs or financial details.`;
    joinModal.classList.remove('hidden');
    joinModal.classList.add('flex');
  }

  function closeJoinModal() {
    joinModal.classList.add('hidden');
    joinModal.classList.remove('flex');
  }

  function closeSubmitModal() {
    submitModal.classList.add('hidden');
    submitModal.classList.remove('flex');
  }

  function setActiveTypeTab(type) {
    state.type = type;
    document.querySelectorAll('.type-tab').forEach((tab) => {
      const active = tab.getAttribute('data-type-filter') === type;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.className = active
        ? 'type-tab px-gutter-md py-gutter-xs rounded-sm bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-md transition-colors duration-state-change ease-state-change'
        : 'type-tab px-gutter-md py-gutter-xs rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-md transition-colors duration-state-change ease-state-change';
    });
  }

  function setActiveCategoryChip(category) {
    state.category = category;
    document.querySelectorAll('.cat-chip').forEach((chip) => {
      const active = chip.getAttribute('data-category') === category;
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
      chip.className = active
        ? 'cat-chip inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-md transition-colors duration-state-change ease-state-change'
        : 'cat-chip inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container hover:text-light-on-surface transition-colors duration-state-change ease-state-change';
    });
  }

  document.getElementById('close-join-modal').addEventListener('click', closeJoinModal);
  document.getElementById('cancel-join-modal').addEventListener('click', closeJoinModal);
  document.getElementById('confirm-join-link').addEventListener('click', (e) => {
    const id = Number(e.currentTarget.dataset.listingId || 0);
    if (id > 0) {
      fetch(`/api/v1/listings/${id}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        keepalive: true
      }).catch(() => {});
    }
  });

  document.getElementById('open-submit-modal').addEventListener('click', () => {
    submitError.classList.add('hidden');
    submitSuccess.classList.add('hidden');
    submitForm.classList.remove('hidden');
    submitForm.reset();
    document.getElementById('sub-country').value = 'Global';
    document.getElementById('sub-language').value = 'English';
    submitModal.classList.remove('hidden');
    submitModal.classList.add('flex');
  });

  document.getElementById('close-submit-modal').addEventListener('click', closeSubmitModal);
  document.getElementById('cancel-submit-modal').addEventListener('click', closeSubmitModal);

  document.getElementById('sub-url').addEventListener('input', (e) => {
    const inferred = inferPlatform(e.target.value);
    if (inferred) {
      document.getElementById('sub-platform').value = inferred;
    }
  });

  submitForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitError.classList.add('hidden');
    const submitBtn = document.getElementById('submit-form-btn');
    submitBtn.disabled = true;

    try {
      const payload = {
        url: document.getElementById('sub-url').value.trim(),
        title: document.getElementById('sub-name').value.trim(),
        category: document.getElementById('sub-cat').value,
        platform: document.getElementById('sub-platform').value,
        type: document.getElementById('sub-type').value,
        country: document.getElementById('sub-country').value.trim(),
        language: document.getElementById('sub-language').value.trim(),
        description: document.getElementById('sub-desc').value.trim()
      };

      const res = await fetch('/api/v1/listings/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        const detailMsg = json?.error?.details?.[0]?.message || json?.error?.message || 'Submission failed.';
        submitError.textContent = detailMsg;
        submitError.classList.remove('hidden');
        return;
      }

      submitForm.classList.add('hidden');
      submitSuccess.classList.remove('hidden');
    } catch {
      submitError.textContent = 'Network error while submitting link.';
      submitError.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
    }
  });

  let searchDebounce = null;
  document.getElementById('directory-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.query = document.getElementById('search-input-01').value;
    fetchListings();
  });

  document.getElementById('search-input-01').addEventListener('input', (e) => {
    state.query = e.target.value;
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(fetchListings, 180);
  });

  document.querySelectorAll('.type-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      setActiveTypeTab(tab.getAttribute('data-type-filter'));
      fetchListings();
    });
  });

  document.querySelectorAll('.cat-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      setActiveCategoryChip(chip.getAttribute('data-category'));
      fetchListings();
    });
  });

  document.getElementById('platform-filter').addEventListener('change', (e) => {
    state.platform = e.target.value;
    fetchListings();
  });

  document.getElementById('country-filter').addEventListener('change', (e) => {
    state.country = e.target.value;
    fetchListings();
  });

  document.getElementById('language-filter').addEventListener('change', (e) => {
    state.language = e.target.value;
    fetchListings();
  });

  document.getElementById('verified-only').addEventListener('change', (e) => {
    state.verifiedOnly = e.target.checked;
    fetchListings();
  });

  document.getElementById('nav-browse-all').addEventListener('click', () => {
    setActiveTypeTab('all');
    fetchListings();
  });
  document.getElementById('nav-channels').addEventListener('click', () => {
    setActiveTypeTab('Channel');
    fetchListings();
  });
  document.getElementById('footer-groups').addEventListener('click', () => {
    setActiveTypeTab('Group');
    fetchListings();
  });
  document.getElementById('footer-channels').addEventListener('click', () => {
    setActiveTypeTab('Channel');
    fetchListings();
  });

  document.getElementById('reset-filters-btn').addEventListener('click', () => {
    state.query = '';
    state.platform = 'all';
    state.country = 'all';
    state.language = 'all';
    state.verifiedOnly = false;
    document.getElementById('search-input-01').value = '';
    document.getElementById('platform-filter').value = 'all';
    document.getElementById('country-filter').value = 'all';
    document.getElementById('language-filter').value = 'all';
    document.getElementById('verified-only').checked = false;
    setActiveTypeTab('all');
    setActiveCategoryChip('all');
    fetchListings();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeJoinModal();
      closeSubmitModal();
    }
  });

  fetchListings();

  if (new URLSearchParams(window.location.search).get('submit') === '1') {
    document.getElementById('open-submit-modal').click();
  }
})();
