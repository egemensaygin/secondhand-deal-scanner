(() => {
  'use strict';

  const SDS = window.__SDS;
  if (!SDS || !SDS.storage || !SDS.analyzer || !SDS.api || !SDS.ui) {
    console.error('[Secondhand Deal Scanner] Required modules failed to load.');
    return;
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

  // Keep UI mounted if site scripts/hydration remove it
  setInterval(() => {
    if (!document.getElementById('dp-fab')) document.documentElement.appendChild(fab);
    if (!document.getElementById('dp-root')) document.documentElement.appendChild(root);
  }, 800);

  function setScanningUI(active, msg = '') {
    state.scanning = active;
    $('dp-stop-btn').style.display = active ? 'inline-block' : 'none';
    ['dp-search-btn', 'dp-scan5-btn', 'dp-scan25-btn', 'dp-slice-btn', 'dp-apply-api', 'dp-more1', 'dp-more5', 'dp-more15']
      .forEach(id => { $(id).disabled = active; });
    $('dp-progress').textContent = msg;
  }

  async function loadPages(count, reset = false) {
    if (state.scanning) return;

    if (reset) {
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

    try {
      for (let i = 0; i < count; i++) {
        if (state.stopRequested || !state.hasMore) break;
        const page = state.nextPage;
        $('dp-progress').textContent = `Sayfa ${page + 1} çekiliyor... (${state.items.length} ürün)`;

        const data = await SDS.api.fetchPage(state.api, page, (attempt, maxRetries, waitMs) => {
          $('dp-progress').textContent = `Hız limiti (429): ${Math.round(waitMs / 1000)}sn bekleniyor... (${attempt}/${maxRetries})`;
        });

        const products = Array.isArray(data?.products) ? data.products : [];
        const pageInfo = data?.pageInfo || {};

        if (pageInfo.totalCount) state.totalCount = pageInfo.totalCount;
        if (pageInfo.totalPages) state.totalPages = pageInfo.totalPages;

        for (const raw of products) {
          if (!state.seenIds.has(raw.id)) {
            state.seenIds.add(raw.id);
            const enriched = SDS.analyzer.enrichProduct(raw);
            const saved = state.savedMap.get(raw.id);
            if (saved && saved._finalPrice && enriched._finalPrice < saved._finalPrice) {
              enriched._priceDroppedFrom = saved._finalPrice;
            }
            state.items.push(enriched);
          }
        }

        state.nextPage = page + 1;
        state.hasMore = pageInfo.hasNext !== false && products.length > 0;

        SDS.analyzer.computeDealScores(state.items);
        $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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

  SDS.ui.updateDynamicFacets(state);
        SDS.ui.render(state);

        if (i < count - 1 && state.hasMore && !state.stopRequested) {
          await SDS.api.sleep(320);
        }
      }

      $('dp-progress').textContent = state.stopRequested
        ? `Durduruldu. Toplam ${state.items.length} ürün.`
        : `Tamamlandı. Toplam ${state.items.length} ürün yüklendi.`;
    } catch (err) {
      $('dp-progress').textContent = err.message === 'RATE_LIMIT'
        ? 'Hız limiti (429) aşıldı. Birkaç saniye bekleyip "+5 Sayfa" ile devam edebilirsin.'
        : `Hata: ${err.message}`;
    } finally {
      setScanningUI(false, $('dp-progress').textContent);
    }
  }

  function toggleSave(id) {
    if (state.savedMap.has(id)) {
      state.savedMap.delete(id);
    } else {
      const item = state.items.find(x => x.id === id);
      if (item) {
        state.savedMap.set(id, SDS.storage.compactItemForArchive(item));
      }
    }
    SDS.storage.saveSavedMap(state.savedMap);
    SDS.ui.render(state);
    if (state.modalItem?.id === id) SDS.ui.renderModal(state);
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
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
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
    state.local.onlySaved = $('dp-f-saved').checked;
    state.local.brand = $('dp-f-brand').value;
    state.local.color = $('dp-f-color').value;
    state.local.size = $('dp-f-size').value;
    state.local.keyword = $('dp-kw').value;
    state.local.exclude = $('dp-ex').value;
    state.local.sort = $('dp-local-sort').value;
    SDS.ui.render(state);
  }

  // SPA URL Takibi: Sayfa yenilenmeden arama yapıldığında arama kutusunu senkronize tut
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
  setInterval(syncFromUrlIfChanged, 1000);

  // Olay Dinleyicileri
  fab.addEventListener('click', () => {
    state.open = !state.open;
    root.classList.toggle('open', state.open);
    if (state.open && state.items.length === 0) {
      loadPages(2, true);
    }
  });

  $('dp-close-btn').addEventListener('click', () => {
    state.open = false;
    root.classList.remove('open');
  });

  $('dp-search-btn').addEventListener('click', () => { syncApiInputs(); loadPages(2, true); });
  $('dp-apply-api').addEventListener('click', () => { syncApiInputs(); loadPages(2, true); });
  $('dp-scan5-btn').addEventListener('click', () => { syncApiInputs(); loadPages(5, true); });
  $('dp-scan25-btn').addEventListener('click', () => { syncApiInputs(); loadPages(25, true); });
  $('dp-more1').addEventListener('click', () => loadPages(1, false));
  $('dp-more5').addEventListener('click', () => loadPages(5, false));
  $('dp-more15').addEventListener('click', () => loadPages(15, false));
  $('dp-stop-btn').addEventListener('click', () => { state.stopRequested = true; });
  $('dp-csv-btn').addEventListener('click', exportCSV);

  $('dp-view-btn').addEventListener('click', () => {
    state.viewMode = state.viewMode === 'grid' ? 'table' : 'grid';
    $('dp-view-btn').textContent = state.viewMode === 'grid' ? '📋 Tablo' : '🗂️ Kart';
    SDS.ui.render(state);
  });

  $('dp-watch-btn').addEventListener('click', async () => {
    const btn = $('dp-watch-btn');
    if (state.watchTimer) {
      clearInterval(state.watchTimer);
      state.watchTimer = null;
      btn.classList.remove('dp-btn-active');
      btn.textContent = '🔔 Alarm';
      $('dp-progress').textContent = 'Canlı ilan alarmı durduruldu.';
      return;
    }

    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }

    syncApiInputs();
    btn.classList.add('dp-btn-active');
    btn.textContent = '🔔 Alarm Açık';
    $('dp-progress').textContent = 'Canlı alarm aktif (60sn aralıkla kontrol ediliyor)...';

    state.watchTimer = setInterval(async () => {
      if (state.scanning) return;
      try {
        const watchApi = { ...state.api, order: 'NEWEST' };
        const data = await SDS.api.fetchPage(watchApi, 0);
        const products = Array.isArray(data?.products) ? data.products : [];
        let newCount = 0;
        const newlyAdded = [];
        for (const raw of products) {
          if (!state.seenIds.has(raw.id)) {
            state.seenIds.add(raw.id);
            const enriched = SDS.analyzer.enrichProduct(raw);
            state.items.unshift(enriched);
            newlyAdded.push(enriched);
            newCount++;
          }
        }
        if (newCount > 0) {
          SDS.analyzer.computeDealScores(state.items);
          $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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

  SDS.ui.updateDynamicFacets(state);
          SDS.ui.render(state);
          $('dp-progress').textContent = `🔔 ${newCount} yeni ilan bulundu!`;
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

  $('dp-q').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { syncApiInputs(); loadPages(2, true); }
  });

  [
    'dp-mindisc', 'dp-f-realdisc', 'dp-f-disc', 'dp-f-flash', 'dp-f-coupon',
    'dp-f-minprice', 'dp-f-freeship', 'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect',
    'dp-f-nosuspicious', 'dp-f-saved', 'dp-f-brand', 'dp-f-color', 'dp-f-size',
    'dp-kw', 'dp-ex', 'dp-local-sort'
  ].forEach(id => {
    $(id).addEventListener('input', syncLocalInputs);
    $(id).addEventListener('change', syncLocalInputs);
  });

  $('dp-reset-local').addEventListener('click', () => {
    $('dp-mindisc').value = 0;
    ['dp-f-realdisc', 'dp-f-disc', 'dp-f-flash', 'dp-f-coupon', 'dp-f-minprice', 'dp-f-freeship', 'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect', 'dp-f-nosuspicious', 'dp-f-saved']
      .forEach(id => { $(id).checked = false; });
    ['dp-f-brand', 'dp-f-color', 'dp-f-size'].forEach(id => { $(id).value = ''; });
    $('dp-kw').value = '';
    $('dp-ex').value = '';
    $('dp-local-sort').value = 'API';
    syncLocalInputs();
  });

  $('dp-clear-blocked').addEventListener('click', () => {
    state.blockedSellers.clear();
    SDS.storage.saveBlockedSellers(state.blockedSellers);
    $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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
    $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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

  SDS.ui.updateDynamicFacets(state);
  });

  $('dp-saved-searches').addEventListener('change', (e) => {
    const idx = e.target.value;
    if (idx === '') return;
    const preset = state.savedSearches[Number(idx)];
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
    $('dp-f-saved').checked = Boolean(state.local.onlySaved);
    $('dp-kw').value = state.local.keyword || '';
    $('dp-ex').value = state.local.exclude || '';
    $('dp-local-sort').value = state.local.sort || 'API';
    loadPages(2, true);
  });

  $('dp-del-search-btn').addEventListener('click', () => {
    const sel = $('dp-saved-searches');
    if (sel.value === '') return;
    state.savedSearches.splice(Number(sel.value), 1);
    SDS.storage.saveSavedSearches(state.savedSearches);
    sel.value = '';
    $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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

  SDS.ui.updateDynamicFacets(state);
  });

  $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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

  SDS.ui.updateDynamicFacets(state);

  $('dp-grid').addEventListener('click', (e) => {
    const blockBtn = e.target.closest('[data-block]');
    if (blockBtn) {
      e.stopPropagation();
      const nick = blockBtn.dataset.block.toLowerCase();
      state.blockedSellers.add(nick);
      SDS.storage.saveBlockedSellers(state.blockedSellers);
      $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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

  SDS.ui.updateDynamicFacets(state);
      SDS.ui.render(state);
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
      SDS.ui.openModal(state, Number(openEl.dataset.open));
    }
  });

  $('dp-modal-bg').addEventListener('click', (e) => {
    if (e.target.id === 'dp-modal-bg' || e.target.id === 'dp-m-close') {
      SDS.ui.closeModal(state);
      return;
    }
    if (e.target.id === 'dp-m-save' && state.modalItem) {
      toggleSave(state.modalItem.id);
      return;
    }
    const thumb = e.target.closest('[data-mimg]');
    if (thumb) {
      state.modalImgIdx = Number(thumb.dataset.mimg);
      SDS.ui.renderModal(state);
    }
  });

  async function loadSlicedScan() {
    if (state.scanning) return;
    syncApiInputs();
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
    try {
      for (const [minP, maxP] of slices) {
        if (state.stopRequested) break;
        const sliceApi = { ...state.api, minPrice: minP, maxPrice: maxP };
        for (let page = 0; page < 3; page++) {
          if (state.stopRequested) break;
          $('dp-progress').textContent = `Dilim ${minP}-${maxP || '∞'} TL (Sayfa ${page + 1}/3)... (${state.items.length} ürün)`;
          const data = await SDS.api.fetchPage(sliceApi, page, (attempt, maxRetries, waitMs) => {
            $('dp-progress').textContent = `Hız limiti (429): ${Math.round(waitMs / 1000)}sn bekleniyor... (${attempt}/${maxRetries})`;
          });
          const products = Array.isArray(data?.products) ? data.products : [];
          for (const raw of products) {
            if (!state.seenIds.has(raw.id)) {
              state.seenIds.add(raw.id);
              const enriched = SDS.analyzer.enrichProduct(raw);
              const saved = state.savedMap.get(raw.id);
              if (saved && saved._finalPrice && enriched._finalPrice < saved._finalPrice) {
                enriched._priceDroppedFrom = saved._finalPrice;
              }
              state.items.push(enriched);
            }
          }
          SDS.analyzer.computeDealScores(state.items);
          $('dp-export-json').addEventListener('click', () => {
    const blob = new Blob([SDS.storage.exportBackup()], { type: 'application/json;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deal-scanner-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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

  SDS.ui.updateDynamicFacets(state);
          SDS.ui.render(state);
          if (data?.pageInfo?.hasNext === false || !products.length) break;
          await SDS.api.sleep(320);
        }
      }
      $('dp-progress').textContent = `Dilimli tarama tamamlandı. Toplam ${state.items.length} benzersiz ürün.`;
    } catch (err) {
      $('dp-progress').textContent = `Hata: ${err.message}`;
    } finally {
      setScanningUI(false, $('dp-progress').textContent);
    }
  }

  $('dp-slice-btn').addEventListener('click', loadSlicedScan);

  document.addEventListener('keydown', (e) => {
    if ($('dp-modal-bg').classList.contains('open') && state.modalItem) {
      const imgs = (state.modalItem.images?.length ? state.modalItem.images : [state.modalItem._thumb]).filter(Boolean);
      if (e.key === 'ArrowRight' && imgs.length > 1) {
        state.modalImgIdx = (state.modalImgIdx + 1) % imgs.length;
        SDS.ui.renderModal(state);
        return;
      }
      if (e.key === 'ArrowLeft' && imgs.length > 1) {
        state.modalImgIdx = (state.modalImgIdx - 1 + imgs.length) % imgs.length;
        SDS.ui.renderModal(state);
        return;
      }
    }
    if (e.key === 'Escape') {
      if ($('dp-modal-bg').classList.contains('open')) SDS.ui.closeModal(state);
      else if (state.open) { state.open = false; root.classList.remove('open'); }
    }
  });
})();
