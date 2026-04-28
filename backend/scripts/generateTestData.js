require('dotenv').config();
const db = require('../src/config/database');
const { Decimal } = require('../src/utils/decimal');
const logger = require('../src/config/logger');

const MONTHS = ['2026-01-01', '2026-02-01', '2026-03-01'];

// Fixed monthly overhead values (ETB) – based on PRD ratios
const MONTHLY_GL = {
  // Direct Labour
  '5210': 450000,
  '5220': 75000,
  '5230': 37500,
  // Factory Overhead
  '5310': 180000,
  '5320': 90000,
  '5330': 210000,
  '5340': 30000,
  '5350': 15000,
  '5360': 20000,
  '5370': 25000,
  // Selling & Distribution
  '6110': 120000,
  '6120': 60000,
  '6130': 40000,
  '6140': 80000,
  '6150': 20000,
  // Admin
  '6210': 300000,
  '6220': 25000,
  '6230': 50000,
  '6240': 30000,
  '6250': 40000,
  '6270': 15000,
  '6280': 10000,
  '6290': 5000,
};

// Production volumes per SKU per month (units)
const VOLUMES = {
  '2.0L': [400000, 420000, 380000],
  '1.2L': [400000, 410000, 390000],
  '0.6L': [150000, 160000, 145000],
  '0.35L': [50000, 52000, 48000],
};

// Material prices PER PIECE (or per unit as stored in BOM)
const MATERIAL_PRICES = {
  'PF-200': 2.80,
  'PF-120': 1.95,
  'PF-060': 1.25,
  'PF-035': 0.95,
  'CAP-STD': 0.45,
  'LBL-STD': 0.25,
  'FLM-SHRK': 115.00,  // per kg
  'GLU-STD': 450.00,   // per kg
  'WTR-PUR': 0.15,     // per liter
};

// BOM quantities per bottle (from PRD) for calculating total material cost
const BOM_QUANTITIES = {
  '2.0L': {
    'PF-200': 1.0,
    'CAP-STD': 1.0,
    'LBL-STD': 1.0,
    'WTR-PUR': 2.05,
    'FLM-SHRK': 0.0058,
    'GLU-STD': 0.00012,
  },
  '1.2L': {
    'PF-120': 1.0,
    'CAP-STD': 1.0,
    'LBL-STD': 1.0,
    'WTR-PUR': 1.23,
    'FLM-SHRK': 0.0050,
    'GLU-STD': 0.00012,
  },
  '0.6L': {
    'PF-060': 1.0,
    'CAP-STD': 1.0,
    'LBL-STD': 1.0,
    'WTR-PUR': 0.615,
    'FLM-SHRK': 0.0020,
    'GLU-STD': 0.00008,
  },
  '0.35L': {
    'PF-035': 1.0,
    'CAP-STD': 1.0,
    'LBL-STD': 1.0,
    'WTR-PUR': 0.358,
    'FLM-SHRK': 0.0017,
    'GLU-STD': 0.00008,
  },
};

async function generateTestData() {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Clear existing test data
    await conn.query('DELETE FROM gl_balances WHERE period IN (?, ?, ?)', MONTHS);
    await conn.query('DELETE FROM cost_allocations WHERE period IN (?, ?, ?)', MONTHS);

    // Insert fixed overhead GL balances
    for (const period of MONTHS) {
      for (const [accountId, amount] of Object.entries(MONTHLY_GL)) {
        await conn.query(
          `INSERT INTO gl_balances (account_id, period, balance) 
           VALUES (?, ?, ?) 
           ON DUPLICATE KEY UPDATE balance = VALUES(balance)`,
          [accountId, period, amount]
        );
      }
    }

    // Calculate and insert Raw Materials (5110) for each month
    const [skus] = await conn.query('SELECT id, sku_code FROM sku_master');
    
    for (const period of MONTHS) {
      let totalMaterialCost = 0;
      
      for (const sku of skus) {
        const volumes = VOLUMES[sku.sku_code];
        if (!volumes) continue;
        const monthIdx = MONTHS.indexOf(period);
        const volume = volumes[monthIdx];
        
        // Calculate material cost for this SKU this month
        const bom = BOM_QUANTITIES[sku.sku_code];
        if (!bom) continue;
        
        let skuMaterialCost = 0;
        for (const [componentId, qty] of Object.entries(bom)) {
          const price = MATERIAL_PRICES[componentId] || 0;
          skuMaterialCost += price * qty * volume;
        }
        totalMaterialCost += skuMaterialCost;
        
        // Insert production volume as DL allocation (used by costing engine)
        await conn.query(
          `INSERT INTO cost_allocations (sku_id, period, cost_pool, allocated_amount)
           VALUES (?, ?, 'DL', ?)
           ON DUPLICATE KEY UPDATE allocated_amount = VALUES(allocated_amount)`,
          [sku.id, period, volume]
        );
      }
      
      // Insert 5110 balance
      await conn.query(
        `INSERT INTO gl_balances (account_id, period, balance) 
         VALUES ('5110', ?, ?) 
         ON DUPLICATE KEY UPDATE balance = VALUES(balance)`,
        [period, totalMaterialCost]
      );
    }

    // Update material prices to test values
    for (const [componentId, price] of Object.entries(MATERIAL_PRICES)) {
      await conn.query(
        `UPDATE material_registry 
         SET base_unit_cost = ?, effective_date = '2026-01-01'
         WHERE component_id = ?`,
        [price, componentId]
      );
    }

    await conn.commit();
    logger.info('Test data generated successfully for months: ' + MONTHS.join(', '));
    console.log('✅ Test data generated successfully for', MONTHS);
  } catch (err) {
    await conn.rollback();
    logger.error('Failed to generate test data:', err);
    console.error('❌ Failed to generate test data:', err);
    throw err;
  } finally {
    conn.release();
    await db.end();
  }
}

generateTestData();