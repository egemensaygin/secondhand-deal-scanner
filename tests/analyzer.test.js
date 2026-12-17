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

test('parseTRPrice parses Turkish and dot-decimal formatted prices', () => {
  assert.equal(analyzer.parseTRPrice('1.250,50 TL'), 1250.5);
  assert.equal(analyzer.parseTRPrice('499 TL'), 499);
  assert.equal(analyzer.parseTRPrice('499.90'), 499.9);
  assert.equal(analyzer.parseTRPrice('1.250'), 1250);
  assert.equal(analyzer.parseTRPrice(350), 350);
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

test('enrichProduct detects suspicious off-platform contact listings', () => {
  const suspicious = analyzer.enrichProduct({
    id: 3,
    title: 'Temiz Çanta',
    description: 'Detaylar için whatsapp 0532 111 22 33 yazın',
    price: 1000
  });
  assert.equal(suspicious._isSuspicious, true);

  const clean = analyzer.enrichProduct({
    id: 4,
    title: 'Temiz Çanta',
    description: 'Sadece 2 kez kullanıldı, kutusu duruyor.',
    price: 1000
  });
  assert.equal(clean._isSuspicious, false);
});

test('computeDealScores scores items below median price', () => {
  const items = [
    analyzer.enrichProduct({ id: 10, title: 'A', price: 1000 }),
    analyzer.enrichProduct({ id: 11, title: 'B', price: 1000 }),
    analyzer.enrichProduct({ id: 12, title: 'C', price: 1000 }),
    analyzer.enrichProduct({ id: 13, title: 'D', price: 500 })
  ];
  const median = analyzer.computeDealScores(items);
  assert.equal(median, 1000);
  assert.equal(items[3]._belowMedianPct, 50);
  assert.ok(items[3]._dealScore >= 50);
  assert.equal(items[0]._belowMedianPct, 0);
});

test('isNewerVersion compares semantic versions accurately', () => {
  assert.equal(analyzer.isNewerVersion('1.5.2', '1.5.3'), true);
  assert.equal(analyzer.isNewerVersion('1.5.9', '1.5.10'), true);
  assert.equal(analyzer.isNewerVersion('1.5.3', '1.6.0'), true);
  assert.equal(analyzer.isNewerVersion('1.5.3', '1.5.3'), false);
  assert.equal(analyzer.isNewerVersion('1.6.0', '1.5.9'), false);
});

test('enrichProduct extracts colours array and detects inactive sellers', () => {
  const item = analyzer.enrichProduct({
    id: 21,
    title: 'Vintage Ceket',
    price: 900,
    colours: [{ title: 'Lacivert' }, { title: 'Beyaz' }],
    owner: { nickname: 'eski', lastActiveDate: '3 ay önce' }
  });
  assert.deepEqual([...item._colors], ['Lacivert', 'Beyaz']);
  assert.equal(item._isInactiveSeller, true);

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
