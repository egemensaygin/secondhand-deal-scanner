(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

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

  function enrichProduct(p) {
    const basePrice = parseTRPrice(p.price);
    const discPrice = p.promotionInfo?.discountedPrice ? parseTRPrice(p.promotionInfo.discountedPrice) : null;
    const hasPriceDrop = discPrice !== null && discPrice > 0 && discPrice < basePrice;
    const finalPrice = hasPriceDrop ? discPrice : basePrice;
    const discountPct = hasPriceDrop ? Math.round(((basePrice - discPrice) / basePrice) * 100) : 0;

    const promoLabel = p.promotionInfo?.discountLabel || '';
    const isMultiBuy = /çok\s*al|az\s*öde|alana|sepette/i.test(promoLabel);
    const isRealDiscount = hasPriceDrop && !isMultiBuy;

    return {
      ...p,
      _basePrice: basePrice,
      _finalPrice: finalPrice,
      _discountPct: discountPct,
      _hasPromo: hasPriceDrop || Boolean(p.hasDiscountBadge),
      _isRealDiscount: isRealDiscount,
      _isMultiBuy: isMultiBuy,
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
      if (f.onlySaved && !savedMap.has(p.id)) return false;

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

  SDS.analyzer = {
    esc,
    parseTRPrice,
    formatTL,
    slugifyTR,
    buildProductUrl,
    enrichProduct,
    filterAndSortItems
  };
})();
