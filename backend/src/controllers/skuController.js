const costingEngine = require('../services/costingEngine');
const costingQueries = require('../services/costingQueries');
const { SovereignError } = require('../middleware/errorHandler');

const skuController = {
  /**
   * GET /api/v1/skus
   * List all active SKUs with basic info
   */
  async getAll(req, res, next) {
    try {
      const skus = await costingQueries.getAllSKUs();
      res.json(skus);
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/skus/:id
   * Get single SKU by ID
   */
  async getById(req, res, next) {
    try {
      const sku = await costingQueries.getSKU(req.params.id);
      if (!sku) {
        throw new SovereignError('SKU not found', 404);
      }
      res.json(sku);
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/skus/:id/cost
   * Get detailed cost breakdown for a SKU
   */
  async getCostBreakdown(req, res, next) {
    try {
      const skuId = req.params.id;
      const period = req.query.period || new Date().toISOString().slice(0, 7) + '-01';
      const shockIndex = parseFloat(req.query.shockIndex) || 0;

      const cost = await costingEngine.calculateSKUCost(skuId, period, { shockIndex });
      res.json(cost);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = skuController;