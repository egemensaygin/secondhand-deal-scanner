(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const CATEGORIES = [
    { id: '', label: 'Tüm Kategoriler' },
    { id: '60005', label: 'Giyim' },
    { id: '60000', label: 'Aksesuar' },
    { id: '60002', label: 'Ayakkabı' },
    { id: '60003', label: 'Elektronik' },
    { id: '60004', label: 'Ev ve Yaşam' },
    { id: '60001', label: 'Anne & Bebek & Çocuk' },
    { id: '60006', label: 'Kitap & Kırtasiye & Hobi' },
    { id: '60007', label: 'Kozmetik' },
    { id: '60010', label: 'Spor Aletleri' },
    { id: '60008', label: 'Otomobil & Motosiklet' },
    { id: '60009', label: 'Pet Shop' }
  ];

  const CONDITIONS = {
    NEW_WITH_TAGS: 'Yeni & Etiketli',
    LIKE_NEW: 'Yeni',
    GENTLY_WORN: 'Az Kullanılmış'
  };

  const CHUNK_SIZE = 60;
  let currentFiltered = [];
  let renderedCount = 0;
  let observer = null;

  const $ = (id) => document.getElementById(id);
  const parser = new DOMParser();

  function toFragment(html, isTableRow = false) {
    const wrapped = isTableRow ? `<table><tbody>${html}</tbody></table>` : html;
    const doc = parser.parseFromString(wrapped, 'text/html');
    const source = isTableRow ? doc.querySelector('tbody') : doc.body;
    const frag = document.createDocumentFragment();
    while (source && source.firstChild) {
      frag.appendChild(source.firstChild);
    }
    return frag;
  }

  function setHTML(el, html) {
    if (!el) return;
    el.replaceChildren(toFragment(html, el.tagName === 'TBODY'));
  }

  function appendHTML(el, html) {
    if (!el) return;
    el.appendChild(toFragment(html, el.tagName === 'TBODY'));
  }

  function buildShell(state) {
    ['dp-fab', 'dp-root'].forEach(id => document.getElementById(id)?.remove());

    const fab = document.createElement('button');
    fab.id = 'dp-fab';
    fab.textContent = '🛍️ Fırsat Tarayıcı';
    document.documentElement.appendChild(fab);

    const root = document.createElement('div');
    root.id = 'dp-root';
    setHTML(root, `
      <div class="dp-topbar" id="dp-topbar">
        <div class="dp-topbar-head">
          <div class="dp-brand">Deal Scanner <span id="dp-ver-badge">PRO</span></div>
          <button id="dp-update-btn" class="dp-btn dp-update-btn" style="display:none;" title="Yeni sürüm mevcut! Güncellemek için tıklayın."></button>
          <button id="dp-expand-top" class="dp-btn dp-expand-btn" title="Arama çubuğunu göster">🔍</button>
          <button id="dp-favs-btn" class="dp-btn dp-favs-btn" title="Kaydettiğin Favori İlanlar">⭐ <span class="dp-hide-xs">Favoriler </span>(<b id="dp-favs-count">0</b>)</button>
          <button id="dp-filter-toggle" class="dp-btn dp-mobile-only">⚙️ <span class="dp-hide-xxs">Filtre</span></button>
          <button id="dp-close-btn" class="dp-btn">✕<span class="dp-hide-xs"> Kapat</span></button>
        </div>
        <div class="dp-topbar-collapsible">
          <div class="dp-search-row">
            <div class="dp-search-wrap">
              <input id="dp-q" class="dp-input dp-search" type="search" autocomplete="off" placeholder="Marka, ürün, model ara (ör: zara keten, nike, dyson)..." />
              <div id="dp-ac-list" class="dp-ac-list"></div>
            </div>
            <button id="dp-search-btn" class="dp-btn dp-btn-primary">Ara (60)</button>
          </div>
          <div class="dp-topbar-actions">
            <select id="dp-order" class="dp-select">
              <option value="SUITABLE">Önerilen</option>
              <option value="PRICE_ASC">Fiyat: Artan</option>
              <option value="PRICE_DESC">Fiyat: Azalan</option>
              <option value="NEWEST">En Yeniler</option>
              <option value="MOST_LIKED">En Çok Beğenilen</option>
            </select>
            <button id="dp-scan5-btn" class="dp-btn dp-btn-warn">⚡ Fırsat (300)</button>
            <button id="dp-scan25-btn" class="dp-btn dp-btn-warn">🔥 Derin (1000)</button>
            <button id="dp-slice-btn" class="dp-btn dp-btn-warn" title="Fiyat dilimlerine bölerek daha fazla ürün tara">🔪 Dilimli</button>
            <button id="dp-stop-btn" class="dp-btn dp-btn-danger" style="display:none;">Durdur</button>
            <button id="dp-view-btn" class="dp-btn" title="Kart / Tablo Görünümü">📋 Tablo</button>
            <button id="dp-watch-btn" class="dp-btn" title="60sn'de bir yeni ilan kontrolü">🔔 Alarm</button>
            <button id="dp-csv-btn" class="dp-btn" title="Görünenleri CSV indir">CSV</button>
          </div>
        </div>
      </div>

      <div class="dp-body">
        <div class="dp-sidebar-backdrop" id="dp-sidebar-backdrop"></div>
        <aside class="dp-sidebar" id="dp-sidebar">
          <div class="dp-mobile-only" style="justify-content:space-between;width:100%;padding-bottom:8px;border-bottom:1px solid #e2e8f0;">
            <b style="font-size:14px;">Filtreler & Sıralama</b>
            <button id="dp-sidebar-close" class="dp-btn dp-btn-primary" style="padding:5px 12px;font-size:12px;">✓ Uygula</button>
          </div>
          <div>
            <div class="dp-sec-title">Sunucu Filtreleri (API)</div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <select id="dp-cat" class="dp-select">
                ${CATEGORIES.map(c => `<option value="${c.id}">${c.label}</option>`).join('')}
              </select>
              <select id="dp-cond" class="dp-select">
                <option value="">Tüm Durumlar</option>
                <option value="NEW_WITH_TAGS">Yeni & Etiketli</option>
                <option value="LIKE_NEW">Yeni</option>
                <option value="GENTLY_WORN">Az Kullanılmış</option>
              </select>
              <div class="dp-row">
                <input id="dp-minp" class="dp-input" type="number" min="0" placeholder="Min TL" />
                <input id="dp-maxp" class="dp-input" type="number" min="0" placeholder="Max TL" />
              </div>
              <button id="dp-apply-api" class="dp-btn dp-btn-primary">Filtrelerle Ara</button>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Anlık Sıralama (Çekilenler)</div>
            <select id="dp-local-sort" class="dp-select" style="width:100%;">
              <option value="API">API Sırası</option>
              <option value="DEAL_DESC">🔥 Piyasa Altı Fırsat</option>
              <option value="DISC_DESC">En Yüksek İndirim %</option>
              <option value="PRICE_ASC">En Düşük Fiyat</option>
              <option value="PRICE_DESC">En Yüksek Fiyat</option>
              <option value="LIKES_DESC">En Çok Beğeni</option>
              <option value="BASKET_DESC">En Çok Sepette</option>
              <option value="VIEWS_DESC">En Çok Görüntülenen</option>
              <option value="SCORE_DESC">Satıcı Puanı</option>
            </select>
          </div>

          <div>
            <div class="dp-sec-title">Fırsat & İndirim Filtreleri</div>
            <div style="margin-bottom:8px;">
              <label style="font-size:12px;color:#475569;display:flex;justify-content:space-between;">
                <span>Min İndirim Oranı</span><b id="dp-mindisc-val">%0</b>
              </label>
              <input id="dp-mindisc" type="range" min="0" max="80" step="5" value="0" style="width:100%;accent-color:#0ea578;" />
            </div>
            <label class="dp-check"><input type="checkbox" id="dp-f-realdisc" /> <span>Gerçek İndirim (Çok Al Hariç)</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-disc" /> <span>Tüm İndirim / Kampanyalar</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-flash" /> <span>⚡ Flash İndirim</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-coupon" /> <span>🎟️ Kuponlu Ürünler</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-minprice" /> <span>📉 En Düşük Fiyat Rozetli</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-freeship" /> <span>📦 Ücretsiz Kargo</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-bid" /> <span>🤝 Teklife Açık</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-noboost" /> <span>🚫 Öne Çıkanları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-nodefect" /> <span>✨ Kusurluları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-nosuspicious" /> <span>⚠️ Şüpheli/WP İlanları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-noinactive" /> <span>💤 Pasif / Tatildeki Satıcıları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-trusted" /> <span>🏅 Hızlı Kargo / Süper Satıcı</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-verified" /> <span>🎥 Videolu veya Orijinal</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-saved" /> <span>⭐ Sadece Kaydedilenler</span></label>
          </div>

          <div>
            <div class="dp-sec-title">Dinamik Filtreler (Çekilenler)</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <select id="dp-f-brand" class="dp-select"><option value="">Tüm Markalar</option></select>
              <select id="dp-f-color" class="dp-select"><option value="">Tüm Renkler</option></select>
              <select id="dp-f-size" class="dp-select"><option value="">Tüm Bedenler</option></select>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Kayıtlı Aramalar</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <select id="dp-saved-searches" class="dp-select"><option value="">Kayıtlı arama seç...</option></select>
              <div class="dp-row">
                <button id="dp-save-search-btn" class="dp-btn" style="padding:5px 8px;font-size:11.5px;">💾 Kaydet</button>
                <button id="dp-del-search-btn" class="dp-btn" style="padding:5px 8px;font-size:11.5px;">🗑️ Sil</button>
              </div>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Satıcı Kara Listesi</div>
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#64748b;">
              <span id="dp-blocked-count">Engelli: 0 satıcı</span>
              <button id="dp-clear-blocked" class="dp-btn" style="padding:4px 8px;font-size:11px;">Temizle</button>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Kelime Filtresi (Başlık/Açıklama)</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <input id="dp-kw" class="dp-input" type="text" placeholder="İçersin: ör. keten, deri, sıfır" />
              <input id="dp-ex" class="dp-input" type="text" placeholder="Hariç tut: ör. defolu, replika" />
            </div>
          </div>

          <button id="dp-reset-local" class="dp-btn">Yerel Filtreleri Sıfırla</button>
          <div class="dp-row">
            <button id="dp-export-json" class="dp-btn" style="font-size:11.5px;">💾 Yedekle (JSON)</button>
            <button id="dp-import-json" class="dp-btn" style="font-size:11.5px;">📂 Yükle</button>
            <input id="dp-import-file" type="file" accept="application/json" style="display:none;" />
          </div>
        </aside>

        <main class="dp-main">
          <div class="dp-statusbar">
            <div class="dp-stats" id="dp-stats">Hazır.</div>
            <div id="dp-progress" style="font-weight:600;color:#0a8560;"></div>
          </div>

          <div class="dp-grid-wrap" id="dp-grid-wrap">
            <div class="dp-grid" id="dp-grid"></div>
            <div id="dp-sentinel" class="dp-sentinel"></div>
            <div class="dp-footer-bar">
              <button id="dp-more1" class="dp-btn">+60 Ürün</button>
              <button id="dp-more5" class="dp-btn">+200 Ürün</button>
              <button id="dp-more15" class="dp-btn">+500 Ürün</button>
            </div>
          </div>
          <button id="dp-scroll-top" class="dp-scroll-top" title="En Üste Dön">↑</button>
        </main>
      </div>

      <div class="dp-modal-bg" id="dp-modal-bg">
        <div class="dp-modal" id="dp-modal"></div>
      </div>

      <div class="dp-lightbox" id="dp-lightbox">
        <button class="dp-lb-close" id="dp-lb-close" title="Kapat">✕</button>
        <button class="dp-img-nav dp-nav-prev" data-lbnav="-1" title="Önceki">‹</button>
        <div class="dp-lb-stage" id="dp-lb-stage">
          <img id="dp-lb-img" src="" alt="" />
        </div>
        <button class="dp-img-nav dp-nav-next" data-lbnav="1" title="Sonraki">›</button>
        <div class="dp-lb-caption" id="dp-lb-caption"></div>
      </div>
    `);
    document.documentElement.appendChild(root);

    $('dp-q').value = state.api.text;
    return { fab, root };
  }

  function renderCardHTML(p, savedMap) {
    const { esc, formatTL } = SDS.analyzer;
    const isSaved = savedMap.has(p.id);
    const badges = [];
    if (p._discountPct > 0) {
      badges.push(`<span class="dp-badge dp-b-disc">-${p._discountPct}%${p._isMultiBuy ? ' (Çok Al)' : ''}</span>`);
    }
    if (p._belowMedianPct >= 25) badges.push(`<span class="dp-badge dp-b-deal">🔥 %${p._belowMedianPct} Piyasa Altı</span>`);
    if (p._priceDroppedFrom && p._priceDroppedFrom > p._finalPrice) {
      badges.push(`<span class="dp-badge dp-b-pricedrop">📉 Düştü (${formatTL(p._priceDroppedFrom)})</span>`);
    }
    if (p._isOriginal) badges.push(`<span class="dp-badge dp-b-orig">✓ Orijinal</span>`);
    if (p._hasVideo) badges.push(`<span class="dp-badge dp-b-video">🎥 Video</span>`);
    if (p._isVacation) badges.push(`<span class="dp-badge dp-b-vac">🏖️ Tatilde</span>`);
    if (p._isSuspicious) badges.push(`<span class="dp-badge dp-b-suspicious">⚠️ Şüpheli/İletişim</span>`);
    if (p.isFlashSale) badges.push(`<span class="dp-badge dp-b-flash">⚡ Flash</span>`);
    if (p.hasCoupon) badges.push(`<span class="dp-badge dp-b-coupon">Kupon</span>`);
    if (p.hasMinPriceBadge) badges.push(`<span class="dp-badge dp-b-min">En Düşük</span>`);
    if (p.isBoosted) badges.push(`<span class="dp-badge dp-b-boost">Öne Çıkan</span>`);
    if (p.defected) badges.push(`<span class="dp-badge dp-b-defect">Kusurlu</span>`);

    return `
      <article class="dp-card" data-id="${p.id}">
        <div class="dp-thumb" data-open="${p.id}">
          <img loading="lazy" src="${esc(p._thumb)}" alt="${esc(p.title)}" />
          <div class="dp-badges-tl">${badges.join('')}</div>
          <button class="dp-save-btn ${isSaved ? 'saved' : ''}" data-save="${p.id}" title="Kaydet">${isSaved ? '★' : '☆'}</button>
        </div>
        <div class="dp-card-body">
          <div class="dp-card-brand">${esc(p.brand?.title || 'Marka Yok')} ${p.size?.title ? '• ' + esc(p.size.title) : ''}</div>
          <div class="dp-card-title" data-open="${p.id}" title="${esc(p.title)}">${esc(p.title)}</div>
          <div class="dp-card-price">
            <span class="dp-price-now">${formatTL(p._finalPrice)}</span>
            ${p._discountPct > 0 ? `<span class="dp-price-old">${formatTL(p._basePrice)}</span>` : ''}
            ${p._promoLabel ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
          </div>
          <div class="dp-meta-row">
            <span>${esc(CONDITIONS[p.condition] || p.condition || '')}</span>
            <span>${p._freeShip ? '📦 Ücretsiz Kargo' : (p.allowBidding ? '🤝 Teklife Açık' : '')}</span>
          </div>
          <div class="dp-metrics">
            <span title="Beğeni">❤️ ${p._likes}</span>
            <span title="Sepette">🛒 ${p._baskets}</span>
            <span title="Görüntülenme">👁️ ${p._views}</span>
            ${p._bids ? `<span title="Teklif">💬 ${p._bids}</span>` : ''}
          </div>
          <div class="dp-seller-row">
            <span>
              ${p._isSuperSeller ? '<span title="Süper Satıcı">🏅</span> ' : ''}${p._hasFastShip ? '<span title="Ort. 24 Saatte Kargolar">⚡</span> ' : ''}@${esc(p.owner?.nickname || '-')} ${p._score ? `(${p._score})` : ''}
              ${p._lastActive ? `<span class="dp-active-lbl ${p._isInactiveSeller ? 'inactive' : ''}" title="Satıcı son aktiflik">• ${esc(p._lastActive)}</span>` : ''}
              ${p.owner?.nickname ? `<button class="dp-block-btn" data-block="${esc(p.owner.nickname)}" title="Satıcıyı Kara Listeye Al">🚫</button>` : ''}
            </span>
            <a class="dp-card-link" href="${esc(p._url)}" target="_blank" rel="noopener">İlana Git ↗</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderTableRowHTML(p, savedMap) {
    const { esc, formatTL } = SDS.analyzer;
    const isSaved = savedMap.has(p.id);
    return `
      <tr data-id="${p.id}">
        <td><img class="dp-table-thumb" data-open="${p.id}" src="${esc(p._thumb)}" loading="lazy" alt="" /></td>
        <td>
          <div style="font-size:11px;font-weight:700;color:#64748b;">${esc(p.brand?.title || '-')} ${p.size?.title ? '• ' + esc(p.size.title) : ''}</div>
          <div style="font-weight:600;color:#0f172a;cursor:pointer;max-width:280px;" data-open="${p.id}">${esc(p.title)}</div>
        </td>
        <td>
          <b style="color:#dc2626;">${formatTL(p._finalPrice)}</b>
          ${p._discountPct > 0 ? `<div style="font-size:11px;color:#94a3b8;text-decoration:line-through;">${formatTL(p._basePrice)}</div>` : ''}
        </td>
        <td>${p._discountPct > 0 ? `<span class="dp-badge dp-b-disc">-${p._discountPct}%</span>` : '-'}</td>
        <td>${p._belowMedianPct >= 25 ? `<span class="dp-badge dp-b-deal">-%${p._belowMedianPct}</span>` : '-'}</td>
        <td style="white-space:nowrap;">❤️ ${p._likes} &nbsp; 🛒 ${p._baskets} &nbsp; 👁️ ${p._views}</td>
        <td>@${esc(p.owner?.nickname || '-')}</td>
        <td style="white-space:nowrap;">
          <button class="dp-btn" style="padding:4px 8px;font-size:12px;" data-save="${p.id}">${isSaved ? '★' : '☆'}</button>
          <a class="dp-btn dp-btn-primary" style="padding:4px 8px;font-size:12px;text-decoration:none;" href="${esc(p._url)}" target="_blank" rel="noopener">Git ↗</a>
        </td>
      </tr>
    `;
  }

  function appendNextChunk(state, customSize = CHUNK_SIZE) {
    if (renderedCount >= currentFiltered.length) return;
    const limit = Math.max(1, customSize);
    const slice = currentFiltered.slice(renderedCount, renderedCount + limit);
    if (state.viewMode === 'table') {
      const tbody = $('dp-tbody');
      if (tbody) appendHTML(tbody, slice.map(p => renderTableRowHTML(p, state.savedMap)).join(''));
    } else {
      const grid = $('dp-grid');
      appendHTML(grid, slice.map(p => renderCardHTML(p, state.savedMap)).join(''));
    }
    renderedCount += slice.length;
  }

  function isSamePrefix(oldList, newList, count) {
    if (count <= 0 || newList.length < count || oldList.length < count) return false;
    for (let i = 0; i < count; i++) {
      if (oldList[i]?.id !== newList[i]?.id) return false;
    }
    return true;
  }

  function ensureObserver(state) {
    if (observer) observer.disconnect();
    const sentinel = $('dp-sentinel');
    const wrap = $('dp-grid-wrap');
    if (!sentinel || !wrap) return;

    observer = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        appendNextChunk(state);
      }
    }, { root: wrap, rootMargin: '400px' });

    observer.observe(sentinel);
  }

  function updateDynamicFacets(state) {
    const { esc } = SDS.analyzer;
    const facets = SDS.analyzer.extractFacets(state.items);
    const fill = (id, list, current, defaultLabel) => {
      const el = $(id);
      if (!el) return;
      const top = list.slice(0, 60);
      if (current && !top.some(x => x.name === current)) {
        top.push({ name: current, count: 0 });
      }
      setHTML(el, `<option value="">${defaultLabel}</option>` +
        top.map(x => `<option value="${esc(x.name)}">${esc(x.name)}${x.count ? ` (${x.count})` : ''}</option>`).join(''));
      el.value = current || '';
    };
    fill('dp-f-brand', facets.brands, state.local.brand, 'Tüm Markalar');
    fill('dp-f-color', facets.colors, state.local.color, 'Tüm Renkler');
    fill('dp-f-size', facets.sizes, state.local.size, 'Tüm Bedenler');
    const blkEl = $('dp-blocked-count');
    if (blkEl) blkEl.textContent = `Engelli: ${state.blockedSellers.size} satıcı`;
    const ssEl = $('dp-saved-searches');
    if (ssEl && Array.isArray(state.savedSearches)) {
      const cur = ssEl.value;
      setHTML(ssEl, `<option value="">Kayıtlı arama seç (${state.savedSearches.length})</option>` +
        state.savedSearches.map((s, idx) => `<option value="${idx}">${esc(s.name)}</option>`).join(''));
      ssEl.value = cur;
    }
  }

  function updateFavsButton(state) {
    const countEl = $('dp-favs-count');
    if (countEl) countEl.textContent = String(state.savedMap.size);
    const btn = $('dp-favs-btn');
    if (btn) btn.classList.toggle('dp-favs-active', Boolean(state.local.onlySaved));
  }

  function updateFilterBadge(state) {
    const f = state.local;
    const count =
      (f.minDiscount > 0 ? 1 : 0) +
      (f.onlyRealDiscount ? 1 : 0) +
      (f.onlyDiscounted ? 1 : 0) +
      (f.onlyFlash ? 1 : 0) +
      (f.onlyCoupon ? 1 : 0) +
      (f.onlyMinPriceBadge ? 1 : 0) +
      (f.onlyFreeShip ? 1 : 0) +
      (f.onlyBiddable ? 1 : 0) +
      (f.hideBoosted ? 1 : 0) +
      (f.hideDefected ? 1 : 0) +
      (f.hideSuspicious ? 1 : 0) +
      (f.hideInactive ? 1 : 0) +
      (f.onlyTrustedSeller ? 1 : 0) +
      (f.onlyVerifiedOrVideo ? 1 : 0) +
      (f.brand ? 1 : 0) +
      (f.color ? 1 : 0) +
      (f.size ? 1 : 0) +
      (f.keyword?.trim() ? 1 : 0) +
      (f.exclude?.trim() ? 1 : 0) +
      (f.sort && f.sort !== 'API' ? 1 : 0) +
      (state.api.categoryId ? 1 : 0) +
      (state.api.condition ? 1 : 0) +
      (state.api.minPrice ? 1 : 0) +
      (state.api.maxPrice ? 1 : 0);

    const btn = $('dp-filter-toggle');
    if (btn) {
      setHTML(btn, count > 0
        ? `⚙️ <span class="dp-hide-xxs">Filtre</span> <span class="dp-filter-badge">${count}</span>`
        : `⚙️ <span class="dp-hide-xxs">Filtre</span>`);
    }
  }

  function render(state, opts = {}) {
    const { preserveScroll = false, appendOnly = false } = opts;
    updateFavsButton(state);
    updateFilterBadge(state);
    const filtered = SDS.analyzer.filterAndSortItems(state.items, state.local, state.savedMap, state.blockedSellers);
    const promoCount = state.items.filter(p => p._hasPromo).length;
    const realDiscCount = state.items.filter(p => p._isRealDiscount).length;
    const flashCount = state.items.filter(p => p.isFlashSale).length;

    setHTML($('dp-stats'), `
      <span class="dp-pill">Çekilen: <b>${state.items.length}</b> / ${state.totalCount ? state.totalCount.toLocaleString('tr-TR') + '+' : '?'}</span>
      <span class="dp-pill dp-pill-green">Gösterilen: <b>${filtered.length}</b></span>
      <span class="dp-pill dp-pill-red">Gerçek İndirim: <b>${realDiscCount}</b> (Toplam Kampanya: ${promoCount})</span>
      ${flashCount ? `<span class="dp-pill">⚡ Flash: <b>${flashCount}</b></span>` : ''}
      <span>Sayfa: ${state.nextPage}${state.totalPages ? '/' + state.totalPages : ''}</span>
    `);

    const grid = $('dp-grid');
    const wrap = $('dp-grid-wrap');
    const prevScrollTop = wrap ? wrap.scrollTop : 0;
    const prevRendered = renderedCount;
    const prevFiltered = currentFiltered;
    const expectedClass = state.viewMode === 'table' ? 'dp-table-wrap' : 'dp-grid';

    // Seamless in-place append when existing rendered items remain in exact order
    if (
      appendOnly &&
      prevRendered > 0 &&
      grid.className === expectedClass &&
      isSamePrefix(prevFiltered, filtered, prevRendered)
    ) {
      const wasAllRendered = prevRendered >= prevFiltered.length;
      currentFiltered = filtered;
      if (wasAllRendered && renderedCount < currentFiltered.length) {
        appendNextChunk(state, CHUNK_SIZE);
      }
      ensureObserver(state);
      return;
    }

    currentFiltered = filtered;
    renderedCount = 0;
    grid.replaceChildren();

    if (!filtered.length) {
      grid.className = 'dp-grid';
      let emptyMsg = 'Başlamak için yukarıdan "Ara" veya "Fırsat" butonuna tıkla.';
      if (state.local.onlySaved) {
        emptyMsg = state.savedMap.size === 0
          ? '⭐ Henüz favori ilan kaydetmedin.<br/><span style="font-size:12.5px;display:inline-block;margin-top:6px;">Beğendiğin ilanların sağ üstündeki <b>☆</b> yıldızına dokunarak buraya ekleyebilirsin. Kaydettiğin ilanlar tarayıcı hafızasında kalıcı tutulur ve fiyatı düştüğünde <b>📉 Düştü</b> rozetiyle işaretlenir.</span>'
          : `⭐ Kayıtlı <b>${state.savedMap.size}</b> favori ilanın var ancak seçili diğer yerel filtrelere uymuyor. Sol menüden "Yerel Filtreleri Sıfırla" ile tümünü görebilirsin.`;
      } else if (state.items.length) {
        emptyMsg = 'Seçtiğin yerel filtrelere uyan ürün bulunamadı. Daha fazla sayfa tarayabilir veya filtreleri gevşetebilirsin.';
      }
      setHTML(grid, `<div style="grid-column:1/-1;text-align:center;padding:48px 16px;color:#64748b;line-height:1.5;">${emptyMsg}</div>`);
      return;
    }

    if (state.viewMode === 'table') {
      grid.className = 'dp-table-wrap';
      setHTML(grid, `
        <table class="dp-table">
          <thead>
            <tr>
              <th>Görsel</th><th>Ürün</th><th>Fiyat</th><th>İndirim</th><th>Piyasa Altı</th><th>Etkileşim</th><th>Satıcı</th><th>İşlem</th>
            </tr>
          </thead>
          <tbody id="dp-tbody"></tbody>
        </table>
      `);
    } else {
      grid.className = 'dp-grid';
    }

    if (preserveScroll || appendOnly) {
      const delta = Math.max(0, filtered.length - prevFiltered.length);
      const targetCount = Math.max(CHUNK_SIZE, prevRendered + (appendOnly ? Math.min(delta, CHUNK_SIZE) : 0));
      appendNextChunk(state, targetCount);
      if (wrap) wrap.scrollTop = prevScrollTop;
    } else {
      appendNextChunk(state, CHUNK_SIZE);
      if (wrap) wrap.scrollTop = 0;
    }
    ensureObserver(state);
  }

  function getModalImages(p) {
    if (!p) return [];
    return (p.images?.length ? p.images.map(i => i.path) : [p._thumb]).filter(Boolean);
  }

  function renderLightbox(state) {
    const p = state.modalItem;
    const lb = $('dp-lightbox');
    if (!p || !lb || !lb.classList.contains('open')) return;
    const imgs = getModalImages(p);
    const activeImg = imgs[state.modalImgIdx] || imgs[0] || '';
    const imgEl = $('dp-lb-img');
    if (imgEl) {
      imgEl.src = activeImg;
      imgEl.classList.toggle('zoomed', Boolean(state.lightboxZoomed));
    }
    const cap = $('dp-lb-caption');
    if (cap) {
      cap.textContent = `${state.modalImgIdx + 1} / ${imgs.length} • Yakınlaştırmak için fotoğrafa dokunun`;
    }
    lb.querySelectorAll('[data-lbnav]').forEach(btn => {
      btn.style.display = imgs.length > 1 ? 'flex' : 'none';
    });
  }

  function openLightbox(state) {
    if (!state.modalItem) return;
    state.lightboxZoomed = false;
    $('dp-lightbox')?.classList.add('open');
    renderModalExtra(p);
    renderLightbox(state);
  }

  function renderModalExtra(p) {
    const container = $('dp-modal-extra');
    if (!container || !p) return;
    const { esc } = SDS.analyzer;
    const d = p._detail;

    if (p._detailLoading && !d) {
      setHTML(container, `<div class="dp-detail-loading">Ürün özellikleri ve satıcı değerlendirmeleri yükleniyor...</div>`);
      return;
    }
    if (!d) {
      container.replaceChildren();
      return;
    }

    const attrs = Array.isArray(d.categoryAttributes) ? d.categoryAttributes.filter(a => a?.name && a?.value) : [];
    const badges = Array.isArray(d.sellerBadges) ? d.sellerBadges : (Array.isArray(p.sellerBadges) ? p.sellerBadges : []);
    const feedbacks = Array.isArray(d.owner?.feedback?.sellerFeedbacks) ? d.owner.feedback.sellerFeedbacks : [];
    const delivery = d.shipmentDeliveryDate || '';
    const ctaText = d.ctaSubInfo?.text || '';

    const parts = [];
    if (delivery || ctaText || p._hasApprovedBid) {
      parts.push(`<div class="dp-detail-pills">
        ${ctaText ? `<span class="dp-pill dp-pill-green">🔥 ${esc(ctaText)}</span>` : ''}
        ${delivery ? `<span class="dp-pill">🚚 ${esc(delivery)}</span>` : ''}
        ${p._hasApprovedBid ? `<span class="dp-pill">🤝 İndirimli Teklif Onaylamış</span>` : ''}
      </div>`);
    }

    if (attrs.length) {
      parts.push(`<div class="dp-attr-grid">
        ${attrs.map(a => `<div class="dp-attr-item"><span>${esc(a.name)}</span><b>${esc(a.value)}</b></div>`).join('')}
      </div>`);
    }

    if (badges.length) {
      parts.push(`<div class="dp-detail-pills">
        ${badges.map(b => `<span class="dp-pill">🏅 ${esc(b.name)}</span>`).join('')}
      </div>`);
    }

    if (feedbacks.length) {
      parts.push(`<details class="dp-feedback-box">
        <summary>💬 Satıcı Değerlendirmeleri (${feedbacks.length})</summary>
        <div class="dp-feedback-list">
          ${feedbacks.slice(0, 8).map(fb => {
            const text = typeof fb === 'string' ? fb : (fb.comment || fb.text || fb.feedbackText || '');
            const rating = fb.rate || fb.rating || '';
            const author = fb.memberName || fb.nickname || '';
            return `<div class="dp-feedback-row">${rating ? `<b>★ ${esc(rating)}</b> ` : ''}${author ? `<span style="color:#64748b;">@${esc(author)}:</span> ` : ''}${esc(text || JSON.stringify(fb))}</div>`;
          }).join('')}
        </div>
      </details>`);
    }

    setHTML(container, parts.join(''));
  }

  function renderAutocomplete(suggestions) {
    const list = $('dp-ac-list');
    if (!list) return;
    if (!Array.isArray(suggestions) || !suggestions.length) {
      list.classList.remove('open');
      list.replaceChildren();
      return;
    }
    const { esc } = SDS.analyzer;
    const typeLabels = { BRAND: 'Marka', BRAND_AND_CATEGORY: 'Kategori', MEMBER: 'Satıcı' };
    setHTML(list, suggestions.slice(0, 8).map(s => {
      const val = s.keyword || s.title || s.name || s.nickname || '';
      const label = s.title || s.keyword || s.name || s.nickname || '';
      const sub = s.subText || typeLabels[s.type] || '';
      return `<button type="button" class="dp-ac-item" data-ac="${esc(val)}">
        <span>${esc(label)}</span>
        ${sub ? `<small>${esc(sub)}</small>` : ''}
      </button>`;
    }).join(''));
    list.classList.add('open');
  }

  function closeLightbox(state) {
    state.lightboxZoomed = false;
    $('dp-lightbox')?.classList.remove('open');
  }

  function renderModal(state) {
    const p = state.modalItem;
    if (!p) return;
    const { esc, formatTL } = SDS.analyzer;
    const imgs = getModalImages(p);
    const activeImg = imgs[state.modalImgIdx] || imgs[0] || '';

    const modalIdx = currentFiltered.findIndex(x => x.id === p.id);
    const colorsText = (p._colors?.length ? p._colors : (p.color?.title ? [p.color.title] : [])).join(', ');
    const feedbackCount = p.owner?.feedback?.feedbackCount;

    setHTML($('dp-modal'), `
      <div class="dp-modal-left">
        <div class="dp-modal-main-img" id="dp-modal-img-wrap">
          <img src="${esc(activeImg)}" alt="" id="dp-modal-hero" title="Tam ekran büyütmek için tıklayın" />
          ${imgs.length > 1 ? `
            <button class="dp-img-nav dp-nav-prev" data-mnav="-1" title="Önceki Fotoğraf">‹</button>
            <button class="dp-img-nav dp-nav-next" data-mnav="1" title="Sonraki Fotoğraf">›</button>
            <span class="dp-img-counter">${state.modalImgIdx + 1} / ${imgs.length}</span>
          ` : ''}
          <button class="dp-img-zoom-pill" id="dp-m-zoom" title="Tam Ekran Büyüt">🔍 Büyüt</button>
          <button class="dp-img-floating-close dp-mobile-only" data-mclose="1" title="Kapat">✕</button>
        </div>
        ${imgs.length > 1 ? `
          <div class="dp-modal-thumbs">
            ${imgs.map((src, idx) => `<img src="${esc(src)}" class="${idx === state.modalImgIdx ? 'active' : ''}" data-mimg="${idx}" />`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="dp-modal-right">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;">${esc(p.brand?.title || 'Marka Yok')} ${colorsText ? '• ' + esc(colorsText) : ''} ${p.size?.title ? '• Beden: ' + esc(p.size.title) : ''}</div>
            <h2 style="margin:4px 0 0;font-size:18px;line-height:1.3;">${esc(p.title)}</h2>
          </div>
          <button id="dp-m-close" class="dp-btn dp-hide-xs">✕</button>
        </div>

        <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;">
          <span style="font-size:24px;font-weight:800;color:#dc2626;">${formatTL(p._finalPrice)}</span>
          ${p._discountPct > 0 ? `<span style="font-size:15px;color:#94a3b8;text-decoration:line-through;">${formatTL(p._basePrice)}</span>` : ''}
          ${p._discountPct > 0 ? `<span class="dp-badge dp-b-disc">-${p._discountPct}%</span>` : ''}
          ${p._promoLabel ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
        </div>

        <div class="dp-metrics">
          <span>❤️ ${p._likes} Beğeni</span>
          <span>🛒 ${p._baskets} Sepet</span>
          <span>👁️ ${p._views} Görüntüleme</span>
          <span>💬 ${p._bids} Teklif</span>
        </div>

        <div style="font-size:12.5px;color:#475569;line-height:1.5;">
          <b>Durum:</b> ${esc(CONDITIONS[p.condition] || p.condition || '-')} •
          <b>Kargo:</b> ${p._freeShip ? 'Satıcı Öder (Ücretsiz)' : 'Alıcı Öder'}<br/>
          <b>Satıcı:</b> @${esc(p.owner?.nickname || '-')} ${p._score ? `(⭐ ${p._score})` : ''} ${feedbackCount ? `(${feedbackCount} değerlendirme)` : ''}
          ${p._lastActive ? ` • <span class="dp-active-lbl ${p._isInactiveSeller ? 'inactive' : ''}">Son Aktif: ${esc(p._lastActive)}</span>` : ''}
          ${p.createdDate ? ` • <b>Eklenme:</b> ${esc(p.createdDate)}` : ''}
        </div>

        <div class="dp-modal-desc">${esc(p.description || 'Açıklama yok.')}</div>
        <div id="dp-modal-extra"></div>

        ${SDS.qrcode ? `<div class="dp-qr-box dp-hide-xs">
          <div>${SDS.qrcode.toSVG(p._url.length > 100 ? `https://dolap.com/urun/${p.id}` : p._url, 84)}</div>
          <div><b>Mobilde Aç (QR)</b><br/>Telefon kamerasıyla okutup ilanı doğrudan Dolap uygulamasında açabilirsin.</div>
        </div>` : ''}

        <div style="display:flex;gap:8px;margin-top:auto;padding-top:8px;">
          <a href="${esc(p._url)}" target="_blank" rel="noopener" class="dp-btn dp-btn-primary" style="flex:1;text-align:center;text-decoration:none;">Dolap'ta Aç ↗</a>
          <button id="dp-m-save" class="dp-btn ${state.savedMap.has(p.id) ? 'dp-favs-active' : ''}">${state.savedMap.has(p.id) ? '★' : '☆'}</button>
          <button id="dp-m-share" class="dp-btn" title="Paylaş / Link Kopyala">📤</button>
        </div>
        ${modalIdx >= 0 && currentFiltered.length > 1 ? `
          <div class="dp-modal-item-nav">
            <button class="dp-btn" data-mitem-nav="-1" ${modalIdx === 0 ? 'disabled' : ''}>← Önceki İlan</button>
            <span>${modalIdx + 1} / ${currentFiltered.length}</span>
            <button class="dp-btn" data-mitem-nav="1" ${modalIdx >= currentFiltered.length - 1 ? 'disabled' : ''}>Sonraki İlan →</button>
          </div>
        ` : ''}
      </div>
    `);
    renderModalExtra(p);
    renderLightbox(state);
  }

  function renderModalExtra(p) {
    const container = $('dp-modal-extra');
    if (!container || !p) return;
    const { esc } = SDS.analyzer;
    const d = p._detail;

    if (p._detailLoading && !d) {
      setHTML(container, `<div class="dp-detail-loading">Ürün özellikleri ve satıcı değerlendirmeleri yükleniyor...</div>`);
      return;
    }
    if (!d) {
      container.replaceChildren();
      return;
    }

    const attrs = Array.isArray(d.categoryAttributes) ? d.categoryAttributes.filter(a => a?.name && a?.value) : [];
    const badges = Array.isArray(d.sellerBadges) ? d.sellerBadges : (Array.isArray(p.sellerBadges) ? p.sellerBadges : []);
    const feedbacks = Array.isArray(d.owner?.feedback?.sellerFeedbacks) ? d.owner.feedback.sellerFeedbacks : [];
    const delivery = d.shipmentDeliveryDate || '';
    const ctaText = d.ctaSubInfo?.text || '';

    const parts = [];
    if (delivery || ctaText || p._hasApprovedBid) {
      parts.push(`<div class="dp-detail-pills">
        ${ctaText ? `<span class="dp-pill dp-pill-green">🔥 ${esc(ctaText)}</span>` : ''}
        ${delivery ? `<span class="dp-pill">🚚 ${esc(delivery)}</span>` : ''}
        ${p._hasApprovedBid ? `<span class="dp-pill">🤝 İndirimli Teklif Onaylamış</span>` : ''}
      </div>`);
    }

    if (attrs.length) {
      parts.push(`<div class="dp-attr-grid">
        ${attrs.map(a => `<div class="dp-attr-item"><span>${esc(a.name)}</span><b>${esc(a.value)}</b></div>`).join('')}
      </div>`);
    }

    if (badges.length) {
      parts.push(`<div class="dp-detail-pills">
        ${badges.map(b => `<span class="dp-pill">🏅 ${esc(b.name)}</span>`).join('')}
      </div>`);
    }

    if (feedbacks.length) {
      parts.push(`<details class="dp-feedback-box">
        <summary>💬 Satıcı Değerlendirmeleri (${feedbacks.length})</summary>
        <div class="dp-feedback-list">
          ${feedbacks.slice(0, 8).map(fb => {
            const text = typeof fb === 'string' ? fb : (fb.comment || fb.text || fb.feedbackText || '');
            const rating = fb.rate || fb.rating || '';
            const author = fb.memberName || fb.nickname || '';
            return `<div class="dp-feedback-row">${rating ? `<b>★ ${esc(rating)}</b> ` : ''}${author ? `<span style="color:#64748b;">@${esc(author)}:</span> ` : ''}${esc(text || JSON.stringify(fb))}</div>`;
          }).join('')}
        </div>
      </details>`);
    }

    setHTML(container, parts.join(''));
  }

  function renderAutocomplete(suggestions) {
    const list = $('dp-ac-list');
    if (!list) return;
    if (!Array.isArray(suggestions) || !suggestions.length) {
      list.classList.remove('open');
      list.replaceChildren();
      return;
    }
    const { esc } = SDS.analyzer;
    const typeLabels = { BRAND: 'Marka', BRAND_AND_CATEGORY: 'Kategori', MEMBER: 'Satıcı' };
    setHTML(list, suggestions.slice(0, 8).map(s => {
      const val = s.keyword || s.title || s.name || s.nickname || '';
      const label = s.title || s.keyword || s.name || s.nickname || '';
      const sub = s.subText || typeLabels[s.type] || '';
      return `<button type="button" class="dp-ac-item" data-ac="${esc(val)}">
        <span>${esc(label)}</span>
        ${sub ? `<small>${esc(sub)}</small>` : ''}
      </button>`;
    }).join(''));
    list.classList.add('open');
  }

  function openModal(state, id) {
    const item = state.items.find(x => x.id === id) || state.savedMap.get(id);
    if (!item) return;
    state.modalItem = item;
    state.modalImgIdx = 0;
    renderModal(state);
    $('dp-modal-bg').classList.add('open');
  }

  function closeModal(state) {
    closeLightbox(state);
    $('dp-modal-bg').classList.remove('open');
    state.modalItem = null;
  }

  function getFilteredList() {
    return currentFiltered;
  }

  SDS.ui = {
    buildShell,
    render,
    updateFavsButton,
    updateDynamicFacets,
    getFilteredList,
    getModalImages,
    openModal,
    renderModal,
    renderModalExtra,
    renderAutocomplete,
    closeModal,
    openLightbox,
    renderLightbox,
    closeLightbox
  };
})();
