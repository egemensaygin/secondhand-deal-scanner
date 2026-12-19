(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  const SAVED_KEY = 'sds_saved_items_v1';
  const LEGACY_SAVED_KEY = 'dp_saved_ids';
  const BLOCKED_SELLERS_KEY = 'sds_blocked_sellers_v1';
  const SAVED_SEARCHES_KEY = 'sds_saved_searches_v1';

  const trLower = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');

  function loadSavedMap() {
    const map = new Map();
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        Object.entries(raw).forEach(([id, item]) => {
          const numId = Number(id);
          if (Number.isInteger(numId) && numId > 0 && item && typeof item === 'object') {
            map.set(numId, item);
          }
        });
      }
      const legacy = JSON.parse(localStorage.getItem(LEGACY_SAVED_KEY) || '[]');
      if (Array.isArray(legacy) && legacy.length) {
        let changed = false;
        legacy.forEach((id) => {
          const numId = Number(id);
          if (Number.isInteger(numId) && numId > 0 && !map.has(numId)) {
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
        const numId = Number(key);
        if (Number.isInteger(numId) && numId > 0 && val && typeof val === 'object') {
          obj[String(numId)] = val;
        }
      });
      localStorage.setItem(SAVED_KEY, JSON.stringify(obj));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.name || 'STORAGE_ERROR' };
    }
  }

  function compactItemForArchive(p, prevSaved) {
    const desc = String(p.description || '');
    const initialPrice = prevSaved?._initialSavedPrice || prevSaved?._finalPrice || p._finalPrice || 0;
    const droppedFrom = (initialPrice > (p._finalPrice || 0)) ? initialPrice : (p._priceDroppedFrom || 0);

    return {
      id: p.id,
      title: p.title || '',
      description: desc.length > 600 ? desc.slice(0, 600) + '…' : desc,
      brand: p.brand ? { title: p.brand.title } : null,
      owner: p.owner ? {
        nickname: p.owner.nickname,
        lastActiveDate: p.owner.lastActiveDate || '',
        vacationMode: Boolean(p.owner.vacationMode),
        feedback: p.owner.feedback ? { feedbackCount: p.owner.feedback.feedbackCount || 0 } : null
      } : null,
      price: p.price,
      _basePrice: p._basePrice || 0,
      _finalPrice: p._finalPrice || 0,
      _initialSavedPrice: initialPrice,
      _priceDroppedFrom: droppedFrom,
      _discountPct: p._discountPct || 0,
      _hasPromo: Boolean(p._hasPromo),
      _isRealDiscount: Boolean(p._isRealDiscount),
      _isMultiBuy: Boolean(p._isMultiBuy),
      _isSuspicious: Boolean(p._isSuspicious),
      _isInactiveSeller: Boolean(p._isInactiveSeller),
      _isVacation: Boolean(p._isVacation),
      _isSuperSeller: Boolean(p._isSuperSeller),
      _hasVideo: Boolean(p._hasVideo),
      _isOriginal: Boolean(p._isOriginal),
      _hasFastShip: Boolean(p._hasFastShip),
      _hasApprovedBid: Boolean(p._hasApprovedBid),
      _dealScore: p._dealScore || 0,
      _belowMedianPct: p._belowMedianPct || 0,
      _lastActive: p._lastActive || '',
      _colors: Array.isArray(p._colors) ? p._colors : [],
      _promoLabel: p._promoLabel || '',
      _url: p._url || '',
      _thumb: p._thumb || '',
      _freeShip: Boolean(p._freeShip),
      _views: p._views || 0,
      _bids: p._bids || 0,
      _baskets: p._baskets || 0,
      _likes: p._likes || 0,
      _score: p._score || 0,
      images: Array.isArray(p.images) ? p.images.slice(0, 5).map(img => ({ path: img?.path || '' })) : [],
      condition: p.condition || '',
      size: p.size ? { title: p.size.title } : null,
      color: p.color ? { title: p.color.title } : null,
      createdDate: p.createdDate || '',
      isFlashSale: Boolean(p.isFlashSale),
      hasCoupon: Boolean(p.hasCoupon),
      hasMinPriceBadge: Boolean(p.hasMinPriceBadge),
      allowBidding: Boolean(p.allowBidding),
      isBoosted: Boolean(p.isBoosted),
      defected: Boolean(p.defected),
      _savedAt: prevSaved?._savedAt || Date.now()
    };
  }

  function loadBlockedSellers() {
    try {
      const arr = JSON.parse(localStorage.getItem(BLOCKED_SELLERS_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr.map(s => trLower(s).trim()).filter(Boolean) : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveBlockedSellers(set) {
    try {
      localStorage.setItem(BLOCKED_SELLERS_KEY, JSON.stringify([...set]));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.name || 'STORAGE_ERROR' };
    }
  }

  function loadSavedSearches() {
    try {
      const arr = JSON.parse(localStorage.getItem(SAVED_SEARCHES_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(x => x && typeof x.name === 'string') : [];
    } catch (_) {
      return [];
    }
  }

  function saveSavedSearches(list) {
    try {
      localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(list));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.name || 'STORAGE_ERROR' };
    }
  }

  function exportBackup() {
    const savedObj = {};
    loadSavedMap().forEach((v, k) => { savedObj[String(k)] = v; });
    return JSON.stringify({
      version: 2,
      exportedAt: new Date().toISOString(),
      savedItems: savedObj,
      blockedSellers: [...loadBlockedSellers()],
      savedSearches: loadSavedSearches()
    }, null, 2);
  }

  function importBackup(jsonText) {
    const data = JSON.parse(jsonText);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Geçersiz yedek dosyası formatı.');
    }
    const hasKnownSection =
      (data.savedItems && typeof data.savedItems === 'object') ||
      Array.isArray(data.blockedSellers) ||
      Array.isArray(data.savedSearches);
    if (!hasKnownSection) {
      throw new Error('Yedek dosyasında tanınan veri bölümü bulunamadı.');
    }

    if (data.savedItems && typeof data.savedItems === 'object' && !Array.isArray(data.savedItems)) {
      const map = loadSavedMap();
      Object.entries(data.savedItems).forEach(([k, v]) => {
        const numId = Number(v?.id ?? k);
        if (Number.isInteger(numId) && numId > 0 && v && typeof v === 'object') {
          map.set(numId, { ...v, id: numId });
        }
      });
      const res = saveSavedMap(map);
      if (!res.ok) throw new Error('Tarayıcı depolama alanı dolu (QuotaExceeded).');
    }

    if (Array.isArray(data.blockedSellers)) {
      const merged = loadBlockedSellers();
      data.blockedSellers.forEach(s => {
        const clean = trLower(s).trim();
        if (clean) merged.add(clean);
      });
      saveBlockedSellers(merged);
    }

    if (Array.isArray(data.savedSearches)) {
      const valid = data.savedSearches.filter(s => s && typeof s.name === 'string' && s.name.trim());
      saveSavedSearches(valid);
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
