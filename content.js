(() => {
  'use strict';

  // Tekrar çalıştırılırsa önceki örneği temizle
  ['dp-style', 'dp-fab', 'dp-root'].forEach(id => document.getElementById(id)?.remove());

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

  const state = {
    open: false,
    items: [],
    seenIds: new Set(),
    savedIds: new Set(JSON.parse(localStorage.getItem('dp_saved_ids') || '[]')),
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
      onlyDiscounted: false,
      onlyFlash: false,
      onlyCoupon: false,
      onlyMinPriceBadge: false,
      onlyFreeShip: false,
      onlyBiddable: false,
      hideBoosted: false,
      hideDefected: false,
      onlySaved: false,
      keyword: '',
      exclude: '',
      sort: 'API'
    }
  };

  // Yardımcı fonksiyonlar
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function parseTRPrice(val) {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const n = parseFloat(String(val).replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }

  function formatTL(num) {
    return new Intl.NumberFormat('tr-TR').format(Math.round(num)) + ' TL';
  }

  function slugifyTR(str) {
    const map = { 'ç':'c','Ç':'c','ğ':'g','Ğ':'g','ı':'i','İ':'i','I':'i','ö':'o','Ö':'o','ş':'s','Ş':'s','ü':'u','Ü':'u' };
    return String(str || '')
      .replace(/[çÇğĞıİIöÖşŞüÜ]/g, ch => map[ch] || ch)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function buildProductUrl(p) {
    const parts = [];
    const brand = p.brand?.title || '';
    if (brand && !/^di[gğ]er$/i.test(brand.trim())) parts.push(slugifyTR(brand));
    parts.push(slugifyTR(p.title || 'urun'));
    if (p.owner?.nickname) parts.push(slugifyTR(p.owner.nickname));
    parts.push(String(p.id));
    return `https://dolap.com/urun/${parts.filter(Boolean).join('-')}`;
  }

  function enrichProduct(p) {
    const basePrice = parseTRPrice(p.price);
    const discPrice = p.promotionInfo?.discountedPrice ? parseTRPrice(p.promotionInfo.discountedPrice) : null;
    const hasPromo = discPrice !== null && discPrice > 0 && discPrice < basePrice;
    const finalPrice = hasPromo ? discPrice : basePrice;
    const discountPct = hasPromo ? Math.round(((basePrice - discPrice) / basePrice) * 100) : 0;

    return {
      ...p,
      _basePrice: basePrice,
      _finalPrice: finalPrice,
      _discountPct: discountPct,
      _hasPromo: hasPromo || Boolean(p.hasDiscountBadge),
      _promoLabel: p.promotionInfo?.discountLabel || '',
      _url: buildProductUrl(p),
      _thumb: p.thumbnailImage?.path || p.images?.[0]?.path || '',
      _freeShip: p.shipmentTerm === 'SELLER_PAYS',
      _views: p.socialProof?.viewCount || 0,
      _bids: p.socialProof?.bidCount || 0,
      _baskets: p.basketCount || 0,
      _likes: p.likeCount || 0,
      _score: p.sellerScore || 0
    };
  }

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // Stiller
  const style = document.createElement('style');
  style.id = 'dp-style';
  style.textContent = `
    #dp-fab {
      position: fixed; right: 20px; bottom: 20px; z-index: 2147483640;
      background: #0ea578; color: #fff; border: none; border-radius: 999px;
      padding: 12px 20px; font: 700 14px/1 system-ui, -apple-system, sans-serif;
      box-shadow: 0 8px 24px rgba(14,165,120,.38); cursor: pointer;
      display: flex; align-items: center; gap: 8px; transition: transform .15s, background .15s;
    }
    #dp-fab:hover { background: #0a8560; transform: translateY(-2px); }

    #dp-root {
      position: fixed; inset: 0; z-index: 2147483645; background: #f4f6f8; color: #182026;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: none; flex-direction: column; overflow: hidden;
    }
    #dp-root.open { display: flex; }
    #dp-root * { box-sizing: border-box; }

    .dp-topbar {
      background: #fff; border-bottom: 1px solid #e2e8f0; padding: 10px 16px;
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    }
    .dp-brand { font-weight: 800; font-size: 18px; color: #0ea578; letter-spacing: -0.03em; margin-right: 6px; }
    .dp-brand span { font-size: 11px; background: #e6f8f1; color: #0a8560; padding: 2px 7px; border-radius: 999px; margin-left: 4px; vertical-align: middle; }
    .dp-input, .dp-select {
      border: 1px solid #cbd5e1; border-radius: 10px; padding: 8px 11px; font-size: 13px;
      background: #fff; color: #182026; outline: none;
    }
    .dp-input:focus, .dp-select:focus { border-color: #0ea578; box-shadow: 0 0 0 2px rgba(14,165,120,.15); }
    .dp-search { flex: 1; min-width: 220px; }
    .dp-btn {
      border: 1px solid #cbd5e1; background: #fff; color: #182026; border-radius: 10px;
      padding: 8px 13px; font-size: 13px; font-weight: 600; cursor: pointer;
      transition: background .15s, border-color .15s; white-space: nowrap;
    }
    .dp-btn:hover { background: #f1f5f9; }
    .dp-btn:disabled { opacity: .5; cursor: not-allowed; }
    .dp-btn-primary { background: #0ea578; border-color: #0ea578; color: #fff; }
    .dp-btn-primary:hover { background: #0a8560; }
    .dp-btn-warn { background: #f59e0b; border-color: #f59e0b; color: #fff; }
    .dp-btn-warn:hover { background: #d97706; }
    .dp-btn-danger { background: #ef4444; border-color: #ef4444; color: #fff; }
    .dp-btn-danger:hover { background: #dc2626; }

    .dp-body { display: flex; flex: 1; min-height: 0; overflow: hidden; }
    .dp-sidebar {
      width: 280px; flex-shrink: 0; background: #fff; border-right: 1px solid #e2e8f0;
      padding: 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px;
    }
    .dp-sec-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: #64748b; margin-bottom: 6px; }
    .dp-row { display: flex; gap: 6px; }
    .dp-row > * { flex: 1; min-width: 0; }
    .dp-check { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 4px 0; cursor: pointer; user-select: none; }
    .dp-check input { accent-color: #0ea578; width: 15px; height: 15px; cursor: pointer; }

    .dp-main { flex: 1; display: flex; flex-direction: column; min-width: 0; overflow: hidden; }
    .dp-statusbar {
      background: #fff; border-bottom: 1px solid #e2e8f0; padding: 8px 16px;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      font-size: 12.5px; color: #475569;
    }
    .dp-stats { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .dp-pill { background: #f1f5f9; padding: 3px 9px; border-radius: 999px; font-weight: 600; color: #1e293b; }
    .dp-pill-green { background: #dcfce7; color: #166534; }
    .dp-pill-red { background: #fee2e2; color: #991b1b; }

    .dp-grid-wrap { flex: 1; overflow-y: auto; padding: 16px; }
    .dp-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
      gap: 14px;
    }

    .dp-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden;
      display: flex; flex-direction: column; transition: transform .15s, box-shadow .15s;
      position: relative;
    }
    .dp-card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(15,23,42,.08); border-color: #0ea578; }
    .dp-thumb { position: relative; aspect-ratio: 4/5; background: #f1f5f9; cursor: pointer; overflow: hidden; }
    .dp-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .dp-badges-tl { position: absolute; top: 8px; left: 8px; display: flex; flex-direction: column; gap: 4px; pointer-events: none; }
    .dp-badge {
      font-size: 10.5px; font-weight: 700; padding: 3px 7px; border-radius: 6px;
      width: fit-content; box-shadow: 0 2px 6px rgba(0,0,0,.15);
    }
    .dp-b-disc { background: #dc2626; color: #fff; }
    .dp-b-flash { background: #f59e0b; color: #fff; }
    .dp-b-coupon { background: #7c3aed; color: #fff; }
    .dp-b-min { background: #0ea578; color: #fff; }
    .dp-b-boost { background: rgba(15,23,42,.72); color: #e2e8f0; }
    .dp-b-defect { background: #991b1b; color: #fecaca; }

    .dp-save-btn {
      position: absolute; top: 8px; right: 8px; width: 30px; height: 30px; border-radius: 999px;
      border: 1px solid #e2e8f0; background: rgba(255,255,255,.92); cursor: pointer;
      display: flex; align-items: center; justify-content: center; font-size: 15px;
    }
    .dp-save-btn.saved { color: #f59e0b; border-color: #f59e0b; background: #fffbeb; }

    .dp-card-body { padding: 10px 11px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
    .dp-card-brand { font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dp-card-title {
      font-size: 13px; font-weight: 600; color: #0f172a; line-height: 1.3; cursor: pointer;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 34px;
    }
    .dp-card-price { display: flex; align-items: baseline; gap: 6px; margin-top: 2px; flex-wrap: wrap; }
    .dp-price-now { font-size: 15px; font-weight: 800; color: #dc2626; }
    .dp-price-old { font-size: 12px; color: #94a3b8; text-decoration: line-through; }
    .dp-promo-lbl { font-size: 10.5px; color: #b91c1c; background: #fee2e2; padding: 1px 6px; border-radius: 5px; font-weight: 600; }

    .dp-meta-row { display: flex; justify-content: space-between; font-size: 11px; color: #64748b; margin-top: 2px; }
    .dp-metrics {
      display: flex; gap: 8px; flex-wrap: wrap; font-size: 11px; color: #475569;
      background: #f8fafc; padding: 5px 7px; border-radius: 8px; margin-top: auto;
    }
    .dp-seller-row {
      display: flex; justify-content: space-between; align-items: center; font-size: 11px;
      color: #64748b; padding-top: 6px; border-top: 1px solid #f1f5f9; margin-top: 4px;
    }
    .dp-card-link { color: #0ea578; font-weight: 700; text-decoration: none; }
    .dp-card-link:hover { text-decoration: underline; }

    .dp-footer-bar {
      padding: 16px 0 32px; display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;
    }

    /* Hızlı Önizleme Modal */
    .dp-modal-bg {
      position: fixed; inset: 0; background: rgba(15,23,42,.68); z-index: 2147483647;
      display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .dp-modal-bg.open { display: flex; }
    .dp-modal {
      background: #fff; border-radius: 18px; max-width: 920px; width: 100%; max-height: 88vh;
      overflow: hidden; display: grid; grid-template-columns: 1.1fr 1fr; box-shadow: 0 24px 60px rgba(0,0,0,.35);
    }
    @media (max-width: 780px) { .dp-modal { grid-template-columns: 1fr; overflow-y: auto; } }
    .dp-modal-left { background: #0f172a; display: flex; flex-direction: column; position: relative; min-height: 360px; }
    .dp-modal-main-img { flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; max-height: 68vh; }
    .dp-modal-main-img img { max-width: 100%; max-height: 68vh; object-fit: contain; }
    .dp-modal-thumbs { display: flex; gap: 6px; padding: 8px; overflow-x: auto; background: #1e293b; }
    .dp-modal-thumbs img { width: 54px; height: 54px; object-fit: cover; border-radius: 6px; cursor: pointer; opacity: .6; border: 2px solid transparent; }
    .dp-modal-thumbs img.active { opacity: 1; border-color: #0ea578; }
    .dp-modal-right { padding: 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .dp-modal-desc {
      white-space: pre-wrap; font-size: 13px; line-height: 1.5; background: #f8fafc;
      border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; max-height: 210px; overflow-y: auto;
    }
  `;
  document.head.appendChild(style);

  // Aç/Kapa Yüzer Butonu
  const fab = document.createElement('button');
  fab.id = 'dp-fab';
  fab.innerHTML = '⚡ Dolap Masaüstü PRO';
  document.body.appendChild(fab);

  // Ana Masaüstü Paneli
  const root = document.createElement('div');
  root.id = 'dp-root';
  root.innerHTML = `
    <div class="dp-topbar">
      <div class="dp-brand">dolap<span>MASAÜSTÜ PRO</span></div>
      <input id="dp-q" class="dp-input dp-search" type="search" placeholder="Ürün, marka veya kelime ara (boş bırakırsan genel akışı tarar)..." />
      <select id="dp-api-order" class="dp-select" title="API Sıralaması">
        <option value="SUITABLE">API: Önerilen</option>
        <option value="NEWEST">API: En Yeni</option>
        <option value="PRICE_ASC">API: En Ucuz</option>
        <option value="PRICE_DESC">API: En Pahalı</option>
      </select>
      <button id="dp-search-btn" class="dp-btn dp-btn-primary">Ara (60+)</button>
      <button id="dp-scan5-btn" class="dp-btn">+100 Ürün</button>
      <button id="dp-scan25-btn" class="dp-btn dp-btn-warn">⚡ Fırsat Tara (+500)</button>
      <button id="dp-stop-btn" class="dp-btn dp-btn-danger" style="display:none;">Durdur</button>
      <button id="dp-csv-btn" class="dp-btn" title="Görünen listeyi Excel/CSV indir">CSV İndir</button>
      <button id="dp-close-btn" class="dp-btn">✕ Kapat</button>
    </div>

    <div class="dp-body">
      <aside class="dp-sidebar">
        <div>
          <div class="dp-sec-title">Sunucu Filtreleri (Yeni Arama)</div>
          <select id="dp-cat" class="dp-select" style="width:100%;margin-bottom:6px;">
            ${CATEGORIES.map(c => `<option value="${c.id}">${c.label}</option>`).join('')}
          </select>
          <select id="dp-cond" class="dp-select" style="width:100%;margin-bottom:6px;">
            <option value="">Tüm Durumlar</option>
            <option value="NEW_WITH_TAGS">Yeni &amp; Etiketli</option>
            <option value="LIKE_NEW">Yeni</option>
            <option value="GENTLY_WORN">Az Kullanılmış</option>
          </select>
          <div class="dp-row" style="margin-bottom:6px;">
            <input id="dp-minp" class="dp-input" type="number" min="0" placeholder="Min TL" />
            <input id="dp-maxp" class="dp-input" type="number" min="0" placeholder="Max TL" />
          </div>
          <button id="dp-apply-api" class="dp-btn dp-btn-primary" style="width:100%;">Sunucu Filtresini Uygula</button>
        </div>

        <hr style="border:none;border-top:1px solid #e2e8f0;margin:0;" />

        <div>
          <div class="dp-sec-title">Anlık Fırsat &amp; İndirim Filtreleri</div>
          <label style="font-size:12px;color:#475569;display:block;margin-bottom:4px;">Minimum İndirim Oranı</label>
          <select id="dp-min-disc" class="dp-select" style="width:100%;margin-bottom:8px;">
            <option value="0">Fark Etmez (%0+)</option>
            <option value="10">%10 ve üzeri indirim</option>
            <option value="25">%25 ve üzeri indirim</option>
            <option value="50">%50 ve üzeri indirim</option>
            <option value="70">%70 ve üzeri indirim</option>
            <option value="80">%80 ve üzeri indirim 🔥</option>
          </select>

          <label class="dp-check"><input type="checkbox" id="dp-f-disc" /> Sadece İndirimli / Kampanyalı</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-flash" /> Sadece Flash Kampanya</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-coupon" /> Sadece Kuponlu</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-minbadge" /> En Düşük Fiyat Rozetli</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-ship" /> Sadece Kargo Bedava</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-bid" /> Sadece Teklife Açık</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-noboost" /> Öne Çıkarılanları (Reklam) Gizle</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-nodefect" /> Kusurlu Ürünleri Gizle</label>
          <label class="dp-check"><input type="checkbox" id="dp-f-saved" /> ⭐ Sadece Kaydettiklerim</label>
        </div>

        <hr style="border:none;border-top:1px solid #e2e8f0;margin:0;" />

        <div>
          <div class="dp-sec-title">Anlık Kelime &amp; Yerel Sıralama</div>
          <input id="dp-kw" class="dp-input" style="width:100%;margin-bottom:6px;" placeholder="İçinde geçsin (örn: damla, sıfır)" />
          <input id="dp-ex" class="dp-input" style="width:100%;margin-bottom:8px;" placeholder="Hariç tut (virgülle: kırık, yedek)" />
          <select id="dp-local-sort" class="dp-select" style="width:100%;">
            <option value="API">Sıralama: Varsayılan (API)</option>
            <option value="DISC_DESC">En Yüksek İndirim (%)</option>
            <option value="PRICE_ASC">Net Fiyat: En Ucuz</option>
            <option value="PRICE_DESC">Net Fiyat: En Pahalı</option>
            <option value="LIKES_DESC">En Çok Beğenilen</option>
            <option value="BASKET_DESC">En Çok Sepette Olan</option>
            <option value="VIEWS_DESC">En Çok Görüntülenen</option>
            <option value="SCORE_DESC">Satıcı Puanı: En Yüksek</option>
          </select>
          <button id="dp-reset-local" class="dp-btn" style="width:100%;margin-top:8px;">Yerel Filtreleri Sıfırla</button>
        </div>
      </aside>

      <section class="dp-main">
        <div class="dp-statusbar">
          <div class="dp-stats" id="dp-stats">Henüz arama yapılmadı.</div>
          <div id="dp-progress" style="font-weight:600;color:#0ea578;"></div>
        </div>
        <div class="dp-grid-wrap" id="dp-grid-wrap">
          <div class="dp-grid" id="dp-grid"></div>
          <div class="dp-footer-bar">
            <button id="dp-more1" class="dp-btn">+20 Ürün Daha</button>
            <button id="dp-more5" class="dp-btn dp-btn-primary">+100 Ürün Daha (5 Sayfa)</button>
            <button id="dp-more15" class="dp-btn dp-btn-warn">+300 Ürün Daha (15 Sayfa)</button>
          </div>
        </div>
      </section>
    </div>

    <div class="dp-modal-bg" id="dp-modal-bg">
      <div class="dp-modal" id="dp-modal"></div>
    </div>
  `;
  document.body.appendChild(root);

  const $ = (id) => document.getElementById(id);

  // API İsteği
  async function fetchPage(pageNum) {
    const params = new URLSearchParams();
    if (state.api.text.trim()) params.set('text', state.api.text.trim());
    params.set('order', state.api.order || 'SUITABLE');
    params.set('page', String(pageNum));
    if (state.api.categoryId) params.set('categoryId', state.api.categoryId);
    if (state.api.condition) params.set('condition', state.api.condition);
    if (state.api.minPrice) params.set('minPrice', state.api.minPrice);
    if (state.api.maxPrice) params.set('maxPrice', state.api.maxPrice);

    const res = await fetch(`/api/dolap/search?${params.toString()}`, {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    });

    if (res.status === 429) {
      throw new Error('RATE_LIMIT');
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
  }

  function setScanningUI(active, msg = '') {
    state.scanning = active;
    $('dp-stop-btn').style.display = active ? 'inline-block' : 'none';
    ['dp-search-btn', 'dp-scan5-btn', 'dp-scan25-btn', 'dp-apply-api', 'dp-more1', 'dp-more5', 'dp-more15']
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
    setScanningUI(true, 'Yükleniyor...');

    let fetched = 0;
    try {
      for (let i = 0; i < count; i++) {
        if (state.stopRequested || !state.hasMore) break;
        const pNum = state.nextPage;
        setScanningUI(true, `Sayfa ${pNum + 1} çekiliyor (${i + 1}/${count})...`);

        const data = await fetchPage(pNum);
        const list = Array.isArray(data.products) ? data.products : [];
        if (data.pagingModel) {
          state.totalCount = data.pagingModel.totalCount || state.totalCount;
          state.totalPages = data.pagingModel.totalPages || state.totalPages;
        }

        let addedThisPage = 0;
        for (const raw of list) {
          if (!state.seenIds.has(raw.id)) {
            state.seenIds.add(raw.id);
            state.items.push(enrichProduct(raw));
            addedThisPage++;
          }
        }

        state.nextPage++;
        fetched++;
        if (list.length === 0 || (state.totalPages && state.nextPage >= state.totalPages)) {
          state.hasMore = false;
        }

        render();

        if (i < count - 1 && state.hasMore && !state.stopRequested) {
          await sleep(320); // Cloudflare hız limiti koruması
        }
      }
      setScanningUI(false, state.stopRequested ? 'Tarama durduruldu.' : `${fetched} sayfa yüklendi.`);
    } catch (err) {
      if (err.message === 'RATE_LIMIT') {
        setScanningUI(false, '⚠️ Çok hızlı istek uyarısı (429). Birkaç saniye bekleyip devam edin.');
      } else {
        setScanningUI(false, `⚠️ Hata: ${err.message}`);
      }
    }
  }

  function getFilteredItems() {
    const f = state.local;
    const kw = f.keyword.trim().toLocaleLowerCase('tr-TR');
    const exList = f.exclude.split(',').map(s => s.trim().toLocaleLowerCase('tr-TR')).filter(Boolean);

    const out = state.items.filter(p => {
      if (f.minDiscount > 0 && p._discountPct < f.minDiscount) return false;
      if (f.onlyDiscounted && !p._hasPromo) return false;
      if (f.onlyFlash && !p.isFlashSale) return false;
      if (f.onlyCoupon && !p.hasCoupon) return false;
      if (f.onlyMinPriceBadge && !p.hasMinPriceBadge) return false;
      if (f.onlyFreeShip && !p._freeShip) return false;
      if (f.onlyBiddable && !p.allowBidding) return false;
      if (f.hideBoosted && p.isBoosted) return false;
      if (f.hideDefected && p.defected) return false;
      if (f.onlySaved && !state.savedIds.has(p.id)) return false;

      if (kw || exList.length) {
        const hay = `${p.title || ''} ${p.description || ''} ${p.brand?.title || ''}`.toLocaleLowerCase('tr-TR');
        if (kw && !hay.includes(kw)) return false;
        if (exList.some(ex => hay.includes(ex))) return false;
      }
      return true;
    });

    switch (f.sort) {
      case 'DISC_DESC': out.sort((a, b) => b._discountPct - a._discountPct || a._finalPrice - b._finalPrice); break;
      case 'PRICE_ASC': out.sort((a, b) => a._finalPrice - b._finalPrice); break;
      case 'PRICE_DESC': out.sort((a, b) => b._finalPrice - a._finalPrice); break;
      case 'LIKES_DESC': out.sort((a, b) => b._likes - a._likes); break;
      case 'BASKET_DESC': out.sort((a, b) => b._baskets - a._baskets); break;
      case 'VIEWS_DESC': out.sort((a, b) => b._views - a._views); break;
      case 'SCORE_DESC': out.sort((a, b) => b._score - a._score); break;
    }
    return out;
  }

  function render() {
    const filtered = getFilteredItems();
    const promoCount = state.items.filter(p => p._hasPromo).length;
    const flashCount = state.items.filter(p => p.isFlashSale).length;

    $('dp-stats').innerHTML = `
      <span class="dp-pill">Çekilen: <b>${state.items.length}</b> / ${state.totalCount ? state.totalCount.toLocaleString('tr-TR') + '+' : '?'}</span>
      <span class="dp-pill dp-pill-green">Gösterilen: <b>${filtered.length}</b></span>
      <span class="dp-pill dp-pill-red">İndirimli: <b>${promoCount}</b></span>
      ${flashCount ? `<span class="dp-pill">⚡ Flash: <b>${flashCount}</b></span>` : ''}
      <span>Sayfa: ${state.nextPage}${state.totalPages ? '/' + state.totalPages : ''}</span>
    `;

    const grid = $('dp-grid');
    if (!filtered.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:48px 16px;color:#64748b;">
        ${state.items.length ? 'Seçtiğin yerel filtrelere uyan ürün bulunamadı. Daha fazla sayfa tarayabilir veya filtreleri gevşetebilirsin.' : 'Başlamak için yukarıdan "Ara" veya "Fırsat Tara" butonuna tıkla.'}
      </div>`;
      return;
    }

    grid.innerHTML = filtered.map(p => {
      const saved = state.savedIds.has(p.id);
      const condText = CONDITIONS[p.condition] || p.condition || '';
      return `
        <article class="dp-card" data-id="${p.id}">
          <div class="dp-thumb" data-open="${p.id}">
            <img src="${esc(p._thumb)}" alt="${esc(p.title)}" loading="lazy" />
            <div class="dp-badges-tl">
              ${p._discountPct > 0 ? `<span class="dp-badge dp-b-disc">-%${p._discountPct}</span>` : ''}
              ${p.isFlashSale ? `<span class="dp-badge dp-b-flash">⚡ FLASH</span>` : ''}
              ${p.hasCoupon ? `<span class="dp-badge dp-b-coupon">🎟 Kupon</span>` : ''}
              ${p.hasMinPriceBadge ? `<span class="dp-badge dp-b-min">En Düşük</span>` : ''}
              ${p.defected ? `<span class="dp-badge dp-b-defect">Kusurlu</span>` : ''}
              ${p.isBoosted ? `<span class="dp-badge dp-b-boost">Öne Çıkan</span>` : ''}
            </div>
            <button class="dp-save-btn ${saved ? 'saved' : ''}" data-save="${p.id}" title="Yerel favorilere ekle">${saved ? '★' : '☆'}</button>
          </div>
          <div class="dp-card-body">
            <div class="dp-card-brand">${esc(p.brand?.title || 'Markasız')}</div>
            <div class="dp-card-title" data-open="${p.id}" title="${esc(p.title)}">${esc(p.title)}</div>
            <div class="dp-card-price">
              <span class="dp-price-now">${formatTL(p._finalPrice)}</span>
              ${p._discountPct > 0 ? `<span class="dp-price-old">${formatTL(p._basePrice)}</span>` : ''}
              ${p._promoLabel ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
            </div>
            <div class="dp-meta-row">
              <span>${esc(condText)}</span>
              <span style="color:${p._freeShip ? '#0ea578;font-weight:700' : '#94a3b8'}">${p._freeShip ? 'Kargo Bedava' : 'Alıcı Öder'}</span>
            </div>
            <div class="dp-metrics">
              <span title="Beğeni">❤️ ${p._likes}</span>
              <span title="Görüntülenme">👁 ${p._views}</span>
              ${p._baskets ? `<span title="Sepette" style="color:#d97706;font-weight:700;">🛒 ${p._baskets}</span>` : ''}
              ${p._bids ? `<span title="Teklif">💬 ${p._bids}</span>` : ''}
              ${p._score ? `<span title="Satıcı Puanı" style="color:#0ea578;font-weight:700;">⭐ ${p._score}</span>` : ''}
            </div>
            <div class="dp-seller-row">
              <span title="Son aktiflik">${esc(p.owner?.lastActiveDate || '')}</span>
              <a class="dp-card-link" href="${esc(p._url)}" target="_blank" rel="noopener">İlana Git ↗</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function openModal(id) {
    const p = state.items.find(x => x.id === Number(id));
    if (!p) return;
    state.modalItem = p;
    state.modalImgIdx = 0;
    renderModal();
    $('dp-modal-bg').classList.add('open');
  }

  function renderModal() {
    const p = state.modalItem;
    if (!p) return;
    const imgs = (p.images && p.images.length) ? p.images.map(i => i.path) : [p._thumb];
    const activeSrc = imgs[state.modalImgIdx] || imgs[0] || '';
    const condText = CONDITIONS[p.condition] || p.condition || '';
    const colours = (p.colours || []).map(c => c.title).join(', ');

    $('dp-modal').innerHTML = `
      <div class="dp-modal-left">
        <div class="dp-modal-main-img">
          <img src="${esc(activeSrc)}" alt="${esc(p.title)}" />
        </div>
        <div class="dp-modal-thumbs">
          ${imgs.map((src, idx) => `<img src="${esc(src)}" class="${idx === state.modalImgIdx ? 'active' : ''}" data-img-idx="${idx}" />`).join('')}
        </div>
      </div>
      <div class="dp-modal-right">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;">${esc(p.brand?.title || 'Markasız')} · ${esc(p.category?.title || '')}</div>
            <h2 style="margin:4px 0 0;font-size:18px;line-height:1.3;">${esc(p.title)}</h2>
          </div>
          <button id="dp-m-close" class="dp-btn">✕</button>
        </div>

        <div class="dp-card-price" style="margin:4px 0;">
          <span class="dp-price-now" style="font-size:22px;">${formatTL(p._finalPrice)}</span>
          ${p._discountPct > 0 ? `<span class="dp-price-old" style="font-size:15px;">${formatTL(p._basePrice)}</span><span class="dp-badge dp-b-disc">-%${p._discountPct}</span>` : ''}
          ${p._promoLabel ? `<span class="dp-promo-lbl">${esc(p._promoLabel)}</span>` : ''}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:12px;">
          <span class="dp-pill">${esc(condText)}</span>
          <span class="dp-pill">${p._freeShip ? '🚚 Kargo Bedava' : '📦 Alıcı Öder'}</span>
          <span class="dp-pill">${p.allowBidding ? '🤝 Teklife Açık' : '🔒 Teklife Kapalı'}</span>
          ${p.size?.title ? `<span class="dp-pill">📏 ${esc(p.size.title)}</span>` : ''}
          ${colours ? `<span class="dp-pill">🎨 ${esc(colours)}</span>` : ''}
          ${p.defected ? `<span class="dp-pill dp-pill-red">⚠️ Kusurlu</span>` : ''}
        </div>

        <div class="dp-metrics" style="font-size:12.5px;">
          <span>❤️ ${p._likes} beğeni</span>
          <span>👁 ${p._views} görüntülenme</span>
          <span>🛒 ${p._baskets} sepet</span>
          <span>💬 ${p._bids} teklif</span>
        </div>

        <div class="dp-modal-desc">${esc(p.description || 'Açıklama yok.')}</div>

        <div style="font-size:12px;color:#475569;display:flex;flex-direction:column;gap:3px;">
          <div><b>Satıcı:</b> @${esc(p.owner?.nickname || '-')} ${p._score ? `· ⭐ ${p._score}` : ''} ${p.owner?.feedback?.feedbackCount ? `(${p.owner.feedback.feedbackCount} değerlendirme)` : ''}</div>
          <div><b>Son Aktif:</b> ${esc(p.owner?.lastActiveDate || '-')} · <b>Eklenme:</b> ${esc(p.createdDate || '-')} (${esc(p.updatedDateByUser || '')})</div>
        </div>

        <div style="margin-top:auto;display:flex;gap:8px;padding-top:8px;">
          <a href="${esc(p._url)}" target="_blank" rel="noopener" class="dp-btn dp-btn-primary" style="flex:1;text-align:center;text-decoration:none;">Dolap'ta İlanı Aç ↗</a>
          <button id="dp-m-save" class="dp-btn">${state.savedIds.has(p.id) ? '★ Kaydedildi' : '☆ Kaydet'}</button>
        </div>
      </div>
    `;

    $('dp-m-close').onclick = closeModal;
    $('dp-m-save').onclick = () => {
      toggleSave(p.id);
      renderModal();
    };
    $('dp-modal').querySelectorAll('[data-img-idx]').forEach(el => {
      el.onclick = () => {
        state.modalImgIdx = Number(el.dataset.imgIdx);
        renderModal();
      };
    });
  }

  function closeModal() {
    $('dp-modal-bg').classList.remove('open');
    state.modalItem = null;
  }

  function toggleSave(id) {
    const numId = Number(id);
    if (state.savedIds.has(numId)) state.savedIds.delete(numId);
    else state.savedIds.add(numId);
    localStorage.setItem('dp_saved_ids', JSON.stringify([...state.savedIds]));
    render();
  }

  function exportCSV() {
    const rows = getFilteredItems();
    if (!rows.length) return alert('Dışa aktarılacak ürün yok.');
    const header = ['ID', 'Marka', 'Başlık', 'Net Fiyat', 'Eski Fiyat', 'İndirim %', 'Kampanya', 'Durum', 'Kargo', 'Beğeni', 'Sepet', 'Satıcı', 'Link'];
    const csvRows = [header.join(';')];
    for (const p of rows) {
      const vals = [
        p.id, p.brand?.title || '', p.title || '', p._finalPrice, p._basePrice,
        p._discountPct, p._promoLabel, CONDITIONS[p.condition] || p.condition || '',
        p._freeShip ? 'Bedava' : 'Alıcı Öder', p._likes, p._baskets, p.owner?.nickname || '', p._url
      ].map(v => `"${String(v).replace(/"/g, '""')}"`);
      csvRows.push(vals.join(';'));
    }
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dolap-firsatlar-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function syncApiInputs() {
    state.api.text = $('dp-q').value;
    state.api.order = $('dp-api-order').value;
    state.api.categoryId = $('dp-cat').value;
    state.api.condition = $('dp-cond').value;
    state.api.minPrice = $('dp-minp').value.trim();
    state.api.maxPrice = $('dp-maxp').value.trim();
  }

  function syncLocalInputs() {
    state.local.minDiscount = Number($('dp-min-disc').value) || 0;
    state.local.onlyDiscounted = $('dp-f-disc').checked;
    state.local.onlyFlash = $('dp-f-flash').checked;
    state.local.onlyCoupon = $('dp-f-coupon').checked;
    state.local.onlyMinPriceBadge = $('dp-f-minbadge').checked;
    state.local.onlyFreeShip = $('dp-f-ship').checked;
    state.local.onlyBiddable = $('dp-f-bid').checked;
    state.local.hideBoosted = $('dp-f-noboost').checked;
    state.local.hideDefected = $('dp-f-nodefect').checked;
    state.local.onlySaved = $('dp-f-saved').checked;
    state.local.keyword = $('dp-kw').value;
    state.local.exclude = $('dp-ex').value;
    state.local.sort = $('dp-local-sort').value;
    render();
  }

  // Olay Dinleyicileri
  fab.onclick = () => {
    state.open = true;
    root.classList.add('open');
    $('dp-q').value = state.api.text;
    if (!state.items.length) loadPages(3, true); // İlk açılışta hemen 60 ürün çek
  };

  $('dp-close-btn').onclick = () => {
    state.open = false;
    root.classList.remove('open');
  };

  $('dp-search-btn').onclick = () => { syncApiInputs(); loadPages(5, true); };
  $('dp-apply-api').onclick = () => { syncApiInputs(); loadPages(5, true); };
  $('dp-scan5-btn').onclick = () => { syncApiInputs(); loadPages(5, false); };
  $('dp-scan25-btn').onclick = () => {
    syncApiInputs();
    // Fırsat tararken en azından indirimli ürünleri üste al
    if ($('dp-local-sort').value === 'API') {
      $('dp-local-sort').value = 'DISC_DESC';
      state.local.sort = 'DISC_DESC';
    }
    loadPages(25, state.items.length === 0);
  };
  $('dp-stop-btn').onclick = () => { state.stopRequested = true; };
  $('dp-more1').onclick = () => loadPages(1, false);
  $('dp-more5').onclick = () => loadPages(5, false);
  $('dp-more15').onclick = () => loadPages(15, false);
  $('dp-csv-btn').onclick = exportCSV;

  $('dp-q').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { syncApiInputs(); loadPages(5, true); }
  });

  ['dp-min-disc', 'dp-f-disc', 'dp-f-flash', 'dp-f-coupon', 'dp-f-minbadge',
   'dp-f-ship', 'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect', 'dp-f-saved', 'dp-local-sort']
    .forEach(id => $(id).addEventListener('change', syncLocalInputs));

  ['dp-kw', 'dp-ex'].forEach(id => $(id).addEventListener('input', syncLocalInputs));

  $('dp-reset-local').onclick = () => {
    $('dp-min-disc').value = '0';
    ['dp-f-disc', 'dp-f-flash', 'dp-f-coupon', 'dp-f-minbadge', 'dp-f-ship',
     'dp-f-bid', 'dp-f-noboost', 'dp-f-nodefect', 'dp-f-saved'].forEach(id => $(id).checked = false);
    $('dp-kw').value = '';
    $('dp-ex').value = '';
    $('dp-local-sort').value = 'API';
    syncLocalInputs();
  };

  $('dp-grid').addEventListener('click', (e) => {
    const saveEl = e.target.closest('[data-save]');
    if (saveEl) {
      e.stopPropagation();
      toggleSave(saveEl.dataset.save);
      return;
    }
    const openEl = e.target.closest('[data-open]');
    if (openEl) openModal(openEl.dataset.open);
  });

  $('dp-modal-bg').addEventListener('click', (e) => {
    if (e.target === $('dp-modal-bg')) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (!state.open) return;
    if (e.key === 'Escape') {
      if (state.modalItem) closeModal();
      else { state.open = false; root.classList.remove('open'); }
    } else if (state.modalItem && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const len = state.modalItem.images?.length || 1;
      state.modalImgIdx = (state.modalImgIdx + (e.key === 'ArrowRight' ? 1 : -1) + len) % len;
      renderModal();
    }
  });
})();