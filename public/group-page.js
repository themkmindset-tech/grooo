'use strict';

(() => {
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
