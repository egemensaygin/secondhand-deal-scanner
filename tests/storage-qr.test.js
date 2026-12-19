const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createMockLocalStorage(initial = {}, throwOnSet = false) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      if (throwOnSet) {
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      }
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    _dump() {
      return Object.fromEntries(store.entries());
    }
  };
}

function loadModules(localStorageMock) {
  const context = {
    window: {},
    localStorage: localStorageMock || createMockLocalStorage(),
    TextEncoder
  };
  vm.createContext(context);
  for (const file of ['analyzer.js', 'storage.js', 'qrcode.js']) {
    const code = fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');
    vm.runInContext(code, context);
  }
  return context.window.__SDS;
}

test('compactItemForArchive preserves quality flags, tracks initial price, and truncates long description', () => {
  const { analyzer, storage } = loadModules();
  const longDesc = 'A'.repeat(750);
  const enriched = analyzer.enrichProduct({
    id: 101,
    title: 'Deri Ceket',
    description: longDesc,
    price: 1800,
    isSuperSeller: true,
    hasVideo: true,
    originalityVerified: true,
    hasApprovedBid: true,
    sellerBadges: [{ name: '24 Saatte Kargo', type: 'ORDER_TO_CARGO' }],
    colours: [{ title: 'Kahverengi' }],
    owner: { nickname: 'Derici', lastActiveDate: '1 saat önce', vacationMode: false }
  });

  const archived1 = storage.compactItemForArchive(enriched);
  assert.equal(archived1._isSuperSeller, true);
  assert.equal(archived1._hasVideo, true);
  assert.equal(archived1._isOriginal, true);
  assert.equal(archived1._hasFastShip, true);
  assert.equal(archived1._hasApprovedBid, true);
  assert.equal(archived1._initialSavedPrice, 1800);
  assert.equal(archived1._priceDroppedFrom, 0);
  assert.ok(archived1.description.length <= 601);

  // Price drops later to 1450
  const droppedLive = { ...enriched, _finalPrice: 1450 };
  const archived2 = storage.compactItemForArchive(droppedLive, archived1);
  assert.equal(archived2._initialSavedPrice, 1800);
  assert.equal(archived2._priceDroppedFrom, 1800);
  assert.equal(archived2._finalPrice, 1450);
});

test('storage migrates legacy dp_saved_ids and reports QuotaExceededError cleanly', () => {
  const ls = createMockLocalStorage({
    dp_saved_ids: JSON.stringify([555, '777', 'invalid', -4])
  });
  const { storage } = loadModules(ls);
  const map = storage.loadSavedMap();
  assert.equal(map.has(555), true);
  assert.equal(map.has(777), true);
  assert.equal(map.size, 2);

  const fullLs = createMockLocalStorage({}, true);
  const { storage: fullStorage } = loadModules(fullLs);
  const res = fullStorage.saveSavedMap(map);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'QuotaExceededError');
});

test('importBackup validates schema, skips NaN keys, and merges Turkish seller names', () => {
  const ls = createMockLocalStorage();
  const { storage } = loadModules(ls);

  assert.throws(() => storage.importBackup('[]'), /Geçersiz/);
  assert.throws(() => storage.importBackup('{"foo":1}'), /bulunamadı/);

  storage.importBackup(JSON.stringify({
    savedItems: {
      '888': { id: 888, title: 'Kaliteli Kazak', _finalPrice: 400 },
      'not_a_number': { title: 'Bozuk' }
    },
    blockedSellers: ['İSTENMEYEN_SATICI', '  ikinciSatici  '],
    savedSearches: [{ name: 'Keten Gömlek', api: { q: 'keten' } }, { invalid: true }]
  }));

  const saved = storage.loadSavedMap();
  assert.equal(saved.size, 1);
  assert.equal(saved.get(888).title, 'Kaliteli Kazak');

  const blocked = storage.loadBlockedSellers();
  assert.equal(blocked.has('istenmeyen_satıcı'), true);
  assert.equal(blocked.has('ikincisatici'), true);

  const searches = storage.loadSavedSearches();
  assert.equal(searches.length, 1);
  assert.equal(searches[0].name, 'Keten Gömlek');
});

test('qrcode encodes V1 through V6 (2-block interleaved) with 4-module quiet zone SVG', () => {
  const { qrcode } = loadModules();

  const v1Mat = qrcode.encode('dolap.com');
  assert.ok(v1Mat);
  assert.equal(v1Mat.length, 21); // V1: 21x21

  const shortMat = qrcode.encode('https://dolap.com/urun/test-1');
  assert.ok(shortMat);
  assert.equal(shortMat.length, 25); // V2: 25x25

  // 120-byte URL forces Version 6 (41x41, 2 interleaved RS blocks)
  const v6Url = 'https://dolap.com/urun/' + 'uzun-marka-ve-urun-basligi-detayli-aciklama-'.repeat(2) + '987654321';
  assert.ok(Buffer.byteLength(v6Url, 'utf8') > 108 && Buffer.byteLength(v6Url, 'utf8') <= 134);
  const v6Mat = qrcode.encode(v6Url);
  assert.ok(v6Mat);
  assert.equal(v6Mat.length, 41);

  const svg = qrcode.toSVG(v6Url, 108);
  assert.ok(svg.includes('viewBox="-4 -4 49 49"'));
  assert.ok(svg.includes('fill="#111827"'));

  // >134 bytes cleanly returns null / empty string without throwing
  const hugeUrl = 'https://dolap.com/urun/' + 'x'.repeat(200);
  assert.equal(qrcode.encode(hugeUrl), null);
  assert.equal(qrcode.toSVG(hugeUrl), '');
});
