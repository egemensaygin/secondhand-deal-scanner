(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const trLower = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');

  function parseTRPrice(val) {
    if (typeof val === 'number') return Number.isFinite(val) && val > 0 ? val : 0;
    if (!val) return 0;
    const raw = String(val).trim();
    if (/^-/.test(raw)) return 0;
    const s = raw.replace(/[^\d.,]/g, '');
    if (!s) return 0;

    const hasComma = s.includes(',');
    const hasDot = s.includes('.');

    let normalized = s;
    if (hasComma && hasDot) {
      // Last separator determines decimal mark: "1.250,50" (TR) vs "1,250.50" (US)
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        normalized = s.replace(/\./g, '').replace(',', '.');
      } else {
        normalized = s.replace(/,/g, '');
      }
    } else if (hasComma) {
      if (/^\d+,\d{1,2}$/.test(s)) {
        normalized = s.replace(',', '.');
      } else {
        normalized = s.replace(/,/g, '');
      }
    } else if (hasDot) {
      if (/^\d+\.\d{1,2}$/.test(s)) {
        normalized = s;
      } else if (/^\d+(?:\.\d{3})+\.\d{1,2}$/.test(s)) {
        const lastDot = s.lastIndexOf('.');
        normalized = s.slice(0, lastDot).replace(/\./g, '') + '.' + s.slice(lastDot + 1);
      } else {
        normalized = s.replace(/\./g, '');
      }
    }

    const n = parseFloat(normalized);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function formatTL(num) {
    return new Intl.NumberFormat('tr-TR').format(Math.round(Number(num) || 0)) + ' TL';
  }

  function slugifyTR(str) {
    const map = { 'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'İ': 'i', 'I': 'i', 'ö': 'o', 'Ö': 'o', 'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u' };
    return String(str || '')
      .replace(/[çÇğĞıİIöÖşŞüÜ]/g, ch => map[ch] || ch)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function buildProductUrl(p) {
    const parts = [];
    const brand = (p.brand?.title || '').trim();
    if (brand && !/^di[gğ]er$/i.test(trLower(brand))) parts.push(slugifyTR(brand));
    parts.push(slugifyTR(p.title || 'urun'));
    if (p.owner?.nickname) parts.push(slugifyTR(p.owner.nickname));
    parts.push(String(p.id));
    return `https://dolap.com/urun/${parts.filter(Boolean).join('-')}`;
  }

  function extractColorNames(p) {
    const names = [];
    if (Array.isArray(p?.colours)) {
      p.colours.forEach(c => {
        const t = c?.title?.trim();
        if (t && !names.includes(t)) names.push(t);
      });
    }
    const single = p?.color?.title?.trim();
    if (single && !names.includes(single)) names.push(single);
    return names;
  }

  const INACTIVE_YEAR_RE = /(?:^|[^\p{L}\p{N}])(y[ıi]l|years?)(?=$|[^\p{L}\p{N}])/u;
  const INACTIVE_MONTH_RE = /(?:^|[^\p{L}\p{N}])(ay|months?)(?=$|[^\p{L}\p{N}])/u;
  const INACTIVE_DAYS_RE = /(\d+)\s*(g[üu]n|days?)(?=$|[^\p{L}\p{N}])/u;

  function isInactiveSellerText(lastActive) {
    if (!lastActive) return false;
    const s = trLower(lastActive);
    if (INACTIVE_YEAR_RE.test(s)) return true;
    if (INACTIVE_MONTH_RE.test(s)) return true;
    const daysMatch = s.match(INACTIVE_DAYS_RE);
    if (daysMatch && Number(daysMatch[1]) >= 30) return true;
    return false;
  }

  const MULTIBUY_RE = /çok\s*al|az\s*öde|\d+\s*al\s*\d+\s*öde|alana|sepette/u;
  const SUSPICIOUS_RE = /(?:^|[^\p{L}\p{N}])((?:whatsapp|whatsap|watsap)\p{L}*|wp\s*[:\-]?\s*0?5\d{2}|05\d{2}[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}|[iı]ban|havale|eft|kap[ıi]da\s*[öo]deme|elden\s*tesl[iı]m|dm\s*(?:at\p{L}*|den|yaz\p{L}*)|[iı]nstagram\p{L}*)(?=$|[^\p{L}\p{N}])/u;
  const FAST_SHIP_RE = /24|h[ıi]zl[ıi]|order_to_cargo/u;

  function buildSearchHay(p) {
    return trLower(`${p.title || ''} ${p.description || ''} ${p.brand?.title || ''}`);
  }

  function enrichProduct(p) {
    const basePrice = parseTRPrice(p.price);
    const discPrice = p.promotionInfo?.discountedPrice ? parseTRPrice(p.promotionInfo.discountedPrice) : null;
    const hasPriceDrop = discPrice !== null && discPrice > 0 && discPrice < basePrice;
    const finalPrice = hasPriceDrop ? discPrice : basePrice;
    const discountPct = hasPriceDrop ? Math.round(((basePrice - discPrice) / basePrice) * 100) : 0;

    const promoLabel = p.promotionInfo?.discountLabel || '';
    const promoLower = trLower(promoLabel);
    const isMultiBuy = MULTIBUY_RE.test(promoLower);
    const isRealDiscount = hasPriceDrop && !isMultiBuy;

    const textLower = trLower(`${p.title || ''} ${p.description || ''}`);
    const isSuspicious = SUSPICIOUS_RE.test(textLower);

    const lastActive = p.owner?.lastActiveDate || '';
    const colors = extractColorNames(p);
    const sellerBadges = Array.isArray(p.sellerBadges) ? p.sellerBadges : [];
    const hasFastShip = sellerBadges.some(b => FAST_SHIP_RE.test(trLower(`${b?.name || ''} ${b?.type || ''}`)));

    return {
      ...p,
      _basePrice: basePrice,
      _finalPrice: finalPrice,
      _discountPct: discountPct,
      _hasPromo: hasPriceDrop || Boolean(p.hasDiscountBadge),
      _isRealDiscount: isRealDiscount,
      _isMultiBuy: isMultiBuy,
      _isSuspicious: isSuspicious,
      _isInactiveSeller: isInactiveSellerText(lastActive),
      _isVacation: Boolean(p.owner?.vacationMode),
      _isSuperSeller: Boolean(p.isSuperSeller),
      _hasVideo: Boolean(p.hasVideo),
      _isOriginal: Boolean(p.originalityVerified),
      _hasFastShip: hasFastShip,
      _hasApprovedBid: Boolean(p.hasApprovedBid),
      _lastActive: lastActive,
      _colors: colors,
      _searchHay: buildSearchHay(p),
      _dealScore: 0,
      _belowMedianPct: 0,
      _promoLabel: promoLabel,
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

  const MIN_DEAL_PRICE_TL = 15;

  function effectiveSingleUnitPrice(p) {
    if (!p) return 0;
    return p._isMultiBuy && p._basePrice > 0 ? p._basePrice : (p._finalPrice || 0);
  }

  function calcMedian(sorted) {
    if (!sorted.length) return 0;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function extractCategoryKey(p) {
    if (p?.category?.id) return `cat:${p.category.id}`;
    if (p?.category?.title) return `cat:${trLower(p.category.title).trim()}`;
    if (Array.isArray(p?.categories) && p.categories.length) {
      const leaf = p.categories[p.categories.length - 1];
      if (leaf?.id) return `cat:${leaf.id}`;
      if (leaf?.title) return `cat:${trLower(leaf.title).trim()}`;
    }
    return '';
  }

  function computeDealScores(items) {
    const valid = items.filter(p => !p.defected && !p._isSuspicious && effectiveSingleUnitPrice(p) >= MIN_DEAL_PRICE_TL);
    if (valid.length < 4) {
      items.forEach(p => { p._dealScore = 0; p._belowMedianPct = 0; });
      return 0;
    }

    const globalPrices = valid.map(effectiveSingleUnitPrice).sort((a, b) => a - b);
    const globalMedian = calcMedian(globalPrices);

    // Group by leaf category when category data exists so mixed homepage feeds
    // (e.g. books + iPhones) never compare a book against an iPhone median.
    const byCategory = new Map();
    let categorizedCount = 0;
    valid.forEach(p => {
      const key = extractCategoryKey(p);
      if (!key) return;
      categorizedCount++;
      if (!byCategory.has(key)) byCategory.set(key, []);
      byCategory.get(key).push(effectiveSingleUnitPrice(p));
    });

    const isHeterogeneousFeed = byCategory.size >= 4 && categorizedCount >= Math.ceil(valid.length * 0.5);
    const categoryMedians = new Map();
    byCategory.forEach((arr, key) => {
      if (arr.length >= 4) {
        arr.sort((a, b) => a - b);
        categoryMedians.set(key, calcMedian(arr));
      }
    });

    items.forEach(p => {
      const unitPrice = effectiveSingleUnitPrice(p);
      const catKey = extractCategoryKey(p);
      let refMedian = globalMedian;
      if (catKey && categoryMedians.has(catKey)) {
        refMedian = categoryMedians.get(catKey);
      } else if (isHeterogeneousFeed) {
        // Mixed multi-category feed without at least 4 peers in the same category: skip false badge
        refMedian = 0;
      }

      if (
        refMedian > 0 &&
        unitPrice >= MIN_DEAL_PRICE_TL &&
        unitPrice < refMedian &&
        !p.defected &&
        !p._isSuspicious
      ) {
        const belowPct = Math.round(((refMedian - unitPrice) / refMedian) * 100);
        p._belowMedianPct = belowPct;
        p._dealScore = belowPct + (p._isRealDiscount ? 15 : 0) + (p._freeShip ? 5 : 0);
      } else {
        p._belowMedianPct = 0;
        p._dealScore = 0;
      }
    });

    return globalMedian;
  }

  function extractFacets(items) {
    const brands = new Map();
    const colors = new Map();
    const sizes = new Map();

    items.forEach(p => {
      const b = p.brand?.title?.trim();
      if (b) brands.set(b, (brands.get(b) || 0) + 1);
      const itemColors = Array.isArray(p._colors) && p._colors.length ? p._colors : extractColorNames(p);
      itemColors.forEach(c => colors.set(c, (colors.get(c) || 0) + 1));
      const s = p.size?.title?.trim();
      if (s) sizes.set(s, (sizes.get(s) || 0) + 1);
    });

    const sortEntries = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
    return {
      brands: sortEntries(brands),
      colors: sortEntries(colors),
      sizes: sortEntries(sizes)
    };
  }

  function parseKeywordOrGroups(rawKeyword) {
    const trimmed = trLower(rawKeyword).trim();
    if (!trimmed) return [];
    // Support '|' for OR groups, while spaces and commas require all tokens (AND)
    return trimmed
      .split('|')
      .map(group => group.split(/[\s,]+/).map(t => t.trim()).filter(Boolean))
      .filter(tokens => tokens.length > 0);
  }

  function resolveSavedSource(items, savedMap) {
    const liveById = new Map();
    items.forEach(p => liveById.set(p.id, p));
    const merged = [];
    savedMap.forEach((archived) => {
      if (!archived || archived._archivedOnly) return;
      const live = liveById.get(archived.id);
      if (live) {
        const baseline = archived._initialSavedPrice || archived._finalPrice;
        if (baseline && live._finalPrice < baseline && !live._priceDroppedFrom) {
          live._priceDroppedFrom = baseline;
        }
        merged.push(live);
      } else {
        merged.push(archived);
      }
    });
    return merged;
  }

  function filterAndSortItems(items, f, savedMap, blockedSellers) {
    const kwGroups = parseKeywordOrGroups(f.keyword || '');
    const exList = String(f.exclude || '').split(',').map(s => trLower(s).trim()).filter(Boolean);

    const source = f.onlySaved
      ? resolveSavedSource(items, savedMap)
      : items;

    const out = source.filter(p => {
      if (blockedSellers && p.owner?.nickname && blockedSellers.has(trLower(p.owner.nickname))) {
        return false;
      }
      if (f.minDiscount > 0 && (p._discountPct || 0) < f.minDiscount) return false;
      if (f.onlyDiscounted && !p._hasPromo) return false;
      if (f.onlyRealDiscount && !p._isRealDiscount) return false;
      if (f.onlyFlash && !p.isFlashSale) return false;
      if (f.onlyCoupon && !p.hasCoupon) return false;
      if (f.onlyMinPriceBadge && !p.hasMinPriceBadge) return false;
      if (f.onlyFreeShip && !p._freeShip) return false;
      if (f.onlyBiddable && !p.allowBidding) return false;
      if (f.hideBoosted && p.isBoosted) return false;
      if (f.hideDefected && p.defected) return false;
      if (f.hideSuspicious && p._isSuspicious) return false;
      if (f.hideInactive && (p._isInactiveSeller || p._isVacation)) return false;
      if (f.onlyTrustedSeller && !p._isSuperSeller && !p._hasFastShip) return false;
      if (f.onlyVerifiedOrVideo && !p._hasVideo && !p._isOriginal) return false;
      if (f.onlySaved && !savedMap.has(p.id)) return false;
      if (f.brand && (p.brand?.title?.trim() || '') !== f.brand) return false;
      if (f.color) {
        const itemColors = Array.isArray(p._colors) && p._colors.length ? p._colors : extractColorNames(p);
        if (!itemColors.includes(f.color)) return false;
      }
      if (f.size && (p.size?.title?.trim() || '') !== f.size) return false;

      if (kwGroups.length || exList.length) {
        const hay = p._searchHay || buildSearchHay(p);
        if (kwGroups.length && !kwGroups.some(tokens => tokens.every(tok => hay.includes(tok)))) {
          return false;
        }
        if (exList.some(ex => hay.includes(ex))) return false;
      }
      return true;
    });

    switch (f.sort) {
      case 'DEAL_DESC': out.sort((a, b) => ((b._dealScore || 0) - (a._dealScore || 0)) || ((a._finalPrice || 0) - (b._finalPrice || 0))); break;
      case 'DISC_DESC': out.sort((a, b) => ((b._discountPct || 0) - (a._discountPct || 0)) || ((a._finalPrice || 0) - (b._finalPrice || 0))); break;
      case 'PRICE_ASC': out.sort((a, b) => (a._finalPrice || 0) - (b._finalPrice || 0)); break;
      case 'PRICE_DESC': out.sort((a, b) => (b._finalPrice || 0) - (a._finalPrice || 0)); break;
      case 'LIKES_DESC': out.sort((a, b) => (b._likes || 0) - (a._likes || 0)); break;
      case 'BASKET_DESC': out.sort((a, b) => (b._baskets || 0) - (a._baskets || 0)); break;
      case 'VIEWS_DESC': out.sort((a, b) => (b._views || 0) - (a._views || 0)); break;
      case 'SCORE_DESC': out.sort((a, b) => (b._score || 0) - (a._score || 0)); break;
    }
    return out;
  }

  function isNewerVersion(current, remote) {
    if (!current || !remote) return false;
    const parse = (v) => String(v).trim().replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const cur = parse(current);
    const rem = parse(remote);
    const len = Math.max(cur.length, rem.length);
    for (let i = 0; i < len; i++) {
      const a = cur[i] || 0;
      const b = rem[i] || 0;
      if (b > a) return true;
      if (b < a) return false;
    }
    return false;
  }

  SDS.analyzer = {
    esc,
    trLower,
    parseTRPrice,
    formatTL,
    slugifyTR,
    buildProductUrl,
    enrichProduct,
    computeDealScores,
    extractFacets,
    filterAndSortItems,
    isNewerVersion
  };
})();
