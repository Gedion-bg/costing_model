/**
 * Natural Language Generation (NLG) Service
 * Template‑based executive summary generation. No hallucination risk.
 */

const { Decimal } = require('../utils/decimal');

class NLGService {
  generateSummary(data) {
    const { currentMargins, priorMargins, materialCostDelta, volumeDelta } = data;
    const sentences = [];

    const avgMargin = this.calculateWeightedAverage(currentMargins);
    const priorAvgMargin = this.calculateWeightedAverage(priorMargins);
    const marginChange = avgMargin - priorAvgMargin;

    // Overall health
    if (avgMargin >= 18) {
      sentences.push(`Portfolio margins are healthy at ${avgMargin.toFixed(1)}%.`);
    } else if (avgMargin >= 12) {
      sentences.push(`Portfolio margins are stable at ${avgMargin.toFixed(1)}%.`);
    } else {
      sentences.push(`⚠️ Portfolio margins are under pressure at ${avgMargin.toFixed(1)}%.`);
    }

    // Trend
    if (Math.abs(marginChange) >= 0.5) {
      const direction = marginChange > 0 ? 'increased' : 'decreased';
      sentences.push(`Compared to last period, overall margin has ${direction} by ${Math.abs(marginChange).toFixed(1)} percentage points.`);
    }

    // Biggest mover
    const biggestMover = this.findBiggestMover(currentMargins, priorMargins);
    if (biggestMover) {
      const driver = this.identifyDriver(biggestMover, materialCostDelta, volumeDelta);
      sentences.push(`${biggestMover.sku} margin ${biggestMover.direction} by ${biggestMover.delta.toFixed(1)}%, driven primarily by ${driver}.`);
    }

    // Recommendations
    if (avgMargin < 14) {
      sentences.push(`Consider reviewing ex‑factory pricing for underperforming SKUs.`);
    }
    if (materialCostDelta > 5) {
      sentences.push(`Material costs have risen ${materialCostDelta.toFixed(1)}% — evaluate supplier contracts.`);
    }

    return sentences.join(' ');
  }

  calculateWeightedAverage(margins) {
    let totalWeighted = new Decimal(0);
    let totalVolume = 0;
    margins.forEach(m => {
      totalWeighted = totalWeighted.plus(new Decimal(m.margin).times(m.volume));
      totalVolume += m.volume;
    });
    return totalVolume > 0 ? totalWeighted.div(totalVolume) : new Decimal(0);
  }

  findBiggestMover(current, prior) {
    let maxDelta = 0;
    let mover = null;
    const currMap = new Map(current.map(c => [c.sku, c]));
    const priorMap = new Map(prior.map(p => [p.sku, p]));
    for (const [sku, curr] of currMap) {
      const pri = priorMap.get(sku);
      if (!pri) continue;
      const delta = curr.margin - pri.margin;
      if (Math.abs(delta) > maxDelta) {
        maxDelta = Math.abs(delta);
        mover = { sku, delta: Math.abs(delta), direction: delta > 0 ? 'increased' : 'decreased' };
      }
    }
    return mover;
  }

  identifyDriver(skuMover, materialDelta, volumeDelta) {
    if (skuMover.sku === '2.0L' && materialDelta > 2) return 'resin price movement';
    if (volumeDelta < -10) return 'lower production volume';
    return 'changes in overhead allocation';
  }
}

module.exports = new NLGService();