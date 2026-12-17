(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function parseTRPrice(val) {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const s = String(val).replace(/[^\d.,]/g, '');
    if (!s) return 0;
    // Handle dot-decimal format like "499.90" when no comma is present
    if (!s.includes(',') && /^\d+\.\d{1,2}$/.test(s)) {
      const n = parseFloat(s);
      return Number.isFinite(n) ? n : 0;
    }
    const n = parseFloat(s.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }

  function formatTL(num) {
    return new Intl.NumberFormat('tr-TR').format(Math.round(num)) + ' TL';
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
    const brand = p.brand?.title || '';
    if (brand && !/^di[gğ]er$/i.test(brand.trim())) parts.push(slugifyTR(brand));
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

  function isInactiveSellerText(lastActive) {
    if (!lastActive) return false;
    const s = String(lastActive).toLocaleLowerCase('tr-TR');
    if (/\b(y[ıi]l|years?)\b/.test(s)) return true;
    if (/\b(ay|months?)\b/.test(s)) return true;
    const daysMatch = s.match(/(\d+)\s*(g[üu]n|days?)\b/);
    if (daysMatch && Number(daysMatch[1]) >= 30) return true;
    return false;
  }

  function enrichProduct(p) {
    const basePrice = parseTRPrice(p.price);
    const discPrice = p.promotionInfo?.discountedPrice ? parseTRPrice(p.promotionInfo.discountedPrice) : null;
    const hasPriceDrop = discPrice !== null && discPrice > 0 && discPrice < basePrice;
    const finalPrice = hasPriceDrop ? discPrice : basePrice;
    const discountPct = hasPriceDrop ? Math.round(((basePrice - discPrice) / basePrice) * 100) : 0;

    const promoLabel = p.promotionInfo?.discountLabel || '';
    const isMultiBuy = /çok\s*al|az\s*öde|alana|sepette/i.test(promoLabel);
    const isRealDiscount = hasPriceDrop && !isMultiBuy;

    const textBlob = `${p.title || ''} ${p.description || ''}`;
    const isSuspicious = /\b(whatsapp|whatsap|watsap|wp\s*[:\-]?\s*0?5\d{2}|05\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}|iban|havale|eft|kap[ıi]da\s*[öo]deme|elden\s*teslim|dm\s*(at|den|yaz)|instagram)\b/i.test(textBlob);

    const lastActive = p.owner?.lastActiveDate || '';
    const colors = extractColorNames(p);
    const sellerBadges = Array.isArray(p.sellerBadges) ? p.sellerBadges : [];
    const hasFastShip = sellerBadges.some(b => /24|h[ıi]zl[ıi]|ORDER_TO_CARGO/i.test(`${b?.name || ''} ${b?.type || ''}`));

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

  function computeDealScores(items) {
    const prices = items
      .filter(p => p._finalPrice > 0 && !p.defected && !p._isSuspicious)
      .map(p => p._finalPrice)
      .sort((a, b) => a - b);

    if (prices.length < 4) {
      items.forEach(p => { p._dealScore = 0; p._belowMedianPct = 0; });
      return 0;
    }

    const mid = Math.floor(prices.length / 2);
    const median = prices.length % 2 !== 0 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;

    items.forEach(p => {
      if (median > 0 && p._finalPrice > 0 && p._finalPrice < median && !p.defected && !p._isSuspicious) {
        const belowPct = Math.round(((median - p._finalPrice) / median) * 100);
        p._belowMedianPct = belowPct;
        p._dealScore = belowPct + (p._isRealDiscount ? 15 : 0) + (p._freeShip ? 5 : 0);
      } else {
        p._belowMedianPct = 0;
        p._dealScore = 0;
      }
    });

    return median;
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

  function filterAndSortItems(items, f, savedMap, blockedSellers) {
    const kw = f.keyword.trim().toLocaleLowerCase('tr-TR');
    const exList = f.exclude.split(',').map(s => s.trim().toLocaleLowerCase('tr-TR')).filter(Boolean);

    const source = f.onlySaved
      ? Array.from(savedMap.values()).filter(p => !p._archivedOnly)
      : items;

    const out = source.filter(p => {
      if (blockedSellers && p.owner?.nickname && blockedSellers.has(p.owner.nickname.toLowerCase())) {
        return false;
      }
      if (f.minDiscount > 0 && p._discountPct < f.minDiscount) return false;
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

      if (kw || exList.length) {
        const hay = `${p.title || ''} ${p.description || ''} ${p.brand?.title || ''}`.toLocaleLowerCase('tr-TR');
        if (kw && !hay.includes(kw)) return false;
        if (exList.some(ex => hay.includes(ex))) return false;
      }
      return true;
    });

    switch (f.sort) {
      case 'DEAL_DESC': out.sort((a, b) => b._dealScore - a._dealScore || a._finalPrice - b._finalPrice); break;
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
