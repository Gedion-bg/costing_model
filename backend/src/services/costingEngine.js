const { Decimal, toDecimal, formatCurrency } = require('../utils/decimal');
const costingQueries = require('./costingQueries');
const db = require('../config/database');
const logger = require('../config/logger');

/**
 * Core Costing Engine for the South Spring Suite.
 * All financial calculations use decimal.js for precision.
 */
class CostingEngine {
  /**
   * Calculate total cost per unit for a specific SKU and period.
   * @param {number} skuId
   * @param {string} period - YYYY-MM-DD (first of month)
   * @param {object} overrides - Optional simulation overrides { shockIndex, priceOverrides }
   * @returns {Promise<Object>} Full cost breakdown
   */
  async calculateSKUCost(skuId, period, overrides = {}) {
    const startTime = Date.now();

    try {
      const [sku, bomItems, glBalances, machineData, channelWeights] = await Promise.all([
        costingQueries.getSKU(skuId),
        costingQueries.getBOMWithPrices(skuId),
        costingQueries.getGLBalancesForPeriod(period),
        costingQueries.getMachineMinutes(skuId, period),
        costingQueries.getChannelWeights(skuId),
      ]);

      if (!sku) {
        throw new Error(`SKU ${skuId} not found`);
      }

      const volume = machineData.volume || 1; // Avoid division by zero
      const machineMinutes = machineData.machineMinutes;
      const totalMachineMinutes = await costingQueries.getTotalMachineMinutes(period);
      const totalChangeoverMinutes = await costingQueries.getChangeoverMinutes(period);
      const totalAllocationBase = totalMachineMinutes + totalChangeoverMinutes;

      // Calculate each cost component
      const shockIndex = overrides.shockIndex || 0;
      const dmTotal = await this.calculateDirectMaterial(bomItems, shockIndex, overrides.priceOverrides);
      const dlTotal = await this.calculateDirectLabour(glBalances, machineMinutes, totalMachineMinutes, volume);
      const foTotal = await this.calculateFactoryOverhead(
        glBalances, machineMinutes, totalChangeoverMinutes, totalAllocationBase, volume
      );
      const sdTotal = await this.calculateSellingDistribution(glBalances, channelWeights, volume);
      const adminTotal = await this.calculateAdminOverhead(glBalances, volume);

      const totalCost = dmTotal.plus(dlTotal).plus(foTotal).plus(sdTotal).plus(adminTotal);

      const calculationTime = Date.now() - startTime;
      logger.debug(`CostingEngine calculated SKU ${skuId} in ${calculationTime}ms`);

      return {
        sku_id: skuId,
        sku_code: sku.sku_code,
        period,
        volume,
        machine_minutes: machineMinutes,
        total_cost: totalCost.toNumber(),
        formatted_total_cost: formatCurrency(totalCost),
        breakdown: {
          direct_material: dmTotal.toNumber(),
          direct_labor: dlTotal.toNumber(),
          factory_overhead: foTotal.toNumber(),
          selling_distribution: sdTotal.toNumber(),
          admin_overhead: adminTotal.toNumber(),
        },
        calculation_metadata: {
          shock_index: shockIndex,
          volume: volume,
          total_machine_minutes: totalMachineMinutes,
          total_changeover_minutes: totalChangeoverMinutes,
          calculation_time_ms: calculationTime,
        },
      };
    } catch (error) {
      logger.error(`CostingEngine failed for SKU ${skuId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Calculate Direct Material cost per unit.
   * DM = Σ (P_i × Q_i) × (1 + ω_i) × (1 + shockIndex) [applies to PET materials]
   * @param {Array} bomItems
   * @param {number} shockIndex
   * @param {Object} priceOverrides
   * @returns {Promise<Decimal>}
   */
  async calculateDirectMaterial(bomItems, shockIndex, priceOverrides = {}) {
    let total = new Decimal(0);

    for (const item of bomItems) {
      let price = toDecimal(item.base_unit_cost);
      
      if (priceOverrides[item.material_id]) {
        price = toDecimal(priceOverrides[item.material_id]);
      }

      // Apply shock index only to PET-based materials (Preforms)
      if (item.component_id?.startsWith('PF-') || item.component_name?.toLowerCase().includes('preform')) {
        price = price.times(1 + shockIndex);
      }

      const quantity = toDecimal(item.quantity_required);
      const wastage = toDecimal(item.wastage_buffer);
      
      const itemCost = price.times(quantity).times(new Decimal(1).plus(wastage));
      total = total.plus(itemCost);
    }

    return total;
  }

  /**
   * Calculate Direct Labour per unit.
   * DL = Total DL cost × (SKU machine minutes / Total machine minutes) / Volume
   */
  async calculateDirectLabour(glBalances, skuMachineMinutes, totalMachineMinutes, volume) {
    const dlBalances = glBalances.filter(b => b.cost_pool === 'DL');
    const totalDL = dlBalances.reduce((sum, b) => sum.plus(toDecimal(b.balance)), new Decimal(0));

    if (totalMachineMinutes === 0 || volume === 0) {
      return new Decimal(0);
    }

    const skuShare = toDecimal(skuMachineMinutes).div(toDecimal(totalMachineMinutes));
    const dlForSku = totalDL.times(skuShare);
    return dlForSku.div(toDecimal(volume));
  }

  /**
   * Calculate Factory Overhead per unit.
   * FO = Total FO × (SKU machine+changeover minutes / Total allocation base) / Volume
   */
  async calculateFactoryOverhead(glBalances, skuMachineMinutes, totalChangeoverMinutes, totalAllocationBase, volume) {
    const foBalances = glBalances.filter(b => b.cost_pool === 'FO');
    const totalFO = foBalances.reduce((sum, b) => sum.plus(toDecimal(b.balance)), new Decimal(0));

    if (totalAllocationBase === 0 || volume === 0) {
      return new Decimal(0);
    }

    const skuAllocationMinutes = toDecimal(skuMachineMinutes).plus(toDecimal(totalChangeoverMinutes));
    const skuShare = skuAllocationMinutes.div(toDecimal(totalAllocationBase));
    const foForSku = totalFO.times(skuShare);
    return foForSku.div(toDecimal(volume));
  }

  /**
   * Calculate Selling & Distribution per unit.
   * SD = Total SD × (SKU Distribution Weight / Total Distribution Weight) / Volume
   */
  async calculateSellingDistribution(glBalances, channelWeights, volume) {
    const sdBalances = glBalances.filter(b => b.cost_pool === 'SD');
    const totalSD = sdBalances.reduce((sum, b) => sum.plus(toDecimal(b.balance)), new Decimal(0));

    if (channelWeights.totalWeight === 0 || volume === 0) {
      return new Decimal(0);
    }

    const skuShare = toDecimal(channelWeights.totalWeight).div(toDecimal(channelWeights.totalWeight));
    const sdForSku = totalSD.times(skuShare);
    return sdForSku.div(toDecimal(volume));
  }

  /**
   * Calculate Admin Overhead per unit.
   * Admin = Total Admin × (SKU Complexity Weight / Total Complexity Weight) / Volume
   * For simplicity, allocate evenly across all SKUs initially.
   */
  async calculateAdminOverhead(glBalances, volume) {
    const adminBalances = glBalances.filter(b => b.cost_pool === 'ADMIN');
    const totalAdmin = adminBalances.reduce((sum, b) => sum.plus(toDecimal(b.balance)), new Decimal(0));

    if (volume === 0) {
      return new Decimal(0);
    }

    const skus = await costingQueries.getAllSKUs();
    const skuCount = skus.length || 1;
    const skuShare = new Decimal(1).div(toDecimal(skuCount));
    
    const adminForSku = totalAdmin.times(skuShare);
    return adminForSku.div(toDecimal(volume));
  }

  /**
   * Batch calculate costs for all SKUs in a period.
   */
  async calculateAllSKUCosts(period, overrides = {}) {
    const skus = await costingQueries.getAllSKUs();
    const results = [];

    for (const sku of skus) {
      const cost = await this.calculateSKUCost(sku.id, period, overrides);
      results.push(cost);
    }

    return results;
  }

  /**
   * Save cost allocation to database (for committing simulation results)
   */
  async saveCostAllocation(skuId, period, breakdown, userId) {
    const poolValues = [
      { pool: 'DM', amount: breakdown.direct_material },
      { pool: 'DL', amount: breakdown.direct_labor },
      { pool: 'FO', amount: breakdown.factory_overhead },
      { pool: 'SD', amount: breakdown.selling_distribution },
      { pool: 'ADMIN', amount: breakdown.admin_overhead },
    ];

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      for (const p of poolValues) {
        await conn.query(
          `INSERT INTO cost_allocations (sku_id, period, cost_pool, allocated_amount, calculation_metadata)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (sku_id, period, cost_pool) DO UPDATE SET 
             allocated_amount = EXCLUDED.allocated_amount, 
             calculation_metadata = EXCLUDED.calculation_metadata`,
          [skuId, period, p.pool, p.amount, JSON.stringify({ committed_by: userId, timestamp: new Date() })]
        );
      }

      await conn.commit();
      logger.audit('COST_ALLOCATION_SAVED', userId, { skuId, period });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Create a monthly snapshot for historical comparison.
   */
  async createSnapshot(skuId, period, breakdown) {
    const totalCost = new Decimal(breakdown.direct_material)
      .plus(breakdown.direct_labor)
      .plus(breakdown.factory_overhead)
      .plus(breakdown.selling_distribution)
      .plus(breakdown.admin_overhead);

    await db.query(
      `INSERT INTO monthly_snapshots 
       (sku_id, snapshot_date, effective_material_cost, effective_labor_cost, 
        effective_overhead_rate, total_unit_cost)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (sku_id, snapshot_date) DO UPDATE SET
         effective_material_cost = EXCLUDED.effective_material_cost,
         effective_labor_cost = EXCLUDED.effective_labor_cost,
         effective_overhead_rate = EXCLUDED.effective_overhead_rate,
         total_unit_cost = EXCLUDED.total_unit_cost`,
      [
        skuId,
        period,
        breakdown.direct_material,
        breakdown.direct_labor,
        breakdown.factory_overhead + breakdown.selling_distribution + breakdown.admin_overhead,
        totalCost.toNumber(),
      ]
    );
  }

  /**
   * Get standard quantity for a given component and production volume (used by variance engine).
   */
  async getStandardQuantity(skuId, componentId, bottlesProduced) {
    const [rows] = await db.query(
      `SELECT quantity_required, wastage_buffer 
       FROM bom_definitions b
       JOIN material_registry m ON b.material_id = m.id
       WHERE b.sku_id = $1 AND m.component_id = $2`,
      [skuId, componentId]
    );
    if (rows.length === 0) return new Decimal(0);
    
    const qtyPerBottle = new Decimal(rows[0].quantity_required);
    const wastage = new Decimal(rows[0].wastage_buffer);
    const stdPerBottle = qtyPerBottle.times(new Decimal(1).plus(wastage));
    
    return stdPerBottle.times(bottlesProduced);
  }

  /**
   * Get standard cost per unit for a component.
   */
  async getStandardPrice(componentId) {
    const [rows] = await db.query(
      `SELECT base_unit_cost FROM material_registry WHERE component_id = $1 AND effective_date <= CURRENT_DATE ORDER BY effective_date DESC LIMIT 1`,
      [componentId]
    );
    return rows.length ? new Decimal(rows[0].base_unit_cost) : new Decimal(0);
  }
}

module.exports = new CostingEngine();