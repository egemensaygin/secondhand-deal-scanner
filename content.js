(() => {
  'use strict';

  const SDS = window.__SDS;
  if (!SDS || !SDS.storage || !SDS.analyzer || !SDS.api || !SDS.ui) {
    console.error('[Secondhand Deal Scanner] Required modules failed to load.');
    return;
  }

  // Tear down any previously mounted instance (prevents duplicate global listeners / observer wars
  // if both unpacked extension and userscript run on the same page).
  if (typeof window.__SDS_CLEANUP === 'function') {
    try { window.__SDS_CLEANUP(); } catch (_) {}
  }

  const $ = (id) => document.getElementById(id);

  const state = {
    open: false,
    viewMode: 'grid',
    watchTimer: null,
    items: [],
    seenIds: new Set(),
    savedMap: SDS.storage.loadSavedMap(),
    blockedSellers: SDS.storage.loadBlockedSellers(),
    savedSearches: SDS.storage.loadSavedSearches(),
    nextPage: 0,
    totalCount: 0,
    totalPages: 0,
    hasMore: true,
    scanning: false,
    stopRequested: false,
    modalItem: null,
    modalImgIdx: 0,
    api: {
      text: new URLSearchParams(location.search).get('text') || '',
      order: 'SUITABLE',
      categoryId: '',
      condition: '',
      minPrice: '',
      maxPrice: ''
    },
    local: {
      minDiscount: 0,
      onlyRealDiscount: false,
      onlyDiscounted: false,
      onlyFlash: false,
      onlyCoupon: false,
      onlyMinPriceBadge: false,
      onlyFreeShip: false,
      onlyBiddable: false,
      hideBoosted: false,
      hideDefected: false,
      hideSuspicious: false,
      hideInactive: false,
      onlyTrustedSeller: false,
      onlyVerifiedOrVideo: false,
      onlySaved: false,
      brand: '',
      color: '',
      size: '',
      keyword: '',
      exclude: '',
      sort: 'API'
    }
  };

  const { fab, root } = SDS.ui.buildShell(state);

  const CURRENT_VERSION = window.__SDS_VERSION ||
    (typeof chrome !== 'undefined' && chrome?.runtime?.getManifest?.()?.version) ||
    '2.0.1';
  const verBadge = $('dp-ver-badge');
  if (verBadge) verBadge.textContent = `v${CURRENT_VERSION}`;

  let detectedRemoteVersion = '';

  function showUpdateAvailable(remoteVer) {
    detectedRemoteVersion = remoteVer;
    const btn = $('dp-update-btn');
    if (btn) {
      btn.textContent = `v${remoteVer} Güncelle`;
      btn.style.display = 'inline-flex';
    }
    if (!fab.querySelector('.dp-fab-dot')) {
      SDS.ui.setHTML(fab, `${SDS.ui.ICONS.radar}<span>Fırsat Tarayıcı</span><span class="dp-fab-dot"></span>`);
    }
  }

  async function checkForUpdate() {
    try {
      // Official browser stores (AMO, Edge, Opera) manage updates automatically
      if (typeof chrome !== 'undefined' && chrome?.runtime?.getManifest?.()?.update_url) {
        return;
      }
      const CACHE_KEY = 'sds_update_check_v1';
      const TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && cached.ts && (Date.now() - cached.ts < TTL_MS) && cached.version) {
        if (SDS.analyzer.isNewerVersion(CURRENT_VERSION, cached.version)) {
          showUpdateAvailable(cached.version);
        }
        return;
      }

      const res = await fetch('https://raw.githubusercontent.com/egemensaygin/secondhand-deal-scanner/main/manifest.json', {
        credentials: 'omit',
        cache: 'no-store'
      });
      if (!res.ok) return;
      const data = await res.json();
      const remoteVer = String(data?.version || '').trim();
      if (!remoteVer) return;

      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), version: remoteVer }));
      if (SDS.analyzer.isNewerVersion(CURRENT_VERSION, remoteVer)) {
        showUpdateAvailable(remoteVer);
      }
    } catch (_) {
      // Silent fallback if offline or blocked by CSP
    }
  }

  // Zero-idle-CPU DOM remount guard via MutationObserver (protects against React/Next.js hydration wipes)
  const mountObserver = new MutationObserver(() => {
    if (!document.getElementById('dp-fab')) document.documentElement.appendChild(fab);
    if (!document.getElementById('dp-root')) document.documentElement.appendChild(root);
  });
  mountObserver.observe(document.documentElement, { childList: true });

  function setMobileSidebar(open) {
    $('dp-sidebar')?.classList.toggle('open', open);
    $('dp-sidebar-backdrop')?.classList.toggle('open', open);
  }

  let progressClearTimer = null;

  function setScanningUI(active, msg = '') {
    state.scanning = active;
    if (progressClearTimer) {
      clearTimeout(progressClearTimer);
      progressClearTimer = null;
    }
    document.querySelector('.dp-statusbar')?.classList.toggle('is-scanning', active);
    $('dp-stop-btn').style.display = active ? 'inline-block' : 'none';
    ['dp-search-btn', 'dp-scan5-btn', 'dp-scan25-btn', 'dp-slice-btn', 'dp-apply-api', 'dp-more1', 'dp-more5', 'dp-more15']
      .forEach(id => { $(id).disabled = active; });
    $('dp-progress').textContent = msg;
    if (!active && msg && !msg.startsWith('Hata') && !msg.startsWith('Hız limiti') && !msg.startsWith('Depolama')) {
      progressClearTimer = setTimeout(() => {
        if (!state.scanning && !state.watchTimer && window.innerWidth <= 768) {
          $('dp-progress').textContent = '';
        }
      }, 2400);
    }
  }

  function applySavedPriceTracking(enriched) {
    const saved = state.savedMap.get(enriched.id);
    if (!saved) return false;
    const baseline = saved._initialSavedPrice || saved._finalPrice || 0;
    if (baseline > 0 && enriched._finalPrice < baseline) {
      enriched._priceDroppedFrom = baseline;
    }
    const updatedArchive = SDS.storage.compactItemForArchive(enriched, saved);
    state.savedMap.set(enriched.id, updatedArchive);
    return true;
  }

  function persistSavedMapWithNotice() {
    const res = SDS.storage.saveSavedMap(state.savedMap);
    if (!res.ok) {
      $('dp-progress').textContent = 'Depolama alanı dolu! Eski favorileri temizleyin veya JSON yedek alın.';
    }
    return res;
  }

  let activeScanToken = 0;
  let scanAbort = null;

  function abortActiveScan() {
    if (scanAbort) {
      scanAbort.abort();
      scanAbort = null;
    }
  }

  function isAbortErr(err) {
    return err?.name === 'AbortError';
  }

  async function loadPages(count, reset = false) {
    if (state.scanning && !reset) return;
    abortActiveScan();
    const controller = new AbortController();
    scanAbort = controller;
    const scanToken = ++activeScanToken;

    if (reset) {
      if (state.local.onlySaved) {
        state.local.onlySaved = false;
        const savedChk = $('dp-f-saved');
        if (savedChk) savedChk.checked = false;
      }
      state.items = [];
      state.seenIds.clear();
      state.nextPage = 0;
      state.hasMore = true;
      state.totalCount = 0;
      state.totalPages = 0;
      $('dp-grid-wrap').scrollTop = 0;
    }

    if (!state.hasMore) {
      $('dp-progress').textContent = 'Bu sorguda daha fazla sayfa kalmadı.';
      return;
    }

    state.stopRequested = false;
    setScanningUI(true, 'Tarama başlatılıyor...');
    let savedMapTouched = false;

    try {
      for (let i = 0; i < count; i++) {
        if (state.stopRequested || !state.hasMore || scanToken !== activeScanToken || controller.signal.aborted) break;
        const page = state.nextPage;
        $('dp-progress').textContent = `Sayfa ${page + 1} çekiliyor... (${state.items.length} ürün)`;

        const data = await SDS.api.fetchPage(state.api, page, (attempt, maxRetries, waitMs) => {
          if (scanToken === activeScanToken) {
            $('dp-progress').textContent = `Hız limiti (429): ${Math.round(waitMs / 1000)}sn bekleniyor... (${attempt}/${maxRetries})`;
          }
        }, controller.signal);
        if (scanToken !== activeScanToken) return;

        const products = Array.isArray(data?.products) ? data.products : [];
        const pageInfo = data?.pageInfo || {};

        if (pageInfo.totalCount) state.totalCount = pageInfo.totalCount;
        if (pageInfo.totalPages) state.totalPages = pageInfo.totalPages;

        for (const raw of products) {
          if (!state.seenIds.has(raw.id)) {
            state.seenIds.add(raw.id);
            const enriched = SDS.analyzer.enrichProduct(raw);
            if (applySavedPriceTracking(enriched)) savedMapTouched = true;
            state.items.push(enriched);
          }
        }

        state.nextPage = page + 1;
        state.hasMore = pageInfo.hasNext !== false && products.length > 0;

        const isLastStep = i === count - 1 || !state.hasMore || state.stopRequested;
        if (i === 0 || (i + 1) % 3 === 0 || isLastStep) {
          SDS.analyzer.computeDealScores(state.items);
          SDS.ui.updateDynamicFacets(state);
        }
        SDS.ui.render(state, { appendOnly: !reset || i > 0 });

        if (!isLastStep && scanToken === activeScanToken) {
          await SDS.api.sleep(320, controller.signal);
        }
      }

      if (savedMapTouched) persistSavedMapWithNotice();

      if (scanToken === activeScanToken) {
        SDS.analyzer.computeDealScores(state.items);
        SDS.ui.updateDynamicFacets(state);
        SDS.ui.render(state, { preserveScroll: true });
        $('dp-progress').textContent = state.stopRequested
          ? `Durduruldu. Toplam ${state.items.length} ürün.`
          : `Tamamlandı. Toplam ${state.items.length} ürün yüklendi.`;
      }
    } catch (err) {
      if (savedMapTouched) persistSavedMapWithNotice();
      if (scanToken === activeScanToken) {
        if (isAbortErr(err) && state.stopRequested) {
          SDS.analyzer.computeDealScores(state.items);
          SDS.ui.updateDynamicFacets(state);
          SDS.ui.render(state, { preserveScroll: true });
          $('dp-progress').textContent = `Durduruldu. Toplam ${state.items.length} ürün.`;
        } else if (!isAbortErr(err)) {
          $('dp-progress').textContent = err.message === 'RATE_LIMIT'
            ? 'Hız limiti (429) aşıldı. Birkaç saniye bekleyip "+200 Ürün" ile devam edebilirsin.'
            : `Hata: ${err.message}`;
        }
      }
    } finally {
      if (scanToken === activeScanToken) {
        if (scanAbort === controller) scanAbort = null;
        setScanningUI(false, $('dp-progress').textContent);
      }
    }
  }

  async function loadSlicedScan() {
    abortActiveScan();
    const controller = new AbortController();
    scanAbort = controller;
    const scanToken = ++activeScanToken;

    syncApiInputs();
    if (state.local.onlySaved) {
      state.local.onlySaved = false;
      const savedChk = $('dp-f-saved');
      if (savedChk) savedChk.checked = false;
    }
    state.items = [];
    state.seenIds.clear();
    state.nextPage = 0;
    state.hasMore = false;
    $('dp-grid-wrap').scrollTop = 0;
    state.stopRequested = false;

    const slices = [
      ['0', '250'],
      ['250', '500'],
      ['500', '1000'],
      ['1000', '2500'],
      ['2500', '']
    ];

    setScanningUI(true, 'Fiyat dilimli tarama başlatılıyor...');
    let firstSliceBatch = true;
    let stepCount = 0;
    let savedMapTouched = false;

    try {
      for (const [minP, maxP] of slices) {
        if (state.stopRequested || scanToken !== activeScanToken || controller.signal.aborted) break;
        const sliceApi = { ...state.api, minPrice: minP, maxPrice: maxP };
        for (let page = 0; page < 4; page++) {
          if (state.stopRequested || scanToken !== activeScanToken || controller.signal.aborted) break;
          $('dp-progress').textContent = `Dilim ${minP}-${maxP || '∞'} TL (Sayfa ${page + 1}/4)... (${state.items.length} ürün)`;
          const data = await SDS.api.fetchPage(sliceApi, page, (attempt, maxRetries, waitMs) => {
            if (scanToken === activeScanToken) {
              $('dp-progress').textContent = `Hız limiti (429): ${Math.round(waitMs / 1000)}sn bekleniyor... (${attempt}/${maxRetries})`;
            }
          }, controller.signal);
          if (scanToken !== activeScanToken) return;
          const products = Array.isArray(data?.products) ? data.products : [];
          for (const raw of products) {
            if (!state.seenIds.has(raw.id)) {
              state.seenIds.add(raw.id);
              const enriched = SDS.analyzer.enrichProduct(raw);
              if (applySavedPriceTracking(enriched)) savedMapTouched = true;
              state.items.push(enriched);
            }
          }
          stepCount++;
          if (firstSliceBatch || stepCount % 3 === 0) {
            SDS.analyzer.computeDealScores(state.items);
            SDS.ui.updateDynamicFacets(state);
          }
          SDS.ui.render(state, { appendOnly: !firstSliceBatch });
          firstSliceBatch = false;
          if (data?.pageInfo?.hasNext === false || !products.length) break;
          await SDS.api.sleep(320, controller.signal);
        }
      }

      if (savedMapTouched) persistSavedMapWithNotice();

      if (scanToken === activeScanToken) {
        SDS.analyzer.computeDealScores(state.items);
        SDS.ui.updateDynamicFacets(state);
        SDS.ui.render(state, { preserveScroll: true });
        $('dp-progress').textContent = state.stopRequested
          ? `Durduruldu. Toplam ${state.items.length} benzersiz ürün.`
          : `Dilimli tarama tamamlandı. Toplam ${state.items.length} benzersiz ürün.`;
      }
    } catch (err) {
      if (savedMapTouched) persistSavedMapWithNotice();
      if (scanToken === activeScanToken) {
        if (isAbortErr(err) && state.stopRequested) {
          SDS.analyzer.computeDealScores(state.items);
          SDS.ui.updateDynamicFacets(state);
          SDS.ui.render(state, { preserveScroll: true });
          $('dp-progress').textContent = `Durduruldu. Toplam ${state.items.length} benzersiz ürün.`;
        } else if (!isAbortErr(err)) {
          $('dp-progress').textContent = `Hata: ${err.message}`;
        }
      }
    } finally {
      if (scanToken === activeScanToken) {
        if (scanAbort === controller) scanAbort = null;
        setScanningUI(false, $('dp-progress').textContent);
      }
    }
  }

  function toggleSave(id) {
    const nowSaved = !state.savedMap.has(id);
    if (!nowSaved) {
      state.savedMap.delete(id);
    } else {
      const item = state.items.find(x => x.id === id) || (state.modalItem?.id === id ? state.modalItem : null);
      if (item) {
        state.savedMap.set(id, SDS.storage.compactItemForArchive(item));
      }
    }
    persistSavedMapWithNotice();
    SDS.ui.updateFavsButton(state);

    if (state.local.onlySaved) {
      SDS.ui.render(state, { preserveScroll: true });
    } else {
      document.querySelectorAll(`[data-save="${id}"]`).forEach(btn => {
        btn.classList.toggle('saved', nowSaved);
        btn.classList.toggle('dp-favs-active', nowSaved && !btn.classList.contains('dp-save-btn'));
        SDS.ui.setHTML(btn, nowSaved ? SDS.ui.ICONS.bookmarkFill : SDS.ui.ICONS.bookmark);
      });
    }
    if (state.modalItem?.id === id) SDS.ui.renderModal(state);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.documentElement.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function exportCSV() {
    const rows = SDS.analyzer.filterAndSortItems(state.items, state.local, state.savedMap, state.blockedSellers);
    const headers = ['ID', 'Marka', 'Başlık', 'Fiyat', 'EskiFiyat', 'İndirim%', 'Gerçekİndirim', 'Etiket', 'Durum', 'Beğeni', 'Sepet', 'Görüntülenme', 'Satıcı', 'Link'];
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...rows.map(p => [
        p.id,
        p.brand?.title || '',
        p.title,
        p._finalPrice,
        p._basePrice,
        p._discountPct,
        p._isRealDiscount ? 'Evet' : 'Hayır',
        p._promoLabel,
        p.condition,
        p._likes,
        p._baskets,
        p._views,
        p.owner?.nickname || '',
        p._url
      ].map(csvEscape).join(','))
    ];
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `deal-scanner-${Date.now()}.csv`);
  }

  function syncApiInputs() {
    state.api.text = $('dp-q').value;
    state.api.order = $('dp-order').value;
    state.api.categoryId = $('dp-cat').value;
    state.api.condition = $('dp-cond').value;
    state.api.minPrice = $('dp-minp').value.trim();
    state.api.maxPrice = $('dp-maxp').value.trim();
  }

  function syncLocalInputs() {
    state.local.minDiscount = Number($('dp-mindisc').value);
    $('dp-mindisc-val').textContent = `%${state.local.minDiscount}`;
    state.local.onlyRealDiscount = $('dp-f-realdisc').checked;
    state.local.onlyDiscounted = $('dp-f-disc').checked;
    state.local.onlyFlash = $('dp-f-flash').checked;
    state.local.onlyCoupon = $('dp-f-coupon').checked;
    state.local.onlyMinPriceBadge = $('dp-f-minprice').checked;
    state.local.onlyFreeShip = $('dp-f-freeship').checked;
    state.local.onlyBiddable = $('dp-f-bid').checked;
    state.local.hideBoosted = $('dp-f-noboost').checked;
    state.local.hideDefected = $('dp-f-nodefect').checked;
    state.local.hideSuspicious = $('dp-f-nosuspicious').checked;
    state.local.hideInactive = $('dp-f-noinactive').checked;
    state.local.onlyTrustedSeller = $('dp-f-trusted').checked;
    state.local.onlyVerifiedOrVideo = $('dp-f-verified').checked;
    state.local.onlySaved = $('dp-f-saved').checked;
    state.local.brand = $('dp-f-brand').value;
    state.local.color = $('dp-f-color').value;
    state.local.size = $('dp-f-size').value;
    state.local.keyword = $('dp-kw').value;
    state.local.exclude = $('dp-ex').value;
    state.local.sort = $('dp-local-sort').value;
    SDS.ui.render(state);
  }

  // Event-driven SPA URL sync (zero background interval polling)
  let lastHref = location.href;
  function syncFromUrlIfChanged() {
    if (location.href === lastHref) return;
    lastHref = location.href;
    const newText = new URLSearchParams(location.search).get('text') || '';
    if (newText && newText !== state.api.text) {
      state.api.text = newText;
      const qEl = $('dp-q');
      if (qEl) qEl.value = newText;
    }
  }
  window.addEventListener('popstate', syncFromUrlIfChanged);
  if (!window.__SDS_HISTORY_HOOKED) {
    window.__SDS_HISTORY_HOOKED = true;
    ['pushState', 'replaceState'].forEach(method => {
      const orig = history[method];
      if (typeof orig === 'function') {
        history[method] = function (...args) {
          const ret = orig.apply(this, args);
          window.dispatchEvent(new CustomEvent('sds:urlchange'));
          return ret;
        };
      }
    });
  }
  window.addEventListener('sds:urlchange', syncFromUrlIfChanged);

  // Olay Dinleyicileri
  let prevHostOverflow = '';

  function setScannerOpen(open) {
    if (state.open === open) return;
    state.open = open;
    root.classList.toggle('open', open);
    fab.classList.toggle('dp-fab-hidden', open);
    if (open) {
      prevHostOverflow = document.documentElement.style.overflow || '';
      document.documentElement.style.overflow = 'hidden';
      checkForUpdate();
      if (state.items.length === 0) {
        loadPages(3, true);
      }
    } else {
      setMobileSidebar(false);
      closeAutocomplete();
      document.documentElement.style.overflow = prevHostOverflow;
      fab.focus();
    }
  }

  fab.addEventListener('click', () => {
    setScannerOpen(!state.open);
  });

  $('dp-update-btn').addEventListener('click', () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const greasyUrl = 'https://greasyfork.org/tr/scripts/611070-secondhand-deal-scanner-unofficial';
    const releaseUrl = 'https://github.com/egemensaygin/secondhand-deal-scanner/releases/latest';

    if (isIOS) {
      const openPage = confirm(
        `Yeni sürüm (v${detectedRemoteVersion}) mevcut. (Kurulu: v${CURRENT_VERSION})\n\n` +
        `iOS Safari'de güncellemek için:\n` +
        `1) Adres çubuğundaki aA / Uzantılar menüsünden Userscripts'i açıp bulut indirme ikonuna dokunabilirsiniz,\n` +
        `2) Veya Tamam'a basarak Greasy Fork sayfasını açabilirsiniz.`
      );
      if (openPage) window.open(greasyUrl, '_blank', 'noopener');
      return;
    }

    const targetUrl = window.__SDS_USERSCRIPT ? greasyUrl : releaseUrl;
    window.open(targetUrl, '_blank', 'noopener');
  });

  setTimeout(checkForUpdate, 2500);

  $('dp-close-btn').addEventListener('click', () => {
    setScannerOpen(false);
  });

  $('dp-favs-btn').addEventListener('click', () => {
    state.local.onlySaved = !state.local.onlySaved;
    const savedChk = $('dp-f-saved');
    if (savedChk) savedChk.checked = state.local.onlySaved;
    setMobileSidebar(false);
    SDS.ui.render(state);
  });

  $('dp-scroll-top').addEventListener('click', () => {
    $('dp-grid-wrap')?.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('dp-expand-top').addEventListener('click', () => {
    root.classList.remove('dp-compact');
    $('dp-q')?.focus();
  });

  // Auto-collapse top header on mobile downward scroll to maximize listing area
  let lastGridScrollY = 0;
  let compactLockUntil = 0;
  $('dp-grid-wrap').addEventListener('scroll', (e) => {
    const y = Math.max(0, e.target.scrollTop);
    $('dp-scroll-top')?.classList.toggle('visible', y > 360);
    if (window.innerWidth > 768) return;
    const now = Date.now();
    if (now < compactLockUntil) {
      lastGridScrollY = y;
      return;
    }
    const dy = y - lastGridScrollY;
    lastGridScrollY = y;
    const isCompact = root.classList.contains('dp-compact');
    if (y < 24 && isCompact) {
      root.classList.remove('dp-compact');
      compactLockUntil = now + 260;
    } else if (y > 56 && dy > 14 && !isCompact) {
      root.classList.add('dp-compact');
      compactLockUntil = now + 260;
    } else if (dy < -24 && isCompact) {
      root.classList.remove('dp-compact');
      compactLockUntil = now + 260;
    }
  }, { passive: true });

  function hasPendingApiFilterChanges() {
    return (
      $('dp-cat').value !== state.api.categoryId ||
      $('dp-cond').value !== state.api.condition ||
      $('dp-minp').value.trim() !== state.api.minPrice ||
      $('dp-maxp').value.trim() !== state.api.maxPrice
    );
  }

  $('dp-filter-toggle').addEventListener('click', () => {
    const isOpen = $('dp-sidebar')?.classList.contains('open');
    setMobileSidebar(!isOpen);
  });
  $('dp-sidebar-close').addEventListener('click', () => {
    const apiChanged = hasPendingApiFilterChanges();
    setMobileSidebar(false);
    if (apiChanged) {
      syncApiInputs();
      loadPages(3, true);
    }
  });
  $('dp-sidebar-backdrop').addEventListener('click', () => setMobileSidebar(false));

  $('dp-order').addEventListener('change', () => {
    if (state.local.sort !== 'API') {
      state.local.sort = 'API';
      const localSortEl = $('dp-local-sort');
      if (localSortEl) localSortEl.value = 'API';
    }
    syncApiInputs();
    loadPages(3, true);
  });

  ['dp-cat', 'dp-cond'].forEach(id => {
    $(id).addEventListener('change', () => {
      syncApiInputs();
      loadPages(3, true);
    });
  });

  ['dp-minp', 'dp-maxp'].forEach(id => {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        setMobileSidebar(false);
        syncApiInputs();
        loadPages(3, true);
      }
    });
  });

  $('dp-search-btn').addEventListener('click', () => { closeAutocomplete(); syncApiInputs(); loadPages(3, true); });
  $('dp-apply-api').addEventListener('click', () => { setMobileSidebar(false); syncApiInputs(); loadPages(3, true); });
  $('dp-scan5-btn').addEventListener('click', () => { closeAutocomplete(); syncApiInputs(); loadPages(15, true); });
  $('dp-scan25-btn').addEventListener('click', () => { closeAutocomplete(); syncApiInputs(); loadPages(50, true); });
  $('dp-slice-btn').addEventListener('click', () => { closeAutocomplete(); loadSlicedScan(); });
  $('dp-more1').addEventListener('click', () => loadPages(3, false));
  $('dp-more5').addEventListener('click', () => loadPages(10, false));
  $('dp-more15').addEventListener('click', () => loadPages(25, false));
  $('dp-stop-btn').addEventListener('click', () => {
    state.stopRequested = true;
    abortActiveScan();
  });
  $('dp-csv-btn').addEventListener('click', exportCSV);

  $('dp-view-btn').addEventListener('click', () => {
    state.viewMode = state.viewMode === 'grid' ? 'table' : 'grid';
    SDS.ui.setHTML(
      $('dp-view-btn'),
      state.viewMode === 'grid'
        ? `${SDS.ui.ICONS.table}<span>Tablo</span>`
        : `${SDS.ui.ICONS.grid}<span>Kart</span>`
    );
    SDS.ui.render(state);
  });

  $('dp-watch-btn').addEventListener('click', () => {
    const btn = $('dp-watch-btn');
    if (state.watchTimer) {
      clearInterval(state.watchTimer);
      state.watchTimer = null;
      btn.classList.remove('dp-btn-active');
      SDS.ui.setHTML(btn, `${SDS.ui.ICONS.bell}<span>Alarm</span>`);
      $('dp-progress').textContent = 'Canlı ilan alarmı durduruldu.';
      return;
    }

    // Request browser notification permission non-blockingly so iOS Safari or
    // dismissed permission prompts never block the 60s live watcher from starting.
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        const p = Notification.requestPermission();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }

    syncApiInputs();
    btn.classList.add('dp-btn-active');
    SDS.ui.setHTML(btn, `${SDS.ui.ICONS.bell}<span>Alarm Açık</span>`);
    $('dp-progress').textContent = 'Canlı alarm aktif (60sn aralıkla kontrol ediliyor)...';

    state.watchTimer = setInterval(async () => {
      if (state.scanning) return;
      try {
        const watchApi = { ...state.api, order: 'NEWEST' };
        const data = await SDS.api.fetchPage(watchApi, 0);
        const products = Array.isArray(data?.products) ? data.products : [];
        let newCount = 0;
        let savedTouched = false;
        const newlyAdded = [];
        for (const raw of products) {
          if (!state.seenIds.has(raw.id)) {
            state.seenIds.add(raw.id);
            const enriched = SDS.analyzer.enrichProduct(raw);
            if (applySavedPriceTracking(enriched)) savedTouched = true;
            state.items.unshift(enriched);
            newlyAdded.push(enriched);
            newCount++;
          } else {
            const existing = state.items.find(x => x.id === raw.id);
            if (existing) {
              const refreshed = SDS.analyzer.enrichProduct(raw);
              Object.assign(existing, refreshed);
              if (applySavedPriceTracking(existing)) savedTouched = true;
            }
          }
        }
        if (savedTouched) persistSavedMapWithNotice();
        if (newCount > 0) {
          SDS.analyzer.computeDealScores(state.items);
          SDS.ui.updateDynamicFacets(state);
          SDS.ui.render(state, { preserveScroll: true });
          $('dp-progress').textContent = `${newCount} yeni ilan eklendi.`;
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(`${newCount} yeni ilan bulundu!`, {
              body: newlyAdded[0]?.title || 'Yeni ilanlar listeye eklendi.'
            });
          }
        }
      } catch (_) {
        // Ignore transient background poll errors
      }
    }, 60000);
  });

  let acTimer = null;
  let acAbort = null;
  let acActiveIdx = -1;

  function closeAutocomplete() {
    clearTimeout(acTimer);
    acTimer = null;
    if (acAbort) {
      acAbort.abort();
      acAbort = null;
    }
    acActiveIdx = -1;
    SDS.ui.renderAutocomplete([]);
  }

  function highlightAcItem(items) {
    items.forEach((el, idx) => {
      el.classList.toggle('active', idx === acActiveIdx);
      if (idx === acActiveIdx) el.scrollIntoView({ block: 'nearest' });
    });
  }

  $('dp-q').addEventListener('input', () => {
    clearTimeout(acTimer);
    if (acAbort) {
      acAbort.abort();
      acAbort = null;
    }
    acActiveIdx = -1;
    const val = $('dp-q').value.trim();
    if (val.length < 2) {
      SDS.ui.renderAutocomplete([]);
      return;
    }
    acTimer = setTimeout(async () => {
      const controller = new AbortController();
      acAbort = controller;
      try {
        const list = await SDS.api.fetchAutocomplete(val, controller.signal);
        if (!controller.signal.aborted && $('dp-q').value.trim() === val) {
          acActiveIdx = -1;
          SDS.ui.renderAutocomplete(list);
        }
      } catch (_) {
        if (!controller.signal.aborted) SDS.ui.renderAutocomplete([]);
      } finally {
        if (acAbort === controller) acAbort = null;
      }
    }, 220);
  });

  $('dp-ac-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ac]');
    if (!btn) return;
    $('dp-q').value = btn.dataset.ac;
    closeAutocomplete();
    syncApiInputs();
    loadPages(3, true);
  });

  function onDocOutsideClick(e) {
    if (!e.target.closest('.dp-search-wrap')) {
      closeAutocomplete();
    }
  }
  document.addEventListener('click', onDocOutsideClick);

  // Native <input type="search"> clear ('×') button fires 'search' event when emptied
  $('dp-q').addEventListener('search', () => {
    const val = $('dp-q').value.trim();
    if (val === '' && state.api.text.trim() !== '') {
      closeAutocomplete();
      syncApiInputs();
      loadPages(3, true);
    }
  });

  $('dp-q').addEventListener('keydown', (e) => {
    const acList = $('dp-ac-list');
    const items = acList?.classList.contains('open')
      ? [...acList.querySelectorAll('.dp-ac-item')]
      : [];

    if (e.key === 'ArrowDown' && items.length) {
      e.preventDefault();
      acActiveIdx = (acActiveIdx + 1) % items.length;
      highlightAcItem(items);
      return;
    }
    if (e.key === 'ArrowUp' && items.length) {
      e.preventDefault();
      acActiveIdx = (acActiveIdx - 1 + items.length) % items.length;
      highlightAcItem(items);
      return;
    }
    if (e.key === 'Escape' && acList?.classList.contains('open')) {
      e.preventDefault();
      e.stopPropagation();
      closeAutocomplete();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (acActiveIdx >= 0 && items[acActiveIdx]) {
        $('dp-q').value = items[acActiveIdx].dataset.ac || $('dp-q').value;
      }
      closeAutocomplete();
      syncApiInputs();
      loadPages(3, true);
    }
  });

  [
    'dp-mindisc', 'dp-f-realdisc', 'dp-f-disc', 'dp-f-flash', 'dp-f-coupon',
    'dp-f-minprice', 'dp-f-freeship', 'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect',
    'dp-f-nosuspicious', 'dp-f-noinactive', 'dp-f-trusted', 'dp-f-verified', 'dp-f-saved',
    'dp-f-brand', 'dp-f-color', 'dp-f-size', 'dp-kw', 'dp-ex', 'dp-local-sort'
  ].forEach(id => {
    $(id).addEventListener('input', syncLocalInputs);
    $(id).addEventListener('change', syncLocalInputs);
  });

  function resetAllFilters(includeServer = false) {
    $('dp-mindisc').value = 0;
    ['dp-f-realdisc', 'dp-f-disc', 'dp-f-flash', 'dp-f-coupon', 'dp-f-minprice', 'dp-f-freeship', 'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect', 'dp-f-nosuspicious', 'dp-f-noinactive', 'dp-f-trusted', 'dp-f-verified', 'dp-f-saved']
      .forEach(id => { $(id).checked = false; });
    ['dp-f-brand', 'dp-f-color', 'dp-f-size'].forEach(id => { $(id).value = ''; });
    $('dp-kw').value = '';
    $('dp-ex').value = '';
    $('dp-local-sort').value = 'API';

    if (includeServer) {
      const serverWasActive = Boolean(state.api.categoryId || state.api.condition || state.api.minPrice || state.api.maxPrice);
      $('dp-cat').value = '';
      $('dp-cond').value = '';
      $('dp-minp').value = '';
      $('dp-maxp').value = '';
      syncApiInputs();
      syncLocalInputs();
      if (serverWasActive) loadPages(3, true);
      return;
    }
    syncLocalInputs();
  }

  $('dp-reset-local').addEventListener('click', () => resetAllFilters(true));

  $('dp-chips-bar').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chip-clear]');
    if (!chip) return;
    const key = chip.dataset.chipClear;
    if (key === 'all') {
      resetAllFilters(true);
      return;
    }
    if (key === 'api:categoryId') { $('dp-cat').value = ''; syncApiInputs(); loadPages(3, true); return; }
    if (key === 'api:condition') { $('dp-cond').value = ''; syncApiInputs(); loadPages(3, true); return; }
    if (key === 'api:price') { $('dp-minp').value = ''; $('dp-maxp').value = ''; syncApiInputs(); loadPages(3, true); return; }

    const checkboxMap = {
      'local:onlyRealDiscount': 'dp-f-realdisc',
      'local:onlyDiscounted': 'dp-f-disc',
      'local:onlyFlash': 'dp-f-flash',
      'local:onlyCoupon': 'dp-f-coupon',
      'local:onlyMinPriceBadge': 'dp-f-minprice',
      'local:onlyFreeShip': 'dp-f-freeship',
      'local:onlyBiddable': 'dp-f-bid',
      'local:onlyTrustedSeller': 'dp-f-trusted',
      'local:onlyVerifiedOrVideo': 'dp-f-verified',
      'local:hideBoosted': 'dp-f-noboost',
      'local:hideDefected': 'dp-f-nodefect',
      'local:hideSuspicious': 'dp-f-nosuspicious',
      'local:hideInactive': 'dp-f-noinactive',
      'local:onlySaved': 'dp-f-saved'
    };
    if (checkboxMap[key]) {
      $(checkboxMap[key]).checked = false;
    } else if (key === 'local:minDiscount') {
      $('dp-mindisc').value = 0;
    } else if (key === 'local:sort') {
      $('dp-local-sort').value = 'API';
    } else if (key === 'local:brand') {
      $('dp-f-brand').value = '';
    } else if (key === 'local:color') {
      $('dp-f-color').value = '';
    } else if (key === 'local:size') {
      $('dp-f-size').value = '';
    } else if (key === 'local:keyword') {
      $('dp-kw').value = '';
    } else if (key === 'local:exclude') {
      $('dp-ex').value = '';
    }
    syncLocalInputs();
  });

  $('dp-clear-blocked').addEventListener('click', () => {
    if (!state.blockedSellers.size) return;
    if (!confirm(`Gizlenen ${state.blockedSellers.size} satıcı engeli kaldırılsın mı?`)) return;
    state.blockedSellers.clear();
    SDS.storage.saveBlockedSellers(state.blockedSellers);
    SDS.ui.updateDynamicFacets(state);
    SDS.ui.render(state);
  });

  $('dp-save-search-btn').addEventListener('click', () => {
    syncApiInputs();
    const defaultName = state.api.text.trim() || 'Filtreli Arama';
    const name = prompt('Kayıtlı arama adı:', defaultName);
    if (!name || !name.trim()) return;
    state.savedSearches.push({
      name: name.trim(),
      api: { ...state.api },
      local: { ...state.local }
    });
    SDS.storage.saveSavedSearches(state.savedSearches);
    SDS.ui.updateDynamicFacets(state);
  });

  function applySavedSearchByIndex(idxStr) {
    if (idxStr === '') return;
    const preset = state.savedSearches[Number(idxStr)];
    if (!preset) return;
    Object.assign(state.api, preset.api);
    Object.assign(state.local, preset.local);
    $('dp-q').value = state.api.text || '';
    $('dp-order').value = state.api.order || 'SUITABLE';
    $('dp-cat').value = state.api.categoryId || '';
    $('dp-cond').value = state.api.condition || '';
    $('dp-minp').value = state.api.minPrice || '';
    $('dp-maxp').value = state.api.maxPrice || '';
    $('dp-mindisc').value = state.local.minDiscount || 0;
    $('dp-mindisc-val').textContent = `%${state.local.minDiscount || 0}`;
    $('dp-f-realdisc').checked = Boolean(state.local.onlyRealDiscount);
    $('dp-f-disc').checked = Boolean(state.local.onlyDiscounted);
    $('dp-f-flash').checked = Boolean(state.local.onlyFlash);
    $('dp-f-coupon').checked = Boolean(state.local.onlyCoupon);
    $('dp-f-minprice').checked = Boolean(state.local.onlyMinPriceBadge);
    $('dp-f-freeship').checked = Boolean(state.local.onlyFreeShip);
    $('dp-f-bid').checked = Boolean(state.local.onlyBiddable);
    $('dp-f-noboost').checked = Boolean(state.local.hideBoosted);
    $('dp-f-nodefect').checked = Boolean(state.local.hideDefected);
    $('dp-f-nosuspicious').checked = Boolean(state.local.hideSuspicious);
    $('dp-f-noinactive').checked = Boolean(state.local.hideInactive);
    $('dp-f-trusted').checked = Boolean(state.local.onlyTrustedSeller);
    $('dp-f-verified').checked = Boolean(state.local.onlyVerifiedOrVideo);
    $('dp-f-saved').checked = Boolean(state.local.onlySaved);
    $('dp-kw').value = state.local.keyword || '';
    $('dp-ex').value = state.local.exclude || '';
    $('dp-local-sort').value = state.local.sort || 'API';
    SDS.ui.updateDynamicFacets(state);
    $('dp-f-brand').value = state.local.brand || '';
    $('dp-f-color').value = state.local.color || '';
    $('dp-f-size').value = state.local.size || '';
    $('dp-saved-searches').value = idxStr;
    setMobileSidebar(false);
    loadPages(3, true);
  }

  $('dp-saved-searches').addEventListener('change', (e) => {
    applySavedSearchByIndex(e.target.value);
  });

  $('dp-load-search-btn').addEventListener('click', () => {
    applySavedSearchByIndex($('dp-saved-searches').value);
  });

  $('dp-del-search-btn').addEventListener('click', () => {
    const sel = $('dp-saved-searches');
    if (sel.value === '') return;
    const preset = state.savedSearches[Number(sel.value)];
    if (!confirm(`"${preset?.name || 'Seçili arama'}" kaydı silinsin mi?`)) return;
    state.savedSearches.splice(Number(sel.value), 1);
    SDS.storage.saveSavedSearches(state.savedSearches);
    sel.value = '';
    SDS.ui.updateDynamicFacets(state);
  });

  $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    downloadBlob(blob, `deal-scanner-backup-${Date.now()}.json`);
  });

  $('dp-import-json').addEventListener('click', () => $('dp-import-file').click());

  $('dp-import-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      SDS.storage.importBackup(text);
      state.savedMap = SDS.storage.loadSavedMap();
      state.blockedSellers = SDS.storage.loadBlockedSellers();
      state.savedSearches = SDS.storage.loadSavedSearches();
      SDS.ui.updateDynamicFacets(state);
      SDS.ui.render(state);
      $('dp-progress').textContent = 'Yedek başarıyla geri yüklendi.';
    } catch (err) {
      $('dp-progress').textContent = `Yedek yükleme hatası: ${err.message}`;
    } finally {
      e.target.value = '';
    }
  });

  let detailAbort = null;

  async function openProductModal(id) {
    if (detailAbort) {
      detailAbort.abort();
      detailAbort = null;
    }
    SDS.ui.openModal(state, id);
    const item = state.modalItem;
    if (!item || item._detail || item._detailLoading) return;
    const controller = new AbortController();
    detailAbort = controller;
    item._detailLoading = true;
    SDS.ui.renderModalExtra(item);
    try {
      const detail = await SDS.api.fetchProductDetail(item.id, controller.signal);
      item._detail = detail;
    } catch (_) {
      // Ignore transient or aborted detail fetch failures; base modal remains usable
    } finally {
      item._detailLoading = false;
      if (detailAbort === controller) detailAbort = null;
      if (state.modalItem?.id === item.id) {
        SDS.ui.renderModalExtra(item);
      }
    }
  }

  $('dp-grid').addEventListener('click', (e) => {
    const emptyReset = e.target.closest('[data-empty-reset]');
    if (emptyReset) {
      resetAllFilters(true);
      return;
    }
    const sortTh = e.target.closest('[data-th-sort]');
    if (sortTh) {
      const nextSort = sortTh.dataset.thSort || 'API';
      state.local.sort = nextSort;
      $('dp-local-sort').value = nextSort;
      SDS.ui.render(state);
      return;
    }
    const blockBtn = e.target.closest('[data-block]');
    if (blockBtn) {
      e.stopPropagation();
      const nick = SDS.analyzer.trLower(blockBtn.dataset.block).trim();
      state.blockedSellers.add(nick);
      SDS.storage.saveBlockedSellers(state.blockedSellers);
      SDS.ui.updateDynamicFacets(state);
      SDS.ui.render(state, { preserveScroll: true });
      return;
    }
    const saveBtn = e.target.closest('[data-save]');
    if (saveBtn) {
      e.stopPropagation();
      toggleSave(Number(saveBtn.dataset.save));
      return;
    }
    const openEl = e.target.closest('[data-open]');
    if (openEl) {
      openProductModal(Number(openEl.dataset.open));
    }
  });

  $('dp-grid').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const openEl = e.target.closest('[data-open]');
      if (openEl && !e.target.closest('button, a')) {
        e.preventDefault();
        openProductModal(Number(openEl.dataset.open));
      }
    }
  });

  function stepModalImage(delta) {
    if (!state.modalItem) return;
    const imgs = SDS.ui.getModalImages(state.modalItem);
    if (imgs.length <= 1) return;
    state.modalImgIdx = (state.modalImgIdx + delta + imgs.length) % imgs.length;
    state.lightboxZoomed = false;
    SDS.ui.renderModal(state);
  }

  $('dp-modal-bg').addEventListener('click', (e) => {
    if (e.target.id === 'dp-modal-bg' || e.target.closest('#dp-m-close') || e.target.closest('[data-mclose]')) {
      SDS.ui.closeModal(state);
      return;
    }
    if (e.target.closest('#dp-m-save') && state.modalItem) {
      toggleSave(state.modalItem.id);
      return;
    }
    if (e.target.closest('#dp-m-share') && state.modalItem) {
      const p = state.modalItem;
      if (navigator.share) {
        navigator.share({ title: p.title, url: p._url }).catch(() => {});
      } else if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(p._url).then(() => {
          const btn = $('dp-m-share');
          if (btn) {
            SDS.ui.setHTML(btn, SDS.ui.ICONS.check);
            setTimeout(() => { if ($('dp-m-share')) SDS.ui.setHTML($('dp-m-share'), SDS.ui.ICONS.share); }, 1500);
          }
        }).catch(() => {});
      }
      return;
    }
    const itemNavBtn = e.target.closest('[data-mitem-nav]');
    if (itemNavBtn && state.modalItem) {
      const list = SDS.ui.getFilteredList();
      const idx = list.findIndex(x => x.id === state.modalItem.id);
      const next = list[idx + Number(itemNavBtn.dataset.mitemNav)];
      if (next) {
        openProductModal(next.id);
        $('dp-modal').scrollTop = 0;
      }
      return;
    }
    const navBtn = e.target.closest('[data-mnav]');
    if (navBtn) {
      e.stopPropagation();
      stepModalImage(Number(navBtn.dataset.mnav));
      return;
    }
    if (e.target.id === 'dp-modal-hero' || e.target.id === 'dp-m-zoom' || e.target.closest('#dp-m-zoom')) {
      SDS.ui.openLightbox(state);
      return;
    }
    const thumb = e.target.closest('[data-mimg]');
    if (thumb) {
      state.modalImgIdx = Number(thumb.dataset.mimg);
      SDS.ui.renderModal(state);
    }
  });

  $('dp-lightbox').addEventListener('click', (e) => {
    if (e.target.closest('#dp-lb-close') || e.target.id === 'dp-lb-stage' || e.target.id === 'dp-lightbox') {
      SDS.ui.closeLightbox(state);
      return;
    }
    const navBtn = e.target.closest('[data-lbnav]');
    if (navBtn) {
      e.stopPropagation();
      stepModalImage(Number(navBtn.dataset.lbnav));
      return;
    }
    if (e.target.id === 'dp-lb-img') {
      state.lightboxZoomed = !state.lightboxZoomed;
      SDS.ui.renderLightbox(state);
    }
  });

  // Touch swipe for modal & lightbox photos
  let swipeStartX = 0;
  let swipeStartY = 0;
  function attachSwipe(containerId) {
    const el = $(containerId);
    if (!el) return;
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (state.lightboxZoomed && containerId === 'dp-lightbox') return;
      if (!swipeStartX || !e.changedTouches.length) return;
      if (containerId === 'dp-modal' && !e.target.closest('.dp-modal-left')) return;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      swipeStartX = 0;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        stepModalImage(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }
  attachSwipe('dp-modal');
  attachSwipe('dp-lightbox');

  function stepModalListing(delta) {
    if (!state.modalItem) return;
    const list = SDS.ui.getFilteredList();
    const idx = list.findIndex(x => x.id === state.modalItem.id);
    const next = list[idx + delta];
    if (next) {
      openProductModal(next.id);
      $('dp-modal').scrollTop = 0;
    }
  }

  function onGlobalKeyDown(e) {
    if ($('dp-modal-bg')?.classList.contains('open') && state.modalItem) {
      if (e.key === 'ArrowRight') {
        if (e.shiftKey) stepModalListing(1);
        else stepModalImage(1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        if (e.shiftKey) stepModalListing(-1);
        else stepModalImage(-1);
        return;
      }
    }
    if (e.key === 'Escape') {
      if ($('dp-ac-list')?.classList.contains('open')) {
        closeAutocomplete();
      } else if ($('dp-lightbox')?.classList.contains('open')) {
        SDS.ui.closeLightbox(state);
      } else if ($('dp-modal-bg')?.classList.contains('open')) {
        SDS.ui.closeModal(state);
      } else if ($('dp-sidebar')?.classList.contains('open')) {
        setMobileSidebar(false);
      } else if (state.open) {
        setScannerOpen(false);
      }
    }
  }
  document.addEventListener('keydown', onGlobalKeyDown);

  window.__SDS_CLEANUP = () => {
    mountObserver.disconnect();
    abortActiveScan();
    if (detailAbort) { detailAbort.abort(); detailAbort = null; }
    closeAutocomplete();
    if (state.watchTimer) { clearInterval(state.watchTimer); state.watchTimer = null; }
    if (progressClearTimer) { clearTimeout(progressClearTimer); progressClearTimer = null; }
    if (state.open) document.documentElement.style.overflow = prevHostOverflow;
    document.removeEventListener('click', onDocOutsideClick);
    document.removeEventListener('keydown', onGlobalKeyDown);
    window.removeEventListener('popstate', syncFromUrlIfChanged);
    window.removeEventListener('sds:urlchange', syncFromUrlIfChanged);
  };

  SDS.ui.updateFavsButton(state);
  SDS.ui.updateDynamicFacets(state);
})();
