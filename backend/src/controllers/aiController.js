const nlgService = require('../services/nlgService');
const costingEngine = require('../services/costingEngine');

// Helper functions (defined outside the controller)
function calcMargin(cost) {
  const prices = { '2.0L': 6.50, '1.2L': 4.80, '0.6L': 3.10, '0.35L': 2.60 };
  const price = prices[cost.sku_code] || cost.total_cost * 1.25;
  return ((price - cost.total_cost) / price) * 100;
}

function calcMaterialDelta(curr, prior) {
  const currDM = curr.reduce((s, c) => s + c.breakdown.direct_material, 0);
  const priorDM = prior.reduce((s, c) => s + c.breakdown.direct_material, 0);
  return priorDM ? ((currDM - priorDM) / priorDM) * 100 : 0;
}

function calcVolumeDelta(curr, prior) {
  const currVol = curr.reduce((s, c) => s + c.volume, 0);
  const priorVol = prior.reduce((s, c) => s + c.volume, 0);
  return priorVol ? ((currVol - priorVol) / priorVol) * 100 : 0;
}

const aiController = {
  async getSummary(req, res, next) {
    try {
      const period = req.query.period || new Date().toISOString().slice(0, 7) + '-01';
      const priorPeriod = new Date(period);
      priorPeriod.setMonth(priorPeriod.getMonth() - 1);
      const priorPeriodStr = priorPeriod.toISOString().slice(0, 7) + '-01';

      const [currentCosts, priorCosts] = await Promise.all([
        costingEngine.calculateAllSKUCosts(period),
        costingEngine.calculateAllSKUCosts(priorPeriodStr),
      ]);

      const currentMargins = currentCosts.map(c => ({
        sku: c.sku_code,
        margin: calcMargin(c),
        volume: c.volume,
      }));
      const priorMargins = priorCosts.map(c => ({
        sku: c.sku_code,
        margin: calcMargin(c),
        volume: c.volume,
      }));

      const materialDelta = calcMaterialDelta(currentCosts, priorCosts);
      const volumeDelta = calcVolumeDelta(currentCosts, priorCosts);

      const summary = nlgService.generateSummary({
        currentMargins,
        priorMargins,
        materialCostDelta: materialDelta,
        volumeDelta: volumeDelta,
      });

      res.json({ period, summary, generated_at: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = aiController;