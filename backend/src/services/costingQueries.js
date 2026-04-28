const db = require('../config/database');

/**
 * Fetch all data needed for costing a specific SKU in a given period.
 * Returns BOM items with current material prices, GL balances for the period,
 * machine minutes, production volume, and channel distribution weights.
 */
const costingQueries = {
  /**
   * Get BOM items with current material prices for a SKU
   */
  async getBOMWithPrices(skuId) {
    const [rows] = await db.query(
      `SELECT 
        b.id AS bom_id,
        b.quantity_required,
        b.unit,
        b.wastage_buffer,
        m.id AS material_id,
        m.component_id,
        m.component_name,
        m.base_unit_cost,
        m.currency_code,
        m.unit AS material_unit
      FROM bom_definitions b
      JOIN material_registry m ON b.material_id = m.id
      WHERE b.sku_id = $1 
        AND m.effective_date <= CURRENT_DATE 
        AND (m.expiry_date IS NULL OR m.expiry_date >= CURRENT_DATE)`,
      [skuId]
    );
    return rows;
  },

  /**
   * Get GL balances for a given period, mapped to cost pools
   */
  async getGLBalancesForPeriod(period) {
    const [rows] = await db.query(
      `SELECT 
        g.account_id,
        g.balance,
        m.cost_pool,
        m.allocation_driver
      FROM gl_balances g
      JOIN ledger_mappings m ON g.account_id = m.account_id
      WHERE g.period = $1 
        AND m.cost_pool != 'EXCLUDE'
        AND m.is_active = TRUE`,
      [period]
    );
    return rows;
  },

  /**
   * Get machine minutes per SKU for the period.
   * In production, this comes from production_logs.
   * For initial implementation, we calculate from volume and BPH.
   */
  async getMachineMinutes(skuId, period) {
    const [skuRows] = await db.query(
      'SELECT bph FROM sku_master WHERE id = $1',
      [skuId]
    );
    const bph = skuRows[0]?.bph || 0;
    
    // Get production volume from cost_allocations (DL amount used as volume proxy)
    const [volRows] = await db.query(
      `SELECT SUM(allocated_amount) as volume 
       FROM cost_allocations 
       WHERE sku_id = $1 AND period = $2 AND cost_pool = 'DL'`,
      [skuId, period]
    );
    const volume = volRows[0]?.volume || 0;
    const machineMinutes = volume > 0 ? (volume / bph) * 60 : 0;
    
    return { machineMinutes, volume };
  },

  /**
   * Get changeover minutes for the period (placeholder)
   */
  async getChangeoverMinutes(period) {
    const [rows] = await db.query(
      `SELECT COUNT(DISTINCT sku_id) * 60 AS total_changeover_minutes
       FROM cost_allocations
       WHERE period = $1`,
      [period]
    );
    return rows[0]?.total_changeover_minutes || 0;
  },

  /**
   * Get total machine minutes across all SKUs for overhead allocation
   */
  async getTotalMachineMinutes(period) {
    const [rows] = await db.query(
      `SELECT SUM(allocated_amount / s.bph * 60) AS total_minutes
       FROM cost_allocations ca
       JOIN sku_master s ON ca.sku_id = s.id
       WHERE ca.period = $1 AND ca.cost_pool = 'DL'`,
      [period]
    );
    return rows[0]?.total_minutes || 0;
  },

  /**
   * Get channel distribution weights per SKU
   * PRD defaults: Wholesale 80%, Retail 10%, Institutional 10%
   * Weight factors: Wholesale=1.0, Retail=3.0, Institutional=2.0
   */
  async getChannelWeights(skuId) {
    // In production, fetch actual sales mix from order data
    return {
      wholesale: 0.80 * 1.0,
      retail: 0.10 * 3.0,
      institutional: 0.10 * 2.0,
      totalWeight: (0.80 * 1.0) + (0.10 * 3.0) + (0.10 * 2.0),
    };
  },

  /**
   * Get SKU master data (BPH, preform weight)
   */
  async getSKU(skuId) {
    const [rows] = await db.query(
      'SELECT * FROM sku_master WHERE id = $1',
      [skuId]
    );
    return rows[0];
  },

  /**
   * Get all active SKUs
   */
  async getAllSKUs() {
    const [rows] = await db.query(
      'SELECT * FROM sku_master WHERE is_active = TRUE ORDER BY id'
    );
    return rows;
  },
};

module.exports = costingQueries;