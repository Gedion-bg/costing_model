#!/usr/bin/env node
/**
 * Week 19: UAT Variance Script
 * 
 * Purpose: Compares the Costing Engine's output for a given period against
 *          the official audit baseline (from Excel). Calculates individual
 *          and portfolio‑weighted variance. Exits with code 0 if <1%.
 * 
 * Usage: node scripts/uat_variance.js --period=2026-03-01 [--baseline=baseline.json]
 */

require('dotenv').config();
const costingEngine = require('../src/services/costingEngine');
const db = require('../src/config/database');
const { Decimal } = require('../src/utils/decimal');
const fs = require('fs');

// Parse command line arguments
const args = process.argv.slice(2);
const getArg = (name, defaultValue) => {
  const arg = args.find(a => a.startsWith(`--${name}=`));
  return arg ? arg.split('=')[1] : defaultValue;
};

const PERIOD = getArg('period');
if (!PERIOD) {
  console.error('❌ Usage: node scripts/uat_variance.js --period=YYYY-MM-01 [--baseline=baseline.json]');
  process.exit(1);
}

// Default baseline (replace with actual audit values)
const DEFAULT_BASELINE = {
  '2.0L': 5.234,
  '1.2L': 3.891,
  '0.6L': 2.456,
  '0.35L': 2.012,
};

// Volumes for weighting (should come from actual production data or cost_allocations)
const DEFAULT_VOLUMES = {
  '2.0L': 380000,
  '1.2L': 390000,
  '0.6L': 145000,
  '0.35L': 48000,
};

async function runUAT() {
  const baselinePath = getArg('baseline');
  let baseline = DEFAULT_BASELINE;
  let volumes = DEFAULT_VOLUMES;

  if (baselinePath && fs.existsSync(baselinePath)) {
    try {
      const data = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
      baseline = data.costs || data;
      volumes = data.volumes || DEFAULT_VOLUMES;
    } catch (err) {
      console.error('⚠️ Could not parse baseline file. Using defaults.');
    }
  }

  console.log(`\n📊 UAT Variance Analysis – Period: ${PERIOD}\n`);

  const skus = await db.query('SELECT id, sku_code FROM sku_master ORDER BY sku_code');
  const results = [];
  let totalVolume = 0;
  let weightedVarianceSum = new Decimal(0);

  for (const sku of skus[0]) {
    const code = sku.sku_code;
    const auditCost = baseline[code];
    if (auditCost === undefined) {
      console.warn(`⚠️ No audit baseline for ${code}. Skipping.`);
      continue;
    }

    const volume = volumes[code] || 0;
    totalVolume += volume;

    const systemCost = await costingEngine.calculateSKUCost(sku.id, PERIOD);
    const systemUnitCost = systemCost.total_cost;

    const variance = Math.abs((systemUnitCost - auditCost) / auditCost) * 100;
    const pass = variance < 1.0;

    const weightedVariance = new Decimal(variance).times(volume);
    weightedVarianceSum = weightedVarianceSum.plus(weightedVariance);

    results.push({
      sku: code,
      auditCost,
      systemCost: systemUnitCost,
      variancePercent: variance,
      volume,
      pass,
    });

    const status = pass ? '✅' : '❌';
    console.log(`${status} ${code}: Audit ${auditCost.toFixed(4)} | System ${systemUnitCost.toFixed(4)} | Variance ${variance.toFixed(4)}%`);
  }

  const portfolioAvgVariance = totalVolume > 0 ? weightedVarianceSum.div(totalVolume).toNumber() : 0;
  const portfolioPass = portfolioAvgVariance < 1.0;

  console.log('\n--- Summary ---');
  console.log(`Total Volume: ${totalVolume.toLocaleString()} bottles`);
  console.log(`Portfolio Weighted Avg Variance: ${portfolioAvgVariance.toFixed(4)}%`);
  console.log(`UAT Status: ${portfolioPass ? '✅ PASS' : '❌ FAIL'}`);

  // Generate CSV report
  const reportDir = './reports';
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  const reportPath = `${reportDir}/uat_variance_${PERIOD}.csv`;
  const csvRows = ['SKU,Audit Cost,System Cost,Variance%,Volume,Pass'];
  for (const r of results) {
    csvRows.push(`${r.sku},${r.auditCost},${r.systemCost},${r.variancePercent.toFixed(4)},${r.volume},${r.pass}`);
  }
  csvRows.push(`\nPortfolio Weighted Avg, , ,${portfolioAvgVariance.toFixed(4)}%,${totalVolume},${portfolioPass}`);
  fs.writeFileSync(reportPath, csvRows.join('\n'));
  console.log(`\n📄 Report saved to ${reportPath}`);

  await db.end();
  process.exit(portfolioPass ? 0 : 1);
}

runUAT().catch(err => {
  console.error('❌ Script error:', err);
  process.exit(1);
});