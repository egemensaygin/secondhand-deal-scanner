const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAnalyzer() {
  const context = { window: {} };
  vm.createContext(context);
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'analyzer.js'), 'utf8');
  vm.runInContext(code, context);
  return context.window.__SDS.analyzer;
}

const analyzer = loadAnalyzer();

test('parseTRPrice parses Turkish, US, multi-dot, and invalid formatted prices', () => {
  assert.equal(analyzer.parseTRPrice('1.250,50 TL'), 1250.5);
  assert.equal(analyzer.parseTRPrice('1,250.50'), 1250.5);
  assert.equal(analyzer.parseTRPrice('1.250.00'), 1250);
  assert.equal(analyzer.parseTRPrice('499 TL'), 499);
  assert.equal(analyzer.parseTRPrice('499.90'), 499.9);
  assert.equal(analyzer.parseTRPrice('1.250'), 1250);
  assert.equal(analyzer.parseTRPrice(350), 350);
  assert.equal(analyzer.parseTRPrice('-50'), 0);
  assert.equal(analyzer.parseTRPrice(NaN), 0);
  assert.equal(analyzer.parseTRPrice(''), 0);
});

test('enrichProduct distinguishes real discount from multi-buy campaign', () => {
  const realDisc = analyzer.enrichProduct({
    id: 1,
    title: 'Zara Keten Gömlek',
    price: 500,
    promotionInfo: { discountedPrice: 300, discountLabel: 'Satıcı İndirimi' }
  });
  assert.equal(realDisc._discountPct, 40);
  assert.equal(realDisc._isRealDiscount, true);
  assert.equal(realDisc._isMultiBuy, false);

  const multiBuy = analyzer.enrichProduct({
    id: 2,
    title: 'Mango Tişört',
    price: 400,
    promotionInfo: { discountedPrice: 300, discountLabel: '2 Al 1 Öde / Çok Al Az Öde' }
  });
  assert.equal(multiBuy._discountPct, 25);
  assert.equal(multiBuy._isMultiBuy, true);
  assert.equal(multiBuy._isRealDiscount, false);
});

test('enrichProduct detects suspicious off-platform contact listings including Turkish dotted İ', () => {
  const suspicious = analyzer.enrichProduct({
    id: 3,
    title: 'Temiz Çanta',
    description: 'Detaylar için whatsapp 0532 111 22 33 yazın',
    price: 1000
  });
  assert.equal(suspicious._isSuspicious, true);

  const ibanUpper = analyzer.enrichProduct({
    id: 301,
    title: 'İBAN ATARIM HAVALE OLUR',
    description: 'İNSTAGRAM üzerinden KAPIDA ÖDEME yapılır',
    price: 900
  });
  assert.equal(ibanUpper._isSuspicious, true);

  const clean = analyzer.enrichProduct({
    id: 4,
    title: 'Temiz Çanta',
    description: 'Sadece 2 kez kullanıldı, kutusu duruyor.',
    price: 1000
  });
  assert.equal(clean._isSuspicious, false);
});

test('computeDealScores ignores <= 15 TL placeholders and uses basePrice for multi-buy', () => {
  const items = [
    analyzer.enrichProduct({ id: 9, title: 'Temsili', price: 1 }),
    analyzer.enrichProduct({ id: 10, title: 'A', price: 1000 }),
    analyzer.enrichProduct({ id: 11, title: 'B', price: 1000 }),
    analyzer.enrichProduct({
      id: 12,
      title: 'C Çok Al',
      price: 1000,
      promotionInfo: { discountedPrice: 500, discountLabel: '3 Al 2 Öde' }
    }),
    analyzer.enrichProduct({ id: 13, title: 'D Gerçek Fırsat', price: 500 })
  ];
  const median = analyzer.computeDealScores(items);
  assert.equal(median, 1000);
  assert.equal(items[0]._dealScore, 0);
  assert.equal(items[3]._dealScore, 0);
  assert.equal(items[4]._belowMedianPct, 50);
  assert.ok(items[4]._dealScore >= 50);
});

test('computeDealScores isolates category medians on heterogeneous mixed feeds', () => {
  // Mixed homepage feed: 1 cheap book (350 TL) + 4 iPhones (20000 TL) + 2 other categories
  const mixed = [
    analyzer.enrichProduct({ id: 70, title: 'Roman Kitap', price: 350, category: { id: 1, title: 'Kitap' } }),
    analyzer.enrichProduct({ id: 71, title: 'iPhone 15 A', price: 20000, category: { id: 2, title: 'Telefon' } }),
    analyzer.enrichProduct({ id: 72, title: 'iPhone 15 B', price: 20000, category: { id: 2, title: 'Telefon' } }),
    analyzer.enrichProduct({ id: 73, title: 'iPhone 15 C', price: 20000, category: { id: 2, title: 'Telefon' } }),
    analyzer.enrichProduct({ id: 74, title: 'iPhone 15 Fırsat', price: 12000, category: { id: 2, title: 'Telefon' } }),
    analyzer.enrichProduct({ id: 75, title: 'PS5 Konsol', price: 18000, category: { id: 3, title: 'Oyun' } }),
    analyzer.enrichProduct({ id: 76, title: 'Bebek Arabası', price: 9000, category: { id: 4, title: 'Bebek' } })
  ];
  analyzer.computeDealScores(mixed);
  // Book has no 4+ book peers in this mixed feed -> must NOT get a fake 98% below-median deal badge!
  assert.equal(mixed[0]._belowMedianPct, 0);
  assert.equal(mixed[0]._dealScore, 0);
  // Discounted iPhone DOES have 4+ phone peers (median 20000) -> gets real 40% below-median score
  assert.equal(mixed[4]._belowMedianPct, 40);
  assert.ok(mixed[4]._dealScore >= 40);
});

