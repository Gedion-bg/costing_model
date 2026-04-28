require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const costingEngine = require('../src/services/costingEngine');
const db = require('../src/config/database');
const logger = require('../src/config/logger');

const period = process.argv[2];
if (!period) {
  console.error('Usage: node scripts/saveAllocations.js <YYYY-MM-01>');
  process.exit(1);
}

async function saveAllocations() {
  try {
    // Calculate costs for all SKUs
    const results = await costingEngine.calculateAllSKUCosts(period);
    
    // Save each SKU's allocation (using system user ID 0)
    for (const cost of results) {
      await costingEngine.saveCostAllocation(cost.sku_id, period, cost.breakdown, 0);
      console.log(`✅ Saved allocation for SKU ${cost.sku_id} (${cost.sku_code})`);
    }
    
    console.log(`\n🎉 Allocations saved for period ${period}`);
  } catch (err) {
    logger.error('Failed to save allocations:', err);
    console.error('❌ Error:', err.message);
  } finally {
    await db.end();
  }
}

saveAllocations();
