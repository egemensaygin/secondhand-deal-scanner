(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  async function fetchPage(apiState, pageNum, onRetry) {
    const params = new URLSearchParams();
    if (apiState.text.trim()) params.set('text', apiState.text.trim());
    params.set('order', apiState.order || 'SUITABLE');
    params.set('page', String(pageNum));
    if (apiState.categoryId) params.set('categoryId', apiState.categoryId);
    if (apiState.condition) params.set('condition', apiState.condition);
    if (apiState.minPrice) params.set('minPrice', apiState.minPrice);
    if (apiState.maxPrice) params.set('maxPrice', apiState.maxPrice);

    const url = `/api/dolap/search?${params.toString()}`;
    const maxRetries = 3;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const res = await fetch(url, {
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' }
      });

      if (res.status === 429) {
        if (attempt === maxRetries) {
          throw new Error('RATE_LIMIT');
        }
        const retryAfter = parseInt(res.headers.get('Retry-After') || '0', 10);
        const waitMs = retryAfter > 0 ? retryAfter * 1000 : (2000 * Math.pow(2, attempt));
        if (onRetry) onRetry(attempt + 1, maxRetries, waitMs);
        await sleep(waitMs);
        continue;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    }
  }

  const detailCache = new Map();

  async function fetchProductDetail(id) {
    const key = String(id);
    if (detailCache.has(key)) return detailCache.get(key);
    const res = await fetch(`/api/dolap/product/${encodeURIComponent(key)}`, {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    detailCache.set(key, data);
    return data;
  }

  async function fetchAutocomplete(keyword) {
    const kw = String(keyword || '').trim();
    if (kw.length < 2) return [];
    const res = await fetch(`/api/dolap/autocomplete?keyword=${encodeURIComponent(kw)}`, {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.suggestions) ? data.suggestions : [];
  }

  SDS.api = {
    sleep,
    fetchPage,
    fetchProductDetail,
    fetchAutocomplete
  };
})();
