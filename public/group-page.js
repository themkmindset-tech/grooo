'use strict';

(() => {
  // Initialize any Google AdSense <ins class="adsbygoogle"> slots cleanly without inline scripts
  const adSlots = document.querySelectorAll('ins.adsbygoogle');
  if (adSlots.length > 0) {
    adSlots.forEach(() => {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Ignore AdSense initialization errors when blocked or offline
      }
    });
  }

  function smoothScrollTo(targetId) {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const scrollPairs = [
    ['go-to-step-2-btn', 'step-2-join'],
    ['sidebar-step-2-btn', 'step-2-join'],
    ['rail-step-2-btn', 'step-2-join'],
    ['rail-step-1-btn', 'step-1-box']
  ];
  for (const [triggerId, targetId] of scrollPairs) {
    const el = document.getElementById(triggerId);
    if (el) {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        smoothScrollTo(targetId);
      });
    }
  }

  const progressBar = document.getElementById('rail-progress-bar');
  const railStep2 = document.getElementById('rail-step-2-btn');
  function updateScrollProgress() {
    if (!progressBar) return;
    const doc = document.documentElement;
    const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
    const pct = Math.max(15, Math.round(ratio * 100));
    progressBar.style.height = `${pct}%`;
    if (railStep2) {
      if (ratio >= 0.65) {
        railStep2.classList.add('ring-2', 'ring-light-primary');
      } else {
        railStep2.classList.remove('ring-2', 'ring-light-primary');
      }
    }
  }
  if (progressBar) {
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();
  }

  const copyBadgeBtn = document.getElementById('copy-badge-btn');
  const copyBadgeStatus = document.getElementById('copy-badge-status');
  if (copyBadgeBtn && copyBadgeStatus) {
    copyBadgeBtn.addEventListener('click', async () => {
      const badgeText = copyBadgeBtn.getAttribute('data-badge-text') || '';
      if (!badgeText) return;
      try {
        await navigator.clipboard?.writeText(badgeText);
        copyBadgeStatus.textContent = 'Verified badge snippet copied! Paste it in your group description.';
      } catch {
        copyBadgeStatus.textContent = badgeText;
      }
      copyBadgeStatus.classList.remove('hidden');
    });
  }

  const joinLink = document.getElementById('detail-join-link');
  if (joinLink) {
    joinLink.addEventListener('click', () => {
      const id = Number(joinLink.getAttribute('data-listing-id'));
      fetch(`/api/v1/listings/${id}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        keepalive: true
      }).catch(() => {});
    });
  }

  const btn = document.getElementById('detail-report-btn');
  const statusEl = document.getElementById('detail-report-status');
  if (btn && statusEl) {
    btn.addEventListener('click', async () => {
      const id = Number(btn.getAttribute('data-listing-id'));
      btn.disabled = true;
      try {
        const res = await fetch(`/api/v1/listings/${id}/report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: 'Reported dead or invalid link from detail page' })
        });
        if (res.ok) {
          statusEl.textContent = 'Thank you — this link has been flagged for review.';
          statusEl.classList.remove('hidden');
          btn.classList.add('hidden');
        } else {
          statusEl.textContent = 'Unable to submit report right now.';
          statusEl.classList.remove('hidden');
          btn.disabled = false;
        }
      } catch {
        statusEl.textContent = 'Network error while reporting link.';
        statusEl.classList.remove('hidden');
        btn.disabled = false;
      }
    });
  }

  const reviewForm = document.getElementById('review-form');
  const reviewStatus = document.getElementById('review-status');
  if (reviewForm && reviewStatus) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = Number(reviewForm.getAttribute('data-listing-id'));
      const payload = {
        authorName: document.getElementById('rev-author').value.trim(),
        rating: Number(document.getElementById('rev-rating').value),
        comment: document.getElementById('rev-comment').value.trim()
      };
      try {
        const res = await fetch(`/api/v1/listings/${id}/reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (res.ok && json.success) {
          reviewForm.classList.add('hidden');
          reviewStatus.textContent = json.data.message || 'Review submitted for moderation!';
          reviewStatus.classList.remove('hidden');
        } else {
          reviewStatus.textContent = json?.error?.message || 'Unable to submit review.';
          reviewStatus.classList.remove('hidden');
        }
      } catch {
        reviewStatus.textContent = 'Network error while submitting review.';
        reviewStatus.classList.remove('hidden');
      }
    });
  }
})();
