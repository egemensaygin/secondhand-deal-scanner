(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  function createAbortError() {
    if (typeof DOMException === 'function') {
      return new DOMException('Aborted', 'AbortError');
    }
    const err = new Error('Aborted');
    err.name = 'AbortError';
    return err;
  }

  function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(createAbortError());
        return;
      }
      const onAbort = () => {
        clearTimeout(timer);
        reject(createAbortError());
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  async function fetchPage(apiState, pageNum, onRetry, signal) {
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
      if (signal?.aborted) throw createAbortError();
      const res = await fetch(url, {
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' },
        signal
      });

      if (res.status === 429) {
        if (attempt === maxRetries) {
          throw new Error('RATE_LIMIT');
        }
        const retryAfter = parseInt(res.headers.get('Retry-After') || '0', 10);
        const waitMs = retryAfter > 0 ? retryAfter * 1000 : (2000 * Math.pow(2, attempt));
        if (onRetry) onRetry(attempt + 1, maxRetries, waitMs);
        await sleep(waitMs, signal);
        continue;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    }
  }

  const MAX_DETAIL_CACHE = 150;
  const detailCache = new Map();

  async function fetchProductDetail(id, signal) {
    const key = String(id);
    if (detailCache.has(key)) return detailCache.get(key);
    const res = await fetch(`/api/dolap/product/${encodeURIComponent(key)}`, {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' },
      signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (detailCache.size >= MAX_DETAIL_CACHE) {
      const oldestKey = detailCache.keys().next().value;
      if (oldestKey !== undefined) detailCache.delete(oldestKey);
    }
    detailCache.set(key, data);
    return data;
  }

  async function fetchAutocomplete(keyword, signal) {
    const kw = String(keyword || '').trim();
    if (kw.length < 2) return [];
    const res = await fetch(`/api/dolap/autocomplete?keyword=${encodeURIComponent(kw)}`, {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' },
      signal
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
