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
