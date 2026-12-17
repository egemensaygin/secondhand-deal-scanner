(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const SAVED_KEY = 'sds_saved_items_v1';
  const LEGACY_SAVED_KEY = 'dp_saved_ids';
  const BLOCKED_SELLERS_KEY = 'sds_blocked_sellers_v1';
  const SAVED_SEARCHES_KEY = 'sds_saved_searches_v1';

  function loadSavedMap() {
    const map = new Map();
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        Object.entries(raw).forEach(([id, item]) => {
          map.set(Number(id), item);
        });
      }
      // Migrate legacy ID-only list if present
      const legacy = JSON.parse(localStorage.getItem(LEGACY_SAVED_KEY) || '[]');
      if (Array.isArray(legacy) && legacy.length) {
        let changed = false;
        legacy.forEach((id) => {
          const numId = Number(id);
          if (numId && !map.has(numId)) {
            map.set(numId, { id: numId, _archivedOnly: true });
            changed = true;
          }
        });
        if (changed) saveSavedMap(map);
      }
    } catch (_) {
      // Ignore corrupted storage
    }
    return map;
  }

  function saveSavedMap(map) {
    try {
      const obj = {};
      map.forEach((val, key) => {
        obj[String(key)] = val;
      });
      localStorage.setItem(SAVED_KEY, JSON.stringify(obj));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function compactItemForArchive(p) {
    return {
      id: p.id,
      title: p.title || '',
      description: p.description || '',
      brand: p.brand ? { title: p.brand.title } : null,
      owner: p.owner ? { nickname: p.owner.nickname, lastActiveDate: p.owner.lastActiveDate || '', feedback: p.owner.feedback || null } : null,
      price: p.price,
      _basePrice: p._basePrice,
      _finalPrice: p._finalPrice,
      _discountPct: p._discountPct,
      _hasPromo: p._hasPromo,
      _isRealDiscount: p._isRealDiscount,
      _isMultiBuy: p._isMultiBuy,
      _isInactiveSeller: Boolean(p._isInactiveSeller),
      _lastActive: p._lastActive || '',
      _colors: Array.isArray(p._colors) ? p._colors : [],
      _promoLabel: p._promoLabel,
      _url: p._url,
      _thumb: p._thumb,
      _freeShip: p._freeShip,
      _views: p._views,
      _bids: p._bids,
      _baskets: p._baskets,
      _likes: p._likes,
      _score: p._score,
      images: p.images ? p.images.slice(0, 5) : [],
      condition: p.condition,
      size: p.size,
      color: p.color,
      createdDate: p.createdDate || '',
      isFlashSale: Boolean(p.isFlashSale),
      hasCoupon: Boolean(p.hasCoupon),
      hasMinPriceBadge: Boolean(p.hasMinPriceBadge),
      allowBidding: Boolean(p.allowBidding),
      isBoosted: Boolean(p.isBoosted),
      defected: Boolean(p.defected),
      _savedAt: Date.now()
    };
  }

  function loadBlockedSellers() {
    try {
      const arr = JSON.parse(localStorage.getItem(BLOCKED_SELLERS_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr.map(s => String(s).toLowerCase()) : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveBlockedSellers(set) {
    try {
      localStorage.setItem(BLOCKED_SELLERS_KEY, JSON.stringify([...set]));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function loadSavedSearches() {
    try {
      const arr = JSON.parse(localStorage.getItem(SAVED_SEARCHES_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveSavedSearches(list) {
    try {
      localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(list));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function exportBackup() {
    const savedObj = {};
    loadSavedMap().forEach((v, k) => { savedObj[String(k)] = v; });
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      savedItems: savedObj,
      blockedSellers: [...loadBlockedSellers()],
      savedSearches: loadSavedSearches()
    }, null, 2);
  }

  function importBackup(jsonText) {
    const data = JSON.parse(jsonText);
    if (!data || typeof data !== 'object') throw new Error('Geçersiz yedek dosyası.');
    if (data.savedItems && typeof data.savedItems === 'object') {
      const map = new Map();
      Object.entries(data.savedItems).forEach(([k, v]) => map.set(Number(k), v));
      saveSavedMap(map);
    }
    if (Array.isArray(data.blockedSellers)) {
      saveBlockedSellers(new Set(data.blockedSellers.map(s => String(s).toLowerCase())));
    }
    if (Array.isArray(data.savedSearches)) {
      saveSavedSearches(data.savedSearches);
    }
  }

  SDS.storage = {
    loadSavedMap,
    saveSavedMap,
    compactItemForArchive,
    loadBlockedSellers,
    saveBlockedSellers,
    loadSavedSearches,
    saveSavedSearches,
    exportBackup,
    importBackup
  };
})();
