require('dotenv').config();
const costingEngine = require('../src/services/costingEngine');
const db = require('../src/config/database');
const fs = require('fs');

const MONTHS = ['2026-01-01', '2026-02-01', '2026-03-01'];

async function captureExpected() {
  const skus = await db.query('SELECT id, sku_code FROM sku_master ORDER BY sku_code');
  const skuMap = {};
  skus[0].forEach(s => { skuMap[s.sku_code] = s.id; });

  const expected = {};
  for (const period of MONTHS) {
    expected[period] = {};
    for (const [code, skuId] of Object.entries(skuMap)) {
      const result = await costingEngine.calculateSKUCost(skuId, period);
      expected[period][code] = parseFloat(result.total_cost.toFixed(4));
    }
  }

  console.log(JSON.stringify(expected, null, 2));
  fs.writeFileSync('expected_costs.json', JSON.stringify(expected, null, 2));
  console.log('\n✅ Saved to expected_costs.json');
  await db.end();
}

captureExpected();