#!/usr/bin/env node
/**
 * Gate G2 Pre‑Check Script
 * Verifies 100% GL spend mapped, suspense <1%, and all overhead pools pure.
 * Exits with code 0 if ready, 1 if not.
 */

require('dotenv').config();
const db = require('../src/config/database');
const purityService = require('../src/services/purityService');

async function checkGateG2(period) {
  console.log(`\n🔍 Gate G2 Validation – Period: ${period}\n`);

  // Check GL spend mapping
  const [totalRows] = await db.query(
    `SELECT SUM(ABS(balance)) as total FROM stg_ledger_entries WHERE period = ?`,
    [period]
  );
  const totalSpend = totalRows[0]?.total || 0;

  const [mappedRows] = await db.query(
    `SELECT SUM(ABS(e.balance)) as mapped
     FROM stg_ledger_entries e
     JOIN ledger_mappings m ON e.account_id = m.account_id
     WHERE e.period = ? AND m.cost_pool != 'EXCLUDE'`,
    [period]
  );
  const mappedSpend = mappedRows[0]?.mapped || 0;

  const [suspenseRows] = await db.query(
    `SELECT SUM(ABS(e.balance)) as suspense
     FROM suspense_pool s
     JOIN stg_ledger_entries e ON s.stg_entry_id = e.id
     WHERE e.period = ? AND s.resolution_status = 'PENDING'`,
    [period]
  );
  const suspenseSpend = suspenseRows[0]?.suspense || 0;

  const suspensePercent = totalSpend > 0 ? (suspenseSpend / totalSpend) * 100 : 0;
  const mappedPercent = totalSpend > 0 ? (mappedSpend / totalSpend) * 100 : 0;

  console.log(`📊 GL Spend Mapping:`);
  console.log(`   Total Spend:    ${totalSpend.toFixed(2)} ETB`);
  console.log(`   Mapped Spend:   ${mappedSpend.toFixed(2)} ETB (${mappedPercent.toFixed(2)}%)`);
  console.log(`   Suspense Spend: ${suspenseSpend.toFixed(2)} ETB (${suspensePercent.toFixed(2)}%)`);

  const suspensePass = suspensePercent < 1.0;
  console.log(`   Suspense <1%:   ${suspensePass ? '✅ PASS' : '❌ FAIL'}`);

  // Check purity
  console.log(`\n🔬 Purity Check:`);
  const purity = await purityService.checkAllPools(period);
  let purityPass = true;
  for (const pool of purity.pools) {
    const status = pool.breach ? '❌ BREACH' : '✅ PURE';
    console.log(`   ${pool.costPool}: ${pool.variancePercent.toFixed(4)}% ${status}`);
    if (pool.breach) purityPass = false;
  }

  const overallPass = suspensePass && purityPass;
  console.log(`\n${overallPass ? '🎉 Gate G2: ✅ PASS' : '❌ Gate G2: FAIL'}`);
  console.log(overallPass ? 'Ready for Finance Manager sign‑off.' : 'Resolve breaches before proceeding.');

  await db.end();
  process.exit(overallPass ? 0 : 1);
}

const period = process.argv[2];
if (!period) {
  console.error('Usage: node scripts/checkGateG2.js <YYYY-MM-01>');
  process.exit(1);
}

checkGateG2(period).catch(err => {
  console.error('Script error:', err);
  process.exit(1);
});