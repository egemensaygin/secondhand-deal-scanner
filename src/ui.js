(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const ICONS = {
    radar: '<svg class="dp-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6M11 8v6"/></svg>',
    search: '<svg class="dp-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    sliders: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M4 6h3M11 6h9M4 12h9M17 12h3M4 18h4M12 18h8"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></svg>',
    bookmark: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/></svg>',
    bookmarkFill: '<svg class="dp-ico dp-ico-fill" viewBox="0 0 24 24"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/></svg>',
    table: '<svg class="dp-ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/></svg>',
    grid: '<svg class="dp-ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    bell: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg>',
    close: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    expand: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    share: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="m16 6-4-4-4 4M12 2v13"/></svg>',
    check: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
    up: '<svg class="dp-ico" viewBox="0 0 24 24"><path d="m18 15-6-6-6 6"/></svg>',
    ext: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    heart: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.7-7.5-10.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.8c0 5.6-7.5 10.3-7.5 10.3z"/></svg>',
    bag: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>',
    eye: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    msg: '<svg class="dp-ico dp-ico-sm" viewBox="0 0 24 24"><path d="M21 14a2 2 0 0 1-2 2H8l-5 4V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  };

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

  const LOCAL_SORT_LABELS = {
    DEAL_DESC: 'Sıra: Piyasa Altı',
    DISC_DESC: 'Sıra: İndirim %',
    PRICE_ASC: 'Sıra: Artan Fiyat',
    PRICE_DESC: 'Sıra: Azalan Fiyat',
    LIKES_DESC: 'Sıra: Beğeni',
    BASKET_DESC: 'Sıra: Sepet',
    VIEWS_DESC: 'Sıra: Görüntülenme',
    SCORE_DESC: 'Sıra: Satıcı Puanı'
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
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Fırsat Tarayıcı panelini aç');
    setHTML(fab, `${ICONS.radar}<span>Fırsat Tarayıcı</span>`);
    document.documentElement.appendChild(fab);

    const root = document.createElement('div');
    root.id = 'dp-root';
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Secondhand Deal Scanner');
    setHTML(root, `
      <div class="dp-topbar" id="dp-topbar">
        <div class="dp-topbar-head">
          <div class="dp-brand">Deal Scanner <span id="dp-ver-badge">v2.0.0</span></div>
          <button id="dp-update-btn" type="button" class="dp-btn dp-update-btn" style="display:none;" title="Yeni sürüm mevcut"></button>
          <button id="dp-expand-top" type="button" class="dp-btn dp-expand-btn" title="Arama çubuğunu göster" aria-label="Arama çubuğunu göster">${ICONS.search}</button>
          <button id="dp-favs-btn" type="button" class="dp-btn dp-favs-btn" title="Kaydedilen İlanlar">${ICONS.bookmark}<span class="dp-hide-xs">Favoriler</span><span class="dp-favs-pill" id="dp-favs-count">0</span></button>
          <button id="dp-filter-toggle" type="button" class="dp-btn dp-mobile-only" aria-label="Filtreler">${ICONS.sliders}<span class="dp-hide-xxs">Filtre</span></button>
          <button id="dp-close-btn" type="button" class="dp-btn" aria-label="Paneli kapat">${ICONS.close}<span class="dp-hide-xs">Kapat</span></button>
        </div>
        <div class="dp-topbar-collapsible">
          <div class="dp-search-row">
            <div class="dp-search-wrap">
              <input id="dp-q" class="dp-input dp-search" type="search" autocomplete="off" aria-label="Ürün veya marka ara" placeholder="Marka, model veya anahtar kelime ara..." />
              <div id="dp-ac-list" class="dp-ac-list" role="listbox"></div>
            </div>
            <button id="dp-search-btn" type="button" class="dp-btn dp-btn-primary">Ara (60)</button>
          </div>
          <div class="dp-topbar-actions">
            <select id="dp-order" class="dp-select" aria-label="Sunucu sıralaması">
              <option value="SUITABLE">Önerilen</option>
              <option value="PRICE_ASC">Fiyat: Artan</option>
              <option value="PRICE_DESC">Fiyat: Azalan</option>
              <option value="NEWEST">En Yeniler</option>
              <option value="MOST_LIKED">En Çok Beğenilen</option>
            </select>
            <button id="dp-scan5-btn" type="button" class="dp-btn dp-btn-warn">Tara (300)</button>
            <button id="dp-scan25-btn" type="button" class="dp-btn dp-btn-warn">Derin Tara (1000)</button>
            <button id="dp-slice-btn" type="button" class="dp-btn dp-btn-warn" title="Fiyat aralıklarına bölerek tara">Fiyat Dilimli</button>
            <button id="dp-stop-btn" type="button" class="dp-btn dp-btn-danger" style="display:none;">Durdur</button>
            <button id="dp-view-btn" type="button" class="dp-btn" title="Görünüm Değiştir">${ICONS.table}<span>Tablo</span></button>
            <button id="dp-watch-btn" type="button" class="dp-btn" title="60 saniyede bir yeni ilan kontrolü">${ICONS.bell}<span>Alarm</span></button>
            <button id="dp-csv-btn" type="button" class="dp-btn" title="Listeyi CSV olarak indir">CSV</button>
          </div>
        </div>
      </div>

      <div class="dp-body">
        <div class="dp-sidebar-backdrop" id="dp-sidebar-backdrop"></div>
        <aside class="dp-sidebar" id="dp-sidebar" aria-label="Filtreler ve Sıralama">
          <div class="dp-mobile-only" style="justify-content:space-between;width:100%;padding-bottom:10px;border-bottom:1px solid #e5e7eb;">
            <b style="font-size:13.5px;letter-spacing:-0.01em;">Filtreler ve Sıralama</b>
            <button id="dp-sidebar-close" type="button" class="dp-btn dp-btn-primary" style="padding:5px 12px;font-size:12px;">Uygula</button>
          </div>

          <div>
            <div class="dp-sec-title">Sunucu Filtreleri</div>
            <div style="display:flex;flex-direction:column;gap:7px;">
              <select id="dp-cat" class="dp-select" aria-label="Kategori">
                ${CATEGORIES.map(c => `<option value="${c.id}">${c.label}</option>`).join('')}
              </select>
              <select id="dp-cond" class="dp-select" aria-label="Ürün durumu">
                <option value="">Tüm Durumlar</option>
                <option value="NEW_WITH_TAGS">Yeni &amp; Etiketli</option>
                <option value="LIKE_NEW">Yeni</option>
                <option value="GENTLY_WORN">Az Kullanılmış</option>
              </select>
              <div class="dp-row">
                <input id="dp-minp" class="dp-input" type="number" min="0" aria-label="Minimum fiyat TL" placeholder="Min TL" />
                <input id="dp-maxp" class="dp-input" type="number" min="0" aria-label="Maksimum fiyat TL" placeholder="Max TL" />
              </div>
              <button id="dp-apply-api" type="button" class="dp-btn dp-btn-primary">Filtreleri Uygula</button>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Yerel Sıralama</div>
            <select id="dp-local-sort" class="dp-select" style="width:100%;" aria-label="Yerel sıralama">
              <option value="API">Varsayılan Sıra</option>
              <option value="DEAL_DESC">Piyasa Altı Fırsat</option>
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
            <div class="dp-sec-title">Fırsat ve Kalite</div>
            <div style="margin-bottom:8px;">
              <label for="dp-mindisc" style="font-size:12px;color:#4b5563;display:flex;justify-content:space-between;">
                <span>Min. İndirim Oranı</span><b id="dp-mindisc-val" style="color:#111827;">%0</b>
              </label>
              <input id="dp-mindisc" type="range" min="0" max="80" step="5" value="0" style="width:100%;accent-color:#111827;" />
            </div>
            <label class="dp-check"><input type="checkbox" id="dp-f-realdisc" /> <span>Gerçek İndirim (Çok Al Hariç)</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-disc" /> <span>Tüm İndirim ve Kampanyalar</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-flash" /> <span>Flash İndirim</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-coupon" /> <span>Kuponlu Ürünler</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-minprice" /> <span>En Düşük Fiyat Etiketli</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-freeship" /> <span>Ücretsiz Kargo</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-bid" /> <span>Teklife Açık</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-trusted" /> <span>Hızlı Kargo / Süper Satıcı</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-verified" /> <span>Videolu veya Orijinal</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-noboost" /> <span>Öne Çıkanları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-nodefect" /> <span>Kusurluları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-nosuspicious" /> <span>Şüpheli İlanları Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-noinactive" /> <span>Pasif / Tatildekileri Gizle</span></label>
            <label class="dp-check"><input type="checkbox" id="dp-f-saved" /> <span>Yalnızca Favoriler</span></label>
          </div>

          <div>
            <div class="dp-sec-title">Dinamik Özellikler</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <select id="dp-f-brand" class="dp-select" aria-label="Marka filtresi"><option value="">Tüm Markalar</option></select>
              <select id="dp-f-color" class="dp-select" aria-label="Renk filtresi"><option value="">Tüm Renkler</option></select>
              <select id="dp-f-size" class="dp-select" aria-label="Beden filtresi"><option value="">Tüm Bedenler</option></select>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Metin Filtresi</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <input id="dp-kw" class="dp-input" type="text" aria-label="İçersin kelimeler" placeholder="İçersin: ör. keten, etiketli (veya |)" />
              <input id="dp-ex" class="dp-input" type="text" aria-label="Hariç tut kelimeler" placeholder="Hariç tut: ör. defolu, replika" />
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Kayıtlı Aramalar</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <select id="dp-saved-searches" class="dp-select" aria-label="Kayıtlı aramalar"><option value="">Kayıtlı arama seç...</option></select>
              <div class="dp-row">
                <button id="dp-load-search-btn" type="button" class="dp-btn dp-btn-primary" style="padding:5px 8px;font-size:11.5px;">Yükle</button>
                <button id="dp-save-search-btn" type="button" class="dp-btn" style="padding:5px 8px;font-size:11.5px;">Kaydet</button>
                <button id="dp-del-search-btn" type="button" class="dp-btn" style="padding:5px 8px;font-size:11.5px;">Sil</button>
              </div>
            </div>
          </div>

          <div>
            <div class="dp-sec-title">Gizlenen Satıcılar</div>
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#6b7280;">
              <span id="dp-blocked-count">Gizli: 0 satıcı</span>
              <button id="dp-clear-blocked" type="button" class="dp-btn" style="padding:4px 8px;font-size:11px;">Temizle</button>
            </div>
          </div>

          <button id="dp-reset-local" type="button" class="dp-btn">Filtreleri Sıfırla</button>
          <div class="dp-row">
            <button id="dp-export-json" type="button" class="dp-btn" style="font-size:11.5px;">Yedek İndir</button>
            <button id="dp-import-json" type="button" class="dp-btn" style="font-size:11.5px;">Yedek Yükle</button>
            <input id="dp-import-file" type="file" accept="application/json" style="display:none;" />
          </div>
        </aside>

        <main class="dp-main">
          <div class="dp-statusbar">
            <div class="dp-stats" id="dp-stats">Hazır</div>
            <div id="dp-progress" aria-live="polite"></div>
          </div>
          <div class="dp-chips-bar" id="dp-chips-bar" aria-label="Aktif filtreler"></div>

          <div class="dp-grid-wrap" id="dp-grid-wrap">
            <div class="dp-grid" id="dp-grid"></div>
            <div id="dp-sentinel" class="dp-sentinel"></div>
            <div class="dp-footer-bar" id="dp-footer-bar">
              <button id="dp-more1" type="button" class="dp-btn">+60 Ürün</button>
              <button id="dp-more5" type="button" class="dp-btn">+200 Ürün</button>
              <button id="dp-more15" type="button" class="dp-btn">+500 Ürün</button>
            </div>
          </div>
          <button id="dp-scroll-top" type="button" class="dp-scroll-top" title="En Üste Dön" aria-label="En üste dön">${ICONS.up}</button>
        </main>
      </div>

      <div class="dp-modal-bg" id="dp-modal-bg" role="dialog" aria-modal="true" aria-label="İlan detayları">
        <div class="dp-modal" id="dp-modal"></div>
      </div>

      <div class="dp-lightbox" id="dp-lightbox" role="dialog" aria-modal="true" aria-label="Tam ekran fotoğraf">
        <button type="button" class="dp-lb-close" id="dp-lb-close" title="Kapat" aria-label="Tam ekranı kapat">${ICONS.close}</button>
        <button type="button" class="dp-img-nav dp-nav-prev" data-lbnav="-1" title="Önceki" aria-label="Önceki fotoğraf">‹</button>
        <div class="dp-lb-stage" id="dp-lb-stage">
          <img id="dp-lb-img" src="" alt="" />
        </div>
        <button type="button" class="dp-img-nav dp-nav-next" data-lbnav="1" title="Sonraki" aria-label="Sonraki fotoğraf">›</button>
        <div class="dp-lb-caption" id="dp-lb-caption"></div>
      </div>
    `);
    document.documentElement.appendChild(root);

    $('dp-q').value = state.api.text;
    return { fab, root };
  }

  function buildCardBadges(p, formatTL) {
    const out = [];
    // Slot 1: Single strongest price signal
    if (p._priceDroppedFrom && p._priceDroppedFrom > p._finalPrice) {
      out.push(`<span class="dp-badge dp-b-sale">Düştü (${formatTL(p._priceDroppedFrom)})</span>`);
    } else if (p._discountPct > 0 && p._isRealDiscount) {
      out.push(`<span class="dp-badge dp-b-sale">-%${p._discountPct}</span>`);
    } else if (p._belowMedianPct >= 25) {
      out.push(`<span class="dp-badge dp-b-dark">%${p._belowMedianPct} Piyasa Altı</span>`);
    } else if (p._discountPct > 0) {
      out.push(`<span class="dp-badge dp-b-subtle">-%${p._discountPct} Çoklu Alım</span>`);
    }

    // Slot 2: At most one secondary status/quality tag
    if (p._isSuspicious) {
      out.push(`<span class="dp-badge dp-b-warn">Şüpheli İlan</span>`);
    } else if (p.defected) {
      out.push(`<span class="dp-badge dp-b-warn">Kusurlu</span>`);
    } else if (p._isVacation) {
      out.push(`<span class="dp-badge dp-b-subtle">Satıcı Tatilde</span>`);
    } else if (p._isOriginal) {
      out.push(`<span class="dp-badge dp-b-dark">Orijinal</span>`);
    } else if (p._hasVideo) {
      out.push(`<span class="dp-badge dp-b-subtle">Videolu</span>`);
    } else if (p.isBoosted) {
      out.push(`<span class="dp-badge dp-b-subtle">Öne Çıkan</span>`);
    }
    return out.join('');
  }

  function renderCardHTML(p, savedMap) {
    const { esc, formatTL } = SDS.analyzer;
    const isSaved = savedMap.has(p.id);
    const hasSaleColor = (p._discountPct > 0 && p._isRealDiscount) || (p._priceDroppedFrom && p._priceDroppedFrom > p._finalPrice);

    const metaParts = [];
    const condLabel = CONDITIONS[p.condition] || p.condition || '';
    if (condLabel) metaParts.push(esc(condLabel));
    if (p._freeShip) metaParts.push('Ücretsiz Kargo');
    else if (p.hasCoupon) metaParts.push('Kuponlu');
    else if (p.allowBidding) metaParts.push('Teklife Açık');

    const sellerTags = [];
    if (p._isSuperSeller) sellerTags.push('<span class="dp-tag-mini" title="Süper Satıcı">Süper</span>');
    else if (p._hasFastShip) sellerTags.push('<span class="dp-tag-mini" title="Ort. 24 Saatte Kargolar">24s</span>');

    return `
      <article class="dp-card" data-id="${p.id}">
        <div class="dp-thumb" data-open="${p.id}">
          <img loading="lazy" src="${esc(p._thumb)}" alt="${esc(p.title)}" />
          <div class="dp-badges-tl">${buildCardBadges(p, formatTL)}</div>
          <button type="button" class="dp-save-btn ${isSaved ? 'saved' : ''}" data-save="${p.id}" title="Favorilere Kaydet" aria-label="Favorilere kaydet">
            ${isSaved ? ICONS.bookmarkFill : ICONS.bookmark}
          </button>
        </div>
        <div class="dp-card-body">
          <div class="dp-card-brand">${esc(p.brand?.title || 'Markasız')}${p.size?.title ? ' · ' + esc(p.size.title) : ''}</div>
          <div class="dp-card-title" data-open="${p.id}" tabindex="0" role="button" title="${esc(p.title)}">${esc(p.title)}</div>
          <div class="dp-card-price">
            <span class="dp-price-now ${hasSaleColor ? 'is-discounted' : ''}">${formatTL(p._finalPrice)}</span>
            ${p._discountPct > 0 ? `<span class="dp-price-old">${formatTL(p._basePrice)}</span>` : ''}
            ${p._promoLabel && !p._isRealDiscount ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
          </div>
          <div class="dp-meta-row">${metaParts.join(' · ')}</div>
          <div class="dp-metrics">
            <span title="Beğeni">${ICONS.heart} ${p._likes}</span>
            <span title="Sepette">${ICONS.bag} ${p._baskets}</span>
            <span title="Görüntülenme">${ICONS.eye} ${p._views}</span>
            ${p._bids ? `<span title="Teklif">${ICONS.msg} ${p._bids}</span>` : ''}
          </div>
          <div class="dp-seller-row">
            <span class="dp-seller-info">
              <span class="dp-seller-text">
                ${sellerTags.join('')}
                <span>@${esc(p.owner?.nickname || '-')}${p._score ? ` (${p._score})` : ''}</span>
                ${p._lastActive ? `<span class="dp-active-lbl ${p._isInactiveSeller ? 'inactive' : ''}">· ${esc(p._lastActive)}</span>` : ''}
              </span>
              ${p.owner?.nickname ? `<button type="button" class="dp-block-btn" data-block="${esc(p.owner.nickname)}" title="Bu satıcıyı gizle" aria-label="Satıcıyı gizle">×</button>` : ''}
            </span>
            <a class="dp-card-link" href="${esc(p._url)}" target="_blank" rel="noopener">İlan ${ICONS.ext}</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderTableRowHTML(p, savedMap) {
    const { esc, formatTL } = SDS.analyzer;
    const isSaved = savedMap.has(p.id);
    const hasPriceDrop = p._priceDroppedFrom && p._priceDroppedFrom > p._finalPrice;
    const hasSaleColor = (p._discountPct > 0 && p._isRealDiscount) || hasPriceDrop;
    const sellerTag = p._isSuperSeller
      ? '<span class="dp-tag-mini" title="Süper Satıcı">Süper</span> '
      : (p._hasFastShip ? '<span class="dp-tag-mini" title="Ort. 24 Saatte Kargolar">24s</span> ' : '');

    let discCell = '—';
    if (hasPriceDrop) {
      discCell = `<span class="dp-badge dp-b-sale">Düştü (${formatTL(p._priceDroppedFrom)})</span>`;
    } else if (p._discountPct > 0 && p._isRealDiscount) {
      discCell = `<span class="dp-badge dp-b-sale">-%${p._discountPct}</span>`;
    } else if (p._discountPct > 0) {
      discCell = `<span class="dp-promo-lbl">-%${p._discountPct} Çoklu</span>`;
    }

    return `
      <tr data-id="${p.id}">
        <td><img class="dp-table-thumb" data-open="${p.id}" src="${esc(p._thumb)}" loading="lazy" alt="${esc(p.title)}" /></td>
        <td>
          <div style="font-size:10.5px;font-weight:600;color:#6b7280;text-transform:uppercase;">${esc(p.brand?.title || '-')}${p.size?.title ? ' · ' + esc(p.size.title) : ''}</div>
          <div style="font-weight:500;color:#111827;cursor:pointer;max-width:290px;" data-open="${p.id}" tabindex="0" role="button">${esc(p.title)}</div>
        </td>
        <td>
          <b style="color:${hasSaleColor ? '#b91c1c' : '#111827'};">${formatTL(p._finalPrice)}</b>
          ${p._discountPct > 0 ? `<div style="font-size:11px;color:#9ca3af;text-decoration:line-through;">${formatTL(p._basePrice)}</div>` : ''}
        </td>
        <td>${discCell}</td>
        <td>${p._belowMedianPct >= 25 ? `-%${p._belowMedianPct}` : '—'}</td>
        <td>
          <div class="dp-table-metrics">
            <span title="Beğeni">${ICONS.heart}<span>${p._likes}</span></span>
            <span title="Sepette">${ICONS.bag}<span>${p._baskets}</span></span>
            <span title="Görüntülenme">${ICONS.eye}<span>${p._views}</span></span>
          </div>
        </td>
        <td style="color:#4b5563;white-space:nowrap;">
          <span class="dp-seller-info">
            <span class="dp-seller-text">
              ${sellerTag}<span>@${esc(p.owner?.nickname || '-')}${p._score ? ` (${p._score})` : ''}</span>
              ${p._lastActive ? `<span class="dp-active-lbl ${p._isInactiveSeller ? 'inactive' : ''}">· ${esc(p._lastActive)}</span>` : ''}
            </span>
            ${p.owner?.nickname ? `<button type="button" class="dp-block-btn" data-block="${esc(p.owner.nickname)}" title="Bu satıcıyı gizle" aria-label="Satıcıyı gizle">×</button>` : ''}
          </span>
        </td>
        <td style="white-space:nowrap;">
          <button type="button" class="dp-btn ${isSaved ? 'dp-favs-active' : ''}" style="padding:5px 8px;" data-save="${p.id}" title="Favori" aria-label="Favorilere kaydet">${isSaved ? ICONS.bookmarkFill : ICONS.bookmark}</button>
          <a class="dp-btn dp-btn-primary" style="padding:5px 10px;font-size:12px;text-decoration:none;" href="${esc(p._url)}" target="_blank" rel="noopener">Aç ${ICONS.ext}</a>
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
    if (blkEl) blkEl.textContent = `Gizli: ${state.blockedSellers.size} satıcı`;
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

  function collectActiveFilterChips(state) {
    const f = state.local;
    const api = state.api;
    const chips = [];

    if (api.categoryId) {
      const cat = CATEGORIES.find(c => c.id === api.categoryId);
      chips.push({ key: 'api:categoryId', label: `Kategori: ${cat ? cat.label : api.categoryId}` });
    }
    if (api.condition) {
      chips.push({ key: 'api:condition', label: `Durum: ${CONDITIONS[api.condition] || api.condition}` });
    }
    if (api.minPrice || api.maxPrice) {
      chips.push({ key: 'api:price', label: `Fiyat: ${api.minPrice || '0'}–${api.maxPrice || '∞'} TL` });
    }
    if (f.sort && f.sort !== 'API') {
      chips.push({ key: 'local:sort', label: LOCAL_SORT_LABELS[f.sort] || f.sort });
    }
    if (f.minDiscount > 0) chips.push({ key: 'local:minDiscount', label: `Min %${f.minDiscount} İndirim` });
    if (f.onlyRealDiscount) chips.push({ key: 'local:onlyRealDiscount', label: 'Gerçek İndirim' });
    if (f.onlyDiscounted) chips.push({ key: 'local:onlyDiscounted', label: 'Tüm Kampanyalar' });
    if (f.onlyFlash) chips.push({ key: 'local:onlyFlash', label: 'Flash İndirim' });
    if (f.onlyCoupon) chips.push({ key: 'local:onlyCoupon', label: 'Kuponlu' });
    if (f.onlyMinPriceBadge) chips.push({ key: 'local:onlyMinPriceBadge', label: 'En Düşük Fiyat' });
    if (f.onlyFreeShip) chips.push({ key: 'local:onlyFreeShip', label: 'Ücretsiz Kargo' });
    if (f.onlyBiddable) chips.push({ key: 'local:onlyBiddable', label: 'Teklife Açık' });
    if (f.onlyTrustedSeller) chips.push({ key: 'local:onlyTrustedSeller', label: 'Süper / 24s Kargo' });
    if (f.onlyVerifiedOrVideo) chips.push({ key: 'local:onlyVerifiedOrVideo', label: 'Videolu / Orijinal' });
    if (f.hideBoosted) chips.push({ key: 'local:hideBoosted', label: 'Öne Çıkan Gizli' });
    if (f.hideDefected) chips.push({ key: 'local:hideDefected', label: 'Kusurlu Gizli' });
    if (f.hideSuspicious) chips.push({ key: 'local:hideSuspicious', label: 'Şüpheli Gizli' });
    if (f.hideInactive) chips.push({ key: 'local:hideInactive', label: 'Pasif/Tatil Gizli' });
    if (f.onlySaved) chips.push({ key: 'local:onlySaved', label: 'Yalnızca Favoriler' });
    if (f.brand) chips.push({ key: 'local:brand', label: `Marka: ${f.brand}` });
    if (f.color) chips.push({ key: 'local:color', label: `Renk: ${f.color}` });
    if (f.size) chips.push({ key: 'local:size', label: `Beden: ${f.size}` });
    if (f.keyword?.trim()) chips.push({ key: 'local:keyword', label: `İçersin: ${f.keyword.trim()}` });
    if (f.exclude?.trim()) chips.push({ key: 'local:exclude', label: `Hariç: ${f.exclude.trim()}` });

    return chips;
  }

  function renderFilterChipsAndBadge(state) {
    const { esc } = SDS.analyzer;
    const chips = collectActiveFilterChips(state);
    const badgeCount = chips.filter(c => c.key !== 'local:onlySaved').length;

    const btn = $('dp-filter-toggle');
    if (btn) {
      setHTML(btn, badgeCount > 0
        ? `${ICONS.sliders}<span class="dp-hide-xxs">Filtre</span> <span class="dp-filter-badge">${badgeCount}</span>`
        : `${ICONS.sliders}<span class="dp-hide-xxs">Filtre</span>`);
    }

    const bar = $('dp-chips-bar');
    if (!bar) return;
    if (!chips.length) {
      bar.classList.remove('open');
      bar.replaceChildren();
      return;
    }
    bar.classList.add('open');
    setHTML(bar,
      chips.map(c => `<button type="button" class="dp-chip" data-chip-clear="${esc(c.key)}" title="Filtreyi kaldır"><span>${esc(c.label)}</span><span class="dp-chip-x">×</span></button>`).join('') +
      (chips.length > 1 ? `<button type="button" class="dp-chip-clear" data-chip-clear="all">Tümünü Temizle</button>` : '')
    );
  }

  function updateFooterVisibility(state) {
    const footer = $('dp-footer-bar');
    if (!footer) return;
    const shouldHide = Boolean(state.local.onlySaved) || !state.hasMore || state.items.length === 0;
    footer.classList.toggle('dp-hidden', shouldHide);
  }

  function renderTableHeaderHTML(state) {
    const cur = state.local.sort || 'API';
    const th = (label, sortA, sortB = '') => {
      const isA = cur === sortA;
      const isB = sortB && cur === sortB;
      const active = isA || isB;
      const nextSort = isA && sortB ? sortB : (isA && !sortB ? 'API' : (isB ? 'API' : sortA));
      const arrow = isA ? (sortA.endsWith('_ASC') ? ' ↑' : ' ↓') : (isB ? (sortB.endsWith('_ASC') ? ' ↑' : ' ↓') : '');
      return `<th data-th-sort="${nextSort}" class="${active ? 'is-sorted' : ''}" title="Sıralamak için tıklayın">${label}${arrow}</th>`;
    };
    return `
      <tr>
        <th>Görsel</th>
        <th>Ürün</th>
        ${th('Fiyat', 'PRICE_ASC', 'PRICE_DESC')}
        ${th('İndirim', 'DISC_DESC')}
        ${th('Piyasa Altı', 'DEAL_DESC')}
        ${th('Etkileşim', 'LIKES_DESC', 'BASKET_DESC')}
        ${th('Satıcı', 'SCORE_DESC')}
        <th>İşlem</th>
      </tr>
    `;
  }

  function render(state, opts = {}) {
    const { preserveScroll = false, appendOnly = false } = opts;
    updateFavsButton(state);
    renderFilterChipsAndBadge(state);
    updateFooterVisibility(state);

    const filtered = SDS.analyzer.filterAndSortItems(state.items, state.local, state.savedMap, state.blockedSellers);
    const realDiscCount = state.items.filter(p => p._isRealDiscount).length;

    setHTML($('dp-stats'), `
      <span class="dp-stat-item">Taranan <b>${state.items.length}</b>${state.totalCount ? ` / ${state.totalCount.toLocaleString('tr-TR')}+` : ''}</span>
      <span class="dp-stat-sep">·</span>
      <span class="dp-stat-item">Gösterilen <b>${filtered.length}</b></span>
      <span class="dp-stat-sep">·</span>
      <span class="dp-stat-item">Gerçek İndirim <b>${realDiscCount}</b></span>
      <span class="dp-stat-sep">·</span>
      <span class="dp-stat-item">Sayfa <b>${state.nextPage}</b>${state.totalPages ? '/' + state.totalPages : ''}</span>
    `);

    const grid = $('dp-grid');
    const wrap = $('dp-grid-wrap');
    const prevScrollTop = wrap ? wrap.scrollTop : 0;
    const prevRendered = renderedCount;
    const prevFiltered = currentFiltered;
    const expectedClass = state.viewMode === 'table' ? 'dp-table-wrap' : 'dp-grid';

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
      const hasActiveFilters = collectActiveFilterChips(state).length > 0;
      let emptyMsg = 'Başlamak için yukarıdan arama yapın veya "Tara (300)" butonunu kullanın.';
      let showResetBtn = false;
      if (state.local.onlySaved) {
        if (state.savedMap.size === 0) {
          emptyMsg = 'Henüz kaydedilmiş favori ilan bulunmuyor.<br/><span style="font-size:12px;display:inline-block;margin-top:6px;color:#9ca3af;">İlan kartlarının sağ üstündeki yer imi ikonuna tıklayarak ilanları buraya kaydedebilir ve fiyat düşüşlerini takip edebilirsiniz.</span>';
        } else {
          emptyMsg = `Kayıtlı <b>${state.savedMap.size}</b> favori ilanınız mevcut ancak seçili diğer filtrelere uymuyor.`;
          showResetBtn = true;
        }
      } else if (state.items.length) {
        emptyMsg = 'Seçili filtrelere uygun ilan bulunamadı. Daha fazla ürün tarayabilir veya aktif filtreleri sıfırlayabilirsiniz.';
        showResetBtn = hasActiveFilters;
      }
      setHTML(grid, `
        <div class="dp-empty-box">
          <div>${emptyMsg}</div>
          ${showResetBtn ? `<div class="dp-empty-actions"><button type="button" class="dp-btn dp-btn-primary" data-empty-reset="1">Filtreleri Sıfırla</button></div>` : ''}
        </div>
      `);
      return;
    }

    if (state.viewMode === 'table') {
      grid.className = 'dp-table-wrap';
      setHTML(grid, `
        <table class="dp-table">
          <thead>${renderTableHeaderHTML(state)}</thead>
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
      imgEl.alt = p.title || '';
      imgEl.classList.toggle('zoomed', Boolean(state.lightboxZoomed));
    }
    const cap = $('dp-lb-caption');
    if (cap) {
      cap.textContent = `${state.modalImgIdx + 1} / ${imgs.length} · Yakınlaştırmak için görsele dokunun`;
    }
    lb.querySelectorAll('[data-lbnav]').forEach(btn => {
      btn.style.display = imgs.length > 1 ? 'flex' : 'none';
    });
  }

  function openLightbox(state) {
    if (!state.modalItem) return;
    state.lightboxZoomed = false;
    $('dp-lightbox')?.classList.add('open');
    renderLightbox(state);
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
    const isSaved = state.savedMap.has(p.id);
    const hasPriceDrop = p._priceDroppedFrom && p._priceDroppedFrom > p._finalPrice;
    const hasSaleColor = (p._discountPct > 0 && p._isRealDiscount) || hasPriceDrop;
    const qrSvg = SDS.qrcode ? SDS.qrcode.toSVG(p._url.length > 125 ? `https://dolap.com/urun/${p.id}` : p._url, 80) : '';

    setHTML($('dp-modal'), `
      <div class="dp-modal-left">
        <div class="dp-modal-main-img" id="dp-modal-img-wrap">
          <img src="${esc(activeImg)}" alt="${esc(p.title)}" id="dp-modal-hero" title="Tam ekran büyütmek için tıklayın" />
          ${imgs.length > 1 ? `
            <button type="button" class="dp-img-nav dp-nav-prev" data-mnav="-1" title="Önceki Fotoğraf" aria-label="Önceki fotoğraf">‹</button>
            <button type="button" class="dp-img-nav dp-nav-next" data-mnav="1" title="Sonraki Fotoğraf" aria-label="Sonraki fotoğraf">›</button>
            <span class="dp-img-counter">${state.modalImgIdx + 1} / ${imgs.length}</span>
          ` : ''}
          <button type="button" class="dp-img-zoom-pill" id="dp-m-zoom" title="Tam Ekran Büyüt">${ICONS.expand}<span>Büyüt</span></button>
          <button type="button" class="dp-img-floating-close dp-mobile-only" data-mclose="1" title="Kapat" aria-label="İlan detayını kapat">${ICONS.close}</button>
        </div>
        ${imgs.length > 1 ? `
          <div class="dp-modal-thumbs">
            ${imgs.map((src, idx) => `<img src="${esc(src)}" alt="" class="${idx === state.modalImgIdx ? 'active' : ''}" data-mimg="${idx}" />`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="dp-modal-right">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div style="font-size:11px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;">
              ${esc(p.brand?.title || 'Markasız')}${colorsText ? ' · ' + esc(colorsText) : ''}${p.size?.title ? ' · ' + esc(p.size.title) : ''}
            </div>
            <h2 style="margin:4px 0 0;font-size:17px;font-weight:600;color:#111827;line-height:1.35;letter-spacing:-0.015em;">${esc(p.title)}</h2>
          </div>
          <button id="dp-m-close" type="button" class="dp-btn dp-hide-xs" style="padding:6px 9px;" title="Kapat (Esc)" aria-label="İlan detayını kapat">${ICONS.close}</button>
        </div>

        <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-variant-numeric:tabular-nums;">
          <span style="font-size:22px;font-weight:700;letter-spacing:-0.02em;color:${hasSaleColor ? '#b91c1c' : '#111827'};">${formatTL(p._finalPrice)}</span>
          ${p._discountPct > 0 ? `<span style="font-size:14px;color:#9ca3af;text-decoration:line-through;">${formatTL(p._basePrice)}</span>` : ''}
          ${hasPriceDrop ? `<span class="dp-badge dp-b-sale">Düştü (${formatTL(p._priceDroppedFrom)})</span>` : ''}
          ${p._discountPct > 0 ? `<span class="dp-badge ${p._isRealDiscount ? 'dp-b-sale' : 'dp-b-subtle'}">-%${p._discountPct}</span>` : ''}
          ${p._promoLabel ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
        </div>

        <div class="dp-metrics" style="padding:8px 10px;background:#fafafa;border:1px solid #e5e7eb;border-radius:8px;margin-top:0;">
          <span>${ICONS.heart} ${p._likes} beğeni</span>
          <span>${ICONS.bag} ${p._baskets} sepet</span>
          <span>${ICONS.eye} ${p._views} görüntülenme</span>
          <span>${ICONS.msg} ${p._bids} teklif</span>
        </div>

        <div style="font-size:12px;color:#4b5563;line-height:1.6;">
          <b style="color:#111827;">Durum:</b> ${esc(CONDITIONS[p.condition] || p.condition || '-')} ·
          <b style="color:#111827;">Kargo:</b> ${p._freeShip ? 'Ücretsiz (Satıcı Öder)' : 'Alıcı Öder'}<br/>
          <b style="color:#111827;">Satıcı:</b> @${esc(p.owner?.nickname || '-')}${p._score ? ` (${p._score})` : ''}${feedbackCount ? ` · ${feedbackCount} değerlendirme` : ''}
          ${p._lastActive ? ` · <span class="dp-active-lbl ${p._isInactiveSeller ? 'inactive' : ''}">Son aktif: ${esc(p._lastActive)}</span>` : ''}
          ${p.createdDate ? ` · <b style="color:#111827;">Yüklenme:</b> ${esc(p.createdDate)}` : ''}
        </div>

        <div class="dp-modal-desc">${esc(p.description || 'Açıklama belirtilmemiş.')}</div>
        <div id="dp-modal-extra"></div>

        ${qrSvg ? `<div class="dp-qr-box dp-hide-xs">
          <div>${qrSvg}</div>
          <div><b style="color:#111827;">Mobil Uygulamada Aç</b><br/>QR kodu telefon kamerasıyla okutarak ilanı doğrudan uygulamada görüntüleyebilirsiniz.</div>
        </div>` : ''}

        <div style="display:flex;gap:8px;margin-top:auto;padding-top:8px;">
          <a href="${esc(p._url)}" target="_blank" rel="noopener" class="dp-btn dp-btn-primary" style="flex:1;text-decoration:none;">Dolap'ta Aç ${ICONS.ext}</a>
          <button id="dp-m-save" type="button" class="dp-btn ${isSaved ? 'dp-favs-active' : ''}" title="Favorilere Kaydet" aria-label="Favorilere kaydet">${isSaved ? ICONS.bookmarkFill : ICONS.bookmark}</button>
          <button id="dp-m-share" type="button" class="dp-btn" title="Paylaş veya Bağlantıyı Kopyala" aria-label="İlan bağlantısını paylaş veya kopyala">${ICONS.share}</button>
        </div>
        ${modalIdx >= 0 && currentFiltered.length > 1 ? `
          <div class="dp-modal-item-nav">
            <button type="button" class="dp-btn" data-mitem-nav="-1" title="Shift + Sol Ok" ${modalIdx === 0 ? 'disabled' : ''}>← Önceki</button>
            <span>${modalIdx + 1} / ${currentFiltered.length}</span>
            <button type="button" class="dp-btn" data-mitem-nav="1" title="Shift + Sağ Ok" ${modalIdx >= currentFiltered.length - 1 ? 'disabled' : ''}>Sonraki →</button>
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
      setHTML(container, `<div class="dp-detail-loading">Ürün özellikleri yükleniyor...</div>`);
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
        ${ctaText ? `<span class="dp-pill dp-pill-dark">${esc(ctaText)}</span>` : ''}
        ${delivery ? `<span class="dp-pill">${esc(delivery)}</span>` : ''}
        ${p._hasApprovedBid ? `<span class="dp-pill">İndirimli Teklif Onaylamış</span>` : ''}
      </div>`);
    }

    if (attrs.length) {
      parts.push(`<div class="dp-attr-grid">
        ${attrs.map(a => `<div class="dp-attr-item"><span>${esc(a.name)}</span><b>${esc(a.value)}</b></div>`).join('')}
      </div>`);
    }

    if (badges.length) {
      parts.push(`<div class="dp-detail-pills">
        ${badges.map(b => `<span class="dp-pill">${esc(b.name)}</span>`).join('')}
      </div>`);
    }

    if (feedbacks.length) {
      parts.push(`<details class="dp-feedback-box">
        <summary>Satıcı Değerlendirmeleri (${feedbacks.length})</summary>
        <div class="dp-feedback-list">
          ${feedbacks.slice(0, 8).map(fb => {
            const text = typeof fb === 'string' ? fb : (fb.comment || fb.text || fb.feedbackText || '');
            const rating = fb.rate || fb.rating || '';
            const author = fb.memberName || fb.nickname || '';
            return `<div class="dp-feedback-row">${rating ? `<b>${esc(rating)}/5</b> · ` : ''}${author ? `<span style="color:#6b7280;">@${esc(author)}:</span> ` : ''}${esc(text || '')}</div>`;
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
      return `<button type="button" role="option" class="dp-ac-item" data-ac="${esc(val)}">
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
    $('dp-m-close')?.focus();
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
    ICONS,
    setHTML,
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
