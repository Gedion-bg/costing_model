const costingEngine = require('../services/costingEngine');
const { SovereignError } = require('../middleware/errorHandler');
const logger = require('../config/logger');
const { Decimal } = require('../utils/decimal');
const db = require('../config/database'); // Added for selling price enrichment

const simulationController = {
  /**
   * POST /api/v1/simulate/shock
   * Simulate material price shock across all SKUs or a single SKU.
   */
  async shock(req, res, next) {
    try {
      const { shockIndex = 0, skuId, period } = req.body;
      const targetPeriod = period || new Date().toISOString().slice(0, 7) + '-01';

      let result;
      if (skuId) {
        result = await costingEngine.calculateSKUCost(skuId, targetPeriod, { shockIndex });
      } else {
        result = await costingEngine.calculateAllSKUCosts(targetPeriod, { shockIndex });
      }

      // Fetch selling prices for all SKUs to enrich the response
      const [skus] = await db.query('SELECT id, sku_code, selling_price FROM sku_master WHERE is_active = TRUE');
      const priceMap = {};
      skus.forEach(s => { priceMap[s.id] = s.selling_price; });

      const enrich = (item) => ({
        ...item,
        selling_price: priceMap[item.sku_id] || null,
      });

      const enrichedResult = Array.isArray(result) ? result.map(enrich) : enrich(result);

      req.simulationLatency = Array.isArray(result)
        ? result[0]?.calculation_metadata?.calculation_time_ms
        : result.calculation_metadata?.calculation_time_ms;

      logger.audit('SIMULATION_SHOCK', req.user.id, { shockIndex, skuId, period: targetPeriod });

      res.json(enrichedResult);
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/simulate/floor
   * Calculate break-even floor price for a SKU.
   */
  async floorPrice(req, res, next) {
    try {
      const { skuId, period } = req.body;
      if (!skuId) {
        throw new SovereignError('skuId is required', 400);
      }

      const targetPeriod = period || new Date().toISOString().slice(0, 7) + '-01';
      const cost = await costingEngine.calculateSKUCost(skuId, targetPeriod);
      const floorPrice = cost.total_cost;

      logger.audit('FLOOR_PRICE_CALC', req.user.id, { skuId, period: targetPeriod, floorPrice });

      res.json({
        sku_id: skuId,
        period: targetPeriod,
        floor_price: floorPrice,
        formatted_floor_price: new Decimal(floorPrice).toFixed(2),
        unit_cost_breakdown: cost.breakdown,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/simulate/target
   * Calculate target price given desired margin.
   */
  async targetPrice(req, res, next) {
    try {
      const { skuId, targetMargin, period } = req.body;
      if (!skuId) {
        throw new SovereignError('skuId is required', 400);
      }
      if (targetMargin === undefined || targetMargin < 0 || targetMargin >= 1) {
        throw new SovereignError('targetMargin must be between 0 and 1 (exclusive)', 400);
      }

      const targetPeriod = period || new Date().toISOString().slice(0, 7) + '-01';
      const cost = await costingEngine.calculateSKUCost(skuId, targetPeriod);

      const totalCost = new Decimal(cost.total_cost);
      const targetPrice = totalCost.div(new Decimal(1).minus(targetMargin));

      logger.audit('TARGET_PRICE_CALC', req.user.id, {
        skuId,
        period: targetPeriod,
        targetMargin,
        targetPrice: targetPrice.toNumber(),
      });

      res.json({
        sku_id: skuId,
        period: targetPeriod,
        target_margin: targetMargin,
        target_price: targetPrice.toNumber(),
        formatted_target_price: targetPrice.toFixed(2),
        unit_cost: cost.total_cost,
        required_markup_percent: (targetMargin * 100).toFixed(2) + '%',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/simulate/commit
   * Commit a simulation result to the database (CEO only).
   */
  async commit(req, res, next) {
    try {
      const { skuId, period, breakdown } = req.body;
      if (!skuId || !period || !breakdown) {
        throw new SovereignError('skuId, period, and breakdown are required', 400);
      }

      await costingEngine.saveCostAllocation(skuId, period, breakdown, req.user.id);
      await costingEngine.createSnapshot(skuId, period, breakdown);

      logger.audit('SIMULATION_COMMIT', req.user.id, {
        skuId,
        period,
        committed_total:
          breakdown.direct_material +
          breakdown.direct_labor +
          breakdown.factory_overhead +
          breakdown.selling_distribution +
          breakdown.admin_overhead,
      });

      res.json({
        message: 'Cost allocation committed successfully',
        snapshot_created: true,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/simulate/scenarios
   * Return predefined scenario templates.
   */
  async getScenarios(req, res, next) {
    try {
      const scenarios = {
        base: { shockIndex: 0.0, description: 'Current market conditions' },
        moderate: { shockIndex: 0.10, description: '10% resin price increase' },
        severe: { shockIndex: 0.25, description: '25% resin price shock (Red Sea crisis)' },
        optimistic: { shockIndex: -0.05, description: '5% resin price decrease' },
      };
      res.json(scenarios);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = simulationController;