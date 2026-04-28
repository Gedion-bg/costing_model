/**
 * Week 9: Truth Tests – Gate G1 Validation
 * 
 * Purpose: Uses the CostingEngine to calculate costs for all SKUs across 3 months
 * and compares against a hardcoded EXPECTED_COSTS object (to be replaced with actual
 * Excel audit values). Outputs a CSV variance report. Exits with code 1 if any
 * variance > 0.5%.
 * 
 * Usage: node scripts/runTruthTests.js
 */

require('dotenv').config();
const costingEngine = require('../src/services/costingEngine');
const db = require('../src/config/database');
const { Decimal } = require('../src/utils/decimal');
const fs = require('fs');
const path = require('path');

const MONTHS = ['2026-01-01', '2026-02-01', '2026-03-01'];
const SKU_CODES = ['2.0L', '1.2L', '0.6L', '0.35L'];

// Expected baseline from Excel (manually calculated or provided by Finance Manager)
// These are placeholder values; replace with actual audit numbers.
const EXPECTED_COSTS = {
  '2026-01-01': {
    '0.35L': 12.0794,
    '0.6L': 6.2652,
    '1.2L': 5.6568,
    '2.0L': 7.1526,
  },
  '2026-02-01': {
    '0.35L': 11.6696,
    '0.6L': 6.0324,
    '1.2L': 5.587,
    '2.0L': 7.0395,
  },
  '2026-03-01': {
    '0.35L': 12.5199,
    '0.6L': 6.4114,
    '1.2L': 5.7277,
    '2.0L': 7.2711,
  },
};

async function runTruthTests() {
  const results = [];
  const skus = await db.query('SELECT id, sku_code FROM sku_master ORDER BY sku_code');
  const skuMap = {};
  skus[0].forEach(s => { skuMap[s.sku_code] = s.id; });

  console.log('🔍 Running Truth Tests...\n');

  let anyFailure = false;

  for (const period of MONTHS) {
    console.log(`📅 Period: ${period}`);
    for (const code of SKU_CODES) {
      const skuId = skuMap[code];
      const expected = EXPECTED_COSTS[period]?.[code];
      if (expected === undefined) {
        console.warn(`⚠️ No expected cost defined for ${code} in ${period}`);
        continue;
      }

      const engineResult = await costingEngine.calculateSKUCost(skuId, period);
      const actual = engineResult.total_cost;
      
      const variance = Math.abs((actual - expected) / expected) * 100;
      const pass = variance < 0.5;
      
      if (!pass) anyFailure = true;

      results.push({
        period,
        sku: code,
        expected,
        actual,
        variancePercent: variance.toFixed(4),
        pass,
      });

      const status = pass ? '✅' : '❌';
      console.log(`  ${status} ${code}: Expected ${expected.toFixed(4)} | Actual ${actual.toFixed(4)} | Variance ${variance.toFixed(4)}%`);
    }
    console.log('');
  }

  // Generate CSV report
  const reportsDir = path.join(__dirname, '../reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const csvRows = ['Period,SKU,Expected,Actual,Variance%,Pass'];
  for (const r of results) {
    csvRows.push(`${r.period},${r.sku},${r.expected},${r.actual},${r.variancePercent},${r.pass}`);
  }
  const csvContent = csvRows.join('\n');
  const reportPath = path.join(reportsDir, 'variance_report.csv');
  fs.writeFileSync(reportPath, csvContent);
  console.log(`📄 Report saved to ${reportPath}`);

  // Summary
  const failed = results.filter(r => !r.pass);
  if (failed.length === 0) {
    console.log('\n🎉 ALL TESTS PASSED! Variance <0.5% for all SKUs.');
    process.exit(0);
  } else {
    console.log(`\n⚠️ ${failed.length} test(s) FAILED. Review discrepancies.`);
    process.exit(1);
  }
}

runTruthTests().catch(err => {
  console.error('❌ Truth test execution failed:', err);
  process.exit(1);
});