test('isNewerVersion compares semantic versions accurately', () => {
  assert.equal(analyzer.isNewerVersion('1.5.2', '1.5.3'), true);
  assert.equal(analyzer.isNewerVersion('1.5.9', '1.5.10'), true);
  assert.equal(analyzer.isNewerVersion('1.9.0', '2.0.0'), true);
  assert.equal(analyzer.isNewerVersion('2.0.0', '2.0.0'), false);
  assert.equal(analyzer.isNewerVersion('2.0.0', '1.9.9'), false);
});

test('enrichProduct extracts colours array and detects inactive sellers without substring false positives', () => {
  const item = analyzer.enrichProduct({
    id: 21,
    title: 'Vintage Ceket',
    price: 900,
    colours: [{ title: 'Lacivert' }, { title: 'Beyaz' }],
    owner: { nickname: 'eski', lastActiveDate: '3 ay önce' }
  });
  assert.deepEqual([...item._colors], ['Lacivert', 'Beyaz']);
  assert.equal(item._isInactiveSeller, true);

  const days45 = analyzer.enrichProduct({
    id: 23,
    title: 'Eski İlan',
    price: 600,
    owner: { nickname: 'eski2', lastActiveDate: '45 gün önce' }
  });
  assert.equal(days45._isInactiveSeller, true);

  const falsePosGuard = analyzer.enrichProduct({
    id: 24,
    title: 'Yeni İlan',
    price: 600,
    owner: { nickname: 'ayşe_yılmaz', lastActiveDate: 'ayşe yılmaz 5 gün önce aktif' }
  });
  assert.equal(falsePosGuard._isInactiveSeller, false);

  const active = analyzer.enrichProduct({
    id: 22,
    title: 'Aktif Ürün',
    price: 400,
    colours: [{ title: 'Siyah' }],
    owner: { nickname: 'yeni', lastActiveDate: '15 dakika önce' }
  });
  assert.equal(active._isInactiveSeller, false);

  const facets = analyzer.extractFacets([item, active]);
  assert.equal(facets.colors.length, 3);

  const filtered = analyzer.filterAndSortItems([item, active], {
    minDiscount: 0,
    hideInactive: true,
    color: 'Siyah',
    keyword: '',
    exclude: '',
    sort: 'API'
  }, new Map(), new Set());
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 22);
});

test('filterAndSortItems supports multi-word AND, OR groups, Turkish case, and live saved price drop merge', () => {
  const a = analyzer.enrichProduct({
    id: 41,
    title: 'Zara Hakiki Keten Gömlek',
    description: 'Etiketli yeni sezon',
    brand: { title: 'Zara' },
    price: 750,
    owner: { nickname: 'SaticiBir' }
  });
  const b = analyzer.enrichProduct({
    id: 42,
    title: 'Massimo Dutti İpek Bluz',
    description: 'Tertemiz',
    brand: { title: 'Massimo Dutti' },
    price: 900,
    owner: { nickname: 'EngelliSatici' }
  });

  // Multi-word AND across non-adjacent words
  const andRes = analyzer.filterAndSortItems([a, b], {
    minDiscount: 0,
    keyword: 'zara keten etiketli',
    exclude: '',
    sort: 'API'
  }, new Map(), new Set());
  assert.equal(andRes.length, 1);
  assert.equal(andRes[0].id, 41);

  // OR group with '|' + blocked seller in Turkish lowercase
  const orRes = analyzer.filterAndSortItems([a, b], {
    minDiscount: 0,
    keyword: 'keten | ipek',
    exclude: '',
    sort: 'PRICE_ASC'
  }, new Map(), new Set(['engellisatici']));
  assert.equal(orRes.length, 1);
  assert.equal(orRes[0].id, 41);

  // Saved items merge live item & compute _priceDroppedFrom
  const savedMap = new Map([
    [41, { id: 41, title: 'Zara Hakiki Keten Gömlek', _finalPrice: 950, _initialSavedPrice: 950 }]
  ]);
  const favRes = analyzer.filterAndSortItems([a], {
    minDiscount: 0,
    onlySaved: true,
    keyword: '',
    exclude: '',
    sort: 'DEAL_DESC'
  }, savedMap, new Set());
  assert.equal(favRes.length, 1);
  assert.equal(favRes[0]._finalPrice, 750);
  assert.equal(favRes[0]._priceDroppedFrom, 950);
});

test('enrichProduct and filters handle vacation, superSeller, fastShip, video, and originality', () => {
  const vac = analyzer.enrichProduct({
    id: 31,
    title: 'Tatilde Ürün',
    price: 500,
    owner: { nickname: 'tatilci', vacationMode: true, lastActiveDate: '1 saat önce' }
  });
  const pro = analyzer.enrichProduct({
    id: 32,
    title: 'Süper Orijinal',
    price: 1200,
    isSuperSeller: true,
    hasVideo: true,
    originalityVerified: true,
    sellerBadges: [{ name: 'Ort. 24 Saatte Kargolar', type: 'ORDER_TO_CARGO' }],
    owner: { nickname: 'pro', vacationMode: false, lastActiveDate: '2 dakika önce' }
  });

  assert.equal(vac._isVacation, true);
  assert.equal(pro._isSuperSeller, true);
  assert.equal(pro._hasFastShip, true);
  assert.equal(pro._hasVideo, true);
  assert.equal(pro._isOriginal, true);

  const out = analyzer.filterAndSortItems([vac, pro], {
    minDiscount: 0,
    hideInactive: true,
    onlyTrustedSeller: true,
    onlyVerifiedOrVideo: true,
    keyword: '',
    exclude: '',
    sort: 'API'
  }, new Map(), new Set());

  assert.equal(out.length, 1);
  assert.equal(out[0].id, 32);
});
