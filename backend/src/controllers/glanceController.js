const db = require('../config/database');
const costingEngine = require('../services/costingEngine');
// const spcService = require('../services/spcService'); // Commented out until fully implemented

const glanceController = {
  async getGlanceData(req, res, next) {
    try {
      const period = new Date().toISOString().slice(0, 7) + '-01';
      
      // Portfolio average margin
      const skus = await db.query('SELECT id, sku_code FROM sku_master WHERE is_active = TRUE');
      const costs = await costingEngine.calculateAllSKUCosts(period);
      
      let totalMargin = 0, totalVolume = 0;
      let biggestMover = { sku: null, change: 0 };
      
      for (const sku of skus[0]) {
        const cost = costs.find(c => c.sku_id === sku.id) || {};
        const totalCost = cost.total_cost || 0;
        // Placeholder selling price – fetch from master data in production
        const sellingPrice = 6.50;
        const margin = ((sellingPrice - totalCost) / sellingPrice) * 100;
        const volume = cost.volume || 1000;
        totalMargin += margin * volume;
        totalVolume += volume;
        
        // Compare with prior month for biggest mover
        const priorPeriod = new Date(period);
        priorPeriod.setMonth(priorPeriod.getMonth() - 1);
        const priorCost = await costingEngine.calculateSKUCost(sku.id, priorPeriod.toISOString().slice(0,7)+'-01');
        const priorTotalCost = priorCost.total_cost || 0;
        const change = totalCost - priorTotalCost;
        if (Math.abs(change) > Math.abs(biggestMover.change)) {
          biggestMover = { sku: sku.sku_code, change };
        }
      }
      
      const avgMargin = totalVolume ? totalMargin / totalVolume : 0;
      
      // Temporary mock: spcService is not fully implemented yet
      // Replace with actual call when ready: const anomalies = await spcService.getPendingAnomalies(5);
      const anomalies = [];
      const hasCritical = anomalies.some(a => a.severity === 'CRITICAL');
      
      res.json({
        portfolioMargin: avgMargin,
        biggestMover: biggestMover.sku,
        biggestMoverChange: biggestMover.change,
        crisisAlert: hasCritical,
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = glanceController;