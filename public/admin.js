'use strict';

(() => {
  const state = {
    admin: null,
    status: 'all',
    q: '',
    platform: 'all',
    category: 'all',
    sort: 'updated_desc',
    page: 1,
    limit: 15,
    total: 0,
    items: [],
    selectedIds: new Set(),
    deleteTargetId: null
  };

  const authLoading = document.getElementById('auth-loading');
  const setupView = document.getElementById('setup-view');
  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');
  const headerControls = document.getElementById('header-admin-controls');
  const headerAdminName = document.getElementById('header-admin-name');
  const adminToast = document.getElementById('admin-toast');

  const crudModal = document.getElementById('crud-modal');
  const deleteModal = document.getElementById('delete-modal');
  const catalog = window.JGLCatalog || {
    populateCountrySelect: () => {},
    populateCategorySelect: () => {},
    createKeywordPicker: () => ({ getKeywords: () => [], setKeywords: () => {} })
  };

  catalog.populateCountrySelect(document.getElementById('crud-country'), 'Global');
  catalog.populateCategorySelect(document.getElementById('crud-category'), 'Jobs & Hiring');
  const crudKeywords = catalog.createKeywordPicker({
    containerEl: document.getElementById('crud-keywords-wrap')
  });

  function setSelectWithFallback(selectEl, value) {
    if (!selectEl || !value) return;
    if (!Array.from(selectEl.options).some((opt) => opt.value === value)) {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value;
      selectEl.appendChild(opt);
    }
    selectEl.value = value;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, tone = 'success') {
    adminToast.textContent = message;
    adminToast.className =
      tone === 'error'
        ? 'flex items-center justify-between gap-gutter-md p-gutter-md rounded-md border border-light-error/30 bg-light-error-container text-light-on-error-container font-body text-body-md'
        : 'flex items-center justify-between gap-gutter-md p-gutter-md rounded-md border border-light-primary/20 bg-light-secondary-container text-light-on-secondary-container font-body text-body-md';
    setTimeout(() => {
      adminToast.classList.add('hidden');
      adminToast.classList.remove('flex');
    }, 3500);
  }

  function showView(view) {
    authLoading.classList.add('hidden');
    setupView.classList.add('hidden');
    setupView.classList.remove('flex');
    loginView.classList.add('hidden');
    loginView.classList.remove('flex');
    dashboardView.classList.add('hidden');
    dashboardView.classList.remove('flex');
    headerControls.classList.add('hidden');
    headerControls.classList.remove('flex');

    if (view === 'setup') {
      setupView.classList.remove('hidden');
      setupView.classList.add('flex');
    } else if (view === 'login') {
      loginView.classList.remove('hidden');
      loginView.classList.add('flex');
    } else if (view === 'dashboard') {
      dashboardView.classList.remove('hidden');
      dashboardView.classList.add('flex');
      headerControls.classList.remove('hidden');
      headerControls.classList.add('flex');
      headerAdminName.textContent = state.admin ? `@${state.admin.username}` : '';
    }
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const json = await res.json().catch(() => ({ success: false, error: { message: 'Invalid server response' } }));
    if (res.status === 401 && url.startsWith('/api/v1/admin/')) {
      state.admin = null;
      showView('login');
      throw new Error('Session expired. Please sign in again.');
    }
    return { res, json };
  }

  async function checkAuth() {
    try {
      const { json } = await apiFetch('/api/v1/auth/status');
      if (json.data.setupRequired) {
        showView('setup');
        return;
      }
      if (!json.data.authenticated) {
        showView('login');
        return;
      }
      state.admin = json.data.admin;
      showView('dashboard');
      await refreshDashboard();
    } catch {
      showView('login');
    }
  }

  async function loadStats() {
    const { res, json } = await apiFetch('/api/v1/admin/stats');
    if (!res.ok || !json.success) return;
    document.getElementById('kpi-active').textContent = String(json.data.active);
    document.getElementById('kpi-pending').textContent = String(json.data.pending);
    document.getElementById('kpi-flagged').textContent = String(json.data.flagged);
    document.getElementById('kpi-verified').textContent = String(json.data.verified);
  }

  async function loadListings() {
    const params = new URLSearchParams();
    if (state.status !== 'all') params.set('status', state.status);
    if (state.q.trim()) params.set('q', state.q.trim());
    if (state.platform !== 'all') params.set('platform', state.platform);
    if (state.category !== 'all') params.set('category', state.category);
    params.set('sort', state.sort);
    params.set('page', String(state.page));
    params.set('limit', String(state.limit));

    const { res, json } = await apiFetch(`/api/v1/admin/listings?${params.toString()}`);
    if (!res.ok || !json.success) return;

    state.items = json.data.items;
    state.total = json.data.total;
    renderTable();
  }

  async function loadAuditLogs() {
    const { res, json } = await apiFetch('/api/v1/admin/audit-logs?limit=15');
    if (!res.ok || !json.success) return;
    const list = document.getElementById('audit-log-list');
    if (json.data.items.length === 0) {
      list.innerHTML = '<li class="py-gutter-sm text-light-on-surface-variant">No audit activity recorded yet.</li>';
      return;
    }
    list.innerHTML = json.data.items
      .map((entry) => {
        const time = new Date(entry.createdAt).toLocaleString();
        const title = entry.details?.title ? ` — ${escapeHtml(entry.details.title)}` : '';
        return `
          <li class="py-gutter-xs flex flex-wrap items-center justify-between gap-gutter-sm">
            <span>
              <span class="font-mono text-mono-sm text-light-primary">${escapeHtml(entry.action)}</span>
              <span class="text-light-on-surface"> by <strong>${escapeHtml(entry.actor)}</strong></span>
              <span class="text-light-on-surface-variant">(${escapeHtml(entry.entityType)} #${escapeHtml(entry.entityId || '-')}${title})</span>
            </span>
            <span class="font-mono text-mono-sm text-light-on-surface-variant">${escapeHtml(time)}</span>
          </li>
        `;
      })
      .join('');
  }

  async function refreshDashboard() {
    await Promise.all([loadStats(), loadListings(), loadAuditLogs()]);
  }

  function updateBulkBar() {
    const bar = document.getElementById('bulk-bar');
    const countEl = document.getElementById('bulk-count');
    if (state.selectedIds.size === 0) {
      bar.classList.add('hidden');
      bar.classList.remove('flex');
    } else {
      bar.classList.remove('hidden');
      bar.classList.add('flex');
      countEl.textContent = `${state.selectedIds.size} selected`;
    }
  }

  function statusBadgeHtml(status) {
    const map = {
      active: 'bg-light-secondary-container text-light-on-secondary-container',
      pending: 'bg-warning-container text-on-warning-container',
      rejected: 'bg-light-error-container text-light-on-error-container',
      archived: 'bg-light-surface-container text-light-on-surface-variant'
    };
    const cls = map[status] || map.archived;
    return `<span class="px-gutter-sm py-gutter-xs rounded-full font-label text-label-md capitalize ${cls}">${escapeHtml(status)}</span>`;
  }

  function renderTable() {
    const tbody = document.getElementById('admin-table-body');
    const emptyEl = document.getElementById('admin-empty-table');
    const pageInfo = document.getElementById('admin-pagination-info');
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');

    const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
    pageInfo.textContent = `Page ${state.page} of ${totalPages} · ${state.total} total listings`;
    prevBtn.disabled = state.page <= 1;
    nextBtn.disabled = state.page >= totalPages;

    if (state.items.length === 0) {
      tbody.innerHTML = '';
      emptyEl.classList.remove('hidden');
      document.getElementById('select-all-rows').checked = false;
      updateBulkBar();
      return;
    }

    emptyEl.classList.add('hidden');
    tbody.innerHTML = state.items
      .map((item) => {
        const checked = state.selectedIds.has(item.id) ? 'checked' : '';
        const flagBadge =
          item.reportCount > 0
            ? `<span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-mono text-mono-sm">${item.reportCount} flag${item.reportCount > 1 ? 's' : ''}</span>`
            : `<span class="font-mono text-mono-sm text-light-on-surface-variant">0</span>`;

        const approveBtn =
          item.status !== 'active'
            ? `<button type="button" data-quick-action="approve" data-id="${item.id}" title="Approve & publish" class="quick-btn px-gutter-xs py-gutter-xs rounded text-light-primary hover:bg-light-secondary-container" aria-label="Approve listing"><span class="material-symbols-outlined text-[18px]">check_circle</span></button>`
            : '';

        const verifyBtn = item.verified
          ? `<button type="button" data-quick-action="unverify" data-id="${item.id}" title="Remove verified badge" class="quick-btn px-gutter-xs py-gutter-xs rounded text-light-primary hover:bg-light-surface-container" aria-label="Unverify listing"><span class="material-symbols-outlined text-[18px]">verified</span></button>`
          : `<button type="button" data-quick-action="verify" data-id="${item.id}" title="Mark verified" class="quick-btn px-gutter-xs py-gutter-xs rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container" aria-label="Verify listing"><span class="material-symbols-outlined text-[18px]">new_releases</span></button>`;

        return `
          <tr class="hover:bg-light-surface-container-low/60">
            <td class="p-gutter-md align-top">
              <input type="checkbox" data-row-id="${item.id}" ${checked} aria-label="Select ${escapeHtml(item.title)}" class="row-checkbox rounded-sm border-light-outline text-light-primary focus:ring-light-primary">
            </td>
            <td class="p-gutter-md align-top max-w-xs">
              <div class="flex flex-col gap-gutter-xs">
                <span class="font-headline text-title-md text-light-on-surface">${escapeHtml(item.title)}</span>
                <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="font-mono text-mono-sm text-light-primary hover:underline truncate max-w-[260px]">${escapeHtml(item.url)}</a>
                <p class="font-body text-body-sm text-light-on-surface-variant line-clamp-2">${escapeHtml(item.description)}</p>
              </div>
            </td>
            <td class="p-gutter-md align-top whitespace-nowrap">
              <span class="font-label text-label-md text-light-on-surface">${escapeHtml(item.platform)}</span>
              <div class="font-body text-body-sm text-light-on-surface-variant">${escapeHtml(item.type)}</div>
            </td>
            <td class="p-gutter-md align-top">
              <div class="font-label text-label-md text-light-on-surface">${escapeHtml(item.category)}</div>
              <div class="font-mono text-mono-sm text-light-on-surface-variant">${escapeHtml(item.country)} · ${escapeHtml(item.language)}</div>
            </td>
            <td class="p-gutter-md align-top whitespace-nowrap">
              <div class="flex flex-col items-start gap-gutter-xs">
                ${statusBadgeHtml(item.status)}
                <span class="font-mono text-mono-sm text-light-on-surface-variant">Checked ${escapeHtml(item.checked)}</span>
              </div>
            </td>
            <td class="p-gutter-md align-top whitespace-nowrap">${flagBadge}</td>
            <td class="p-gutter-md align-top whitespace-nowrap text-right">
              <div class="inline-flex items-center gap-gutter-xs">
                ${approveBtn}
                ${verifyBtn}
                <button type="button" data-edit-id="${item.id}" title="Edit listing" class="edit-btn px-gutter-xs py-gutter-xs rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container" aria-label="Edit listing">
                  <span class="material-symbols-outlined text-[18px]">edit</span>
                </button>
                <button type="button" data-delete-id="${item.id}" title="Delete listing" class="delete-btn px-gutter-xs py-gutter-xs rounded text-light-error hover:bg-light-error-container" aria-label="Delete listing">
                  <span class="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.row-checkbox').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = Number(cb.getAttribute('data-row-id'));
        if (cb.checked) state.selectedIds.add(id);
        else state.selectedIds.delete(id);
        updateBulkBar();
      });
    });

    tbody.querySelectorAll('.quick-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-id'));
        const action = btn.getAttribute('data-quick-action');
        const { res, json } = await apiFetch(`/api/v1/admin/listings/${id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ action })
        });
        if (res.ok && json.success) {
          showToast(`Listing updated (${action}).`);
          await refreshDashboard();
        } else {
          showToast(json?.error?.message || 'Action failed.', 'error');
        }
      });
    });

    tbody.querySelectorAll('.edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openEditModal(Number(btn.getAttribute('data-edit-id'))));
    });

    tbody.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-delete-id'));
        const item = state.items.find((i) => i.id === id);
        state.deleteTargetId = id;
        document.getElementById('delete-modal-text').textContent = item
          ? `Permanently delete "${item.title}" (${item.platform})? This cannot be undone.`
          : 'Permanently delete this listing?';
        deleteModal.classList.remove('hidden');
        deleteModal.classList.add('flex');
      });
    });

    updateBulkBar();
  }

  function setActiveStatusTab(status) {
    state.status = status;
    state.page = 1;
    state.selectedIds.clear();
    document.querySelectorAll('.status-tab').forEach((tab) => {
      const active = tab.getAttribute('data-status-tab') === status;
      tab.className = active
        ? 'status-tab px-gutter-md py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-label text-label-md'
        : 'status-tab px-gutter-md py-gutter-xs rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-md';
    });
  }

  function openCreateModal() {
    document.getElementById('crud-modal-title').textContent = 'Add New Listing';
    document.getElementById('crud-id').value = '';
    document.getElementById('crud-form').reset();
    document.getElementById('crud-country').value = 'Global';
    document.getElementById('crud-category').value = 'Jobs & Hiring';
    document.getElementById('crud-language').value = 'English';
    document.getElementById('crud-status').value = 'active';
    document.getElementById('crud-verified').checked = true;
    crudKeywords.setKeywords([]);
    document.getElementById('crud-clear-reports-wrap').classList.add('hidden');
    document.getElementById('crud-clear-reports-wrap').classList.remove('inline-flex');
    document.getElementById('crud-reports-panel').classList.add('hidden');
    document.getElementById('crud-reports-panel').classList.remove('flex');
    document.getElementById('crud-error').classList.add('hidden');
    crudModal.classList.remove('hidden');
    crudModal.classList.add('flex');
  }

  async function openEditModal(id) {
    document.getElementById('crud-error').classList.add('hidden');
    const { res, json } = await apiFetch(`/api/v1/admin/listings/${id}`);
    if (!res.ok || !json.success) {
      showToast(json?.error?.message || 'Unable to load listing details.', 'error');
      return;
    }

    const { listing, reports } = json.data;
    document.getElementById('crud-modal-title').textContent = `Edit Listing #${listing.id}`;
    document.getElementById('crud-id').value = String(listing.id);
    document.getElementById('crud-title').value = listing.title;
    document.getElementById('crud-url').value = listing.url;
    document.getElementById('crud-platform').value = listing.platform;
    document.getElementById('crud-type').value = listing.type;
    setSelectWithFallback(document.getElementById('crud-category'), listing.category);
    setSelectWithFallback(document.getElementById('crud-country'), listing.country);
    document.getElementById('crud-state').value = listing.state || '';
    document.getElementById('crud-city').value = listing.city || '';
    document.getElementById('crud-language').value = listing.language;
    document.getElementById('crud-status').value = listing.status;
    document.getElementById('crud-description').value = listing.description;
    crudKeywords.setKeywords(listing.keywordsList || listing.keywords || []);
    document.getElementById('crud-seo-title').value = listing.seoTitle || '';
    document.getElementById('crud-seo-description').value = listing.seoDescription || '';
    document.getElementById('crud-index-status').value = listing.indexStatus || 'index';
    document.getElementById('crud-verified').checked = Boolean(listing.verified);

    const clearWrap = document.getElementById('crud-clear-reports-wrap');
    const reportsPanel = document.getElementById('crud-reports-panel');
    const reportsList = document.getElementById('crud-reports-list');
    document.getElementById('crud-clear-reports').checked = false;

    if (listing.reportCount > 0 || (reports && reports.length > 0)) {
      clearWrap.classList.remove('hidden');
      clearWrap.classList.add('inline-flex');
      reportsPanel.classList.remove('hidden');
      reportsPanel.classList.add('flex');
      reportsList.innerHTML = (reports || [])
        .map(
          (r) =>
            `<li>[${escapeHtml(r.status)}] ${escapeHtml(r.reason)} (${escapeHtml(
              new Date(r.created_at).toLocaleString()
            )})</li>`
        )
        .join('');
    } else {
      clearWrap.classList.add('hidden');
      clearWrap.classList.remove('inline-flex');
      reportsPanel.classList.add('hidden');
      reportsPanel.classList.remove('flex');
    }

    crudModal.classList.remove('hidden');
    crudModal.classList.add('flex');
  }

  function closeCrudModal() {
    crudModal.classList.add('hidden');
    crudModal.classList.remove('flex');
  }

  function closeDeleteModal() {
    deleteModal.classList.add('hidden');
    deleteModal.classList.remove('flex');
    state.deleteTargetId = null;
  }

  // Auth Event Listeners
  document.getElementById('setup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('setup-error');
    errBox.classList.add('hidden');
    const username = document.getElementById('setup-username').value.trim();
    const password = document.getElementById('setup-password').value;
    const { res, json } = await apiFetch('/api/v1/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    if (!res.ok || !json.success) {
      errBox.textContent = json?.error?.message || 'Setup failed.';
      errBox.classList.remove('hidden');
      return;
    }
    state.admin = json.data.admin;
    showView('dashboard');
    await refreshDashboard();
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('login-error');
    errBox.classList.add('hidden');
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const { res, json } = await apiFetch('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    if (!res.ok || !json.success) {
      errBox.textContent = json?.error?.message || 'Invalid credentials.';
      errBox.classList.remove('hidden');
      return;
    }
    state.admin = json.data.admin;
    showView('dashboard');
    await refreshDashboard();
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    state.admin = null;
    showView('login');
  });

  // Dashboard Event Listeners
  document.querySelectorAll('.status-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      setActiveStatusTab(tab.getAttribute('data-status-tab'));
      loadListings();
    });
  });

  document.querySelectorAll('.kpi-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveStatusTab(btn.getAttribute('data-kpi-status'));
      loadListings();
    });
  });

  let searchTimer = null;
  document.getElementById('admin-search').addEventListener('input', (e) => {
    state.q = e.target.value;
    state.page = 1;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadListings, 180);
  });

  document.getElementById('admin-platform-filter').addEventListener('change', (e) => {
    state.platform = e.target.value;
    state.page = 1;
    loadListings();
  });

  document.getElementById('admin-category-filter').addEventListener('change', (e) => {
    state.category = e.target.value;
    state.page = 1;
    loadListings();
  });

  document.getElementById('admin-sort').addEventListener('change', (e) => {
    state.sort = e.target.value;
    state.page = 1;
    loadListings();
  });

  document.getElementById('select-all-rows').addEventListener('change', (e) => {
    if (e.target.checked) {
      state.items.forEach((item) => state.selectedIds.add(item.id));
    } else {
      state.items.forEach((item) => state.selectedIds.delete(item.id));
    }
    renderTable();
  });

  document.querySelectorAll('.bulk-action-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = btn.getAttribute('data-bulk-action');
      const ids = Array.from(state.selectedIds);
      if (ids.length === 0) return;
      if (action === 'delete' && !window.confirm(`Permanently delete ${ids.length} selected listing(s)?`)) {
        return;
      }
      const { res, json } = await apiFetch('/api/v1/admin/listings/bulk', {
        method: 'POST',
        body: JSON.stringify({ action, ids })
      });
      if (res.ok && json.success) {
        state.selectedIds.clear();
        showToast(`Bulk ${action} applied to ${json.data.affected} listing(s).`);
        await refreshDashboard();
      } else {
        showToast(json?.error?.message || 'Bulk action failed.', 'error');
      }
    });
  });

  document.getElementById('prev-page-btn').addEventListener('click', () => {
    if (state.page > 1) {
      state.page -= 1;
      loadListings();
    }
  });

  document.getElementById('next-page-btn').addEventListener('click', () => {
    const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
    if (state.page < totalPages) {
      state.page += 1;
      loadListings();
    }
  });

  document.getElementById('refresh-audit-btn').addEventListener('click', loadAuditLogs);

  document.getElementById('open-create-modal').addEventListener('click', openCreateModal);
  document.getElementById('close-crud-modal').addEventListener('click', closeCrudModal);
  document.getElementById('cancel-crud-modal').addEventListener('click', closeCrudModal);

  document.getElementById('crud-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('crud-error');
    errBox.classList.add('hidden');
    const id = document.getElementById('crud-id').value;
    const payload = {
      title: document.getElementById('crud-title').value.trim(),
      url: document.getElementById('crud-url').value.trim(),
      platform: document.getElementById('crud-platform').value,
      type: document.getElementById('crud-type').value,
      category: document.getElementById('crud-category').value,
      country: document.getElementById('crud-country').value,
      state: document.getElementById('crud-state').value.trim(),
      city: document.getElementById('crud-city').value.trim(),
      language: document.getElementById('crud-language').value.trim(),
      status: document.getElementById('crud-status').value,
      description: document.getElementById('crud-description').value.trim(),
      keywords: crudKeywords.getKeywords(),
      seoTitle: document.getElementById('crud-seo-title').value.trim(),
      seoDescription: document.getElementById('crud-seo-description').value.trim(),
      indexStatus: document.getElementById('crud-index-status').value,
      verified: document.getElementById('crud-verified').checked,
      clearReports: document.getElementById('crud-clear-reports').checked
    };

    const isEdit = Boolean(id);
    const { res, json } = await apiFetch(
      isEdit ? `/api/v1/admin/listings/${id}` : '/api/v1/admin/listings',
      {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      }
    );

    if (!res.ok || !json.success) {
      const detailMsg = json?.error?.details?.[0]?.message || json?.error?.message || 'Save failed.';
      errBox.textContent = detailMsg;
      errBox.classList.remove('hidden');
      return;
    }

    closeCrudModal();
    showToast(isEdit ? 'Listing updated successfully.' : 'Listing created successfully.');
    await refreshDashboard();
  });

  document.getElementById('cancel-delete-modal').addEventListener('click', closeDeleteModal);
  document.getElementById('confirm-delete-btn').addEventListener('click', async () => {
    if (!state.deleteTargetId) return;
    const id = state.deleteTargetId;
    const { res, json } = await apiFetch(`/api/v1/admin/listings/${id}`, { method: 'DELETE' });
    closeDeleteModal();
    if (res.ok && json.success) {
      state.selectedIds.delete(id);
      showToast('Listing permanently deleted.');
      await refreshDashboard();
    } else {
      showToast(json?.error?.message || 'Delete failed.', 'error');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCrudModal();
      closeDeleteModal();
    }
  });

  checkAuth();
})();
