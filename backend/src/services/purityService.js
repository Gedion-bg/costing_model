const db = require('../config/database');
const { Decimal } = require('../utils/decimal');
const logger = require('../config/logger');

class PurityService {
  /**
   * Check theoretical vs. actual variance for a given period and cost pool.
   */
  async checkPurity(period, costPool) {
    // Get actual GL balance for the cost pool
    const [actualRows] = await db.query(
      `SELECT SUM(ABS(balance)) as total_actual
       FROM gl_balances g
       JOIN ledger_mappings m ON g.account_id = m.account_id
       WHERE g.period = $1 AND m.cost_pool = $2`,
      [period, costPool]
    );
    const actualTotal = new Decimal(actualRows[0]?.total_actual || 0);

    // Get theoretical total from cost allocations
    const [theoreticalRows] = await db.query(
      `SELECT SUM(allocated_amount) as total_theoretical
       FROM cost_allocations
       WHERE period = $1 AND cost_pool = $2`,
      [period, costPool]
    );
    const theoreticalTotal = new Decimal(theoreticalRows[0]?.total_theoretical || 0);

    if (actualTotal.isZero()) {
      return { variancePercent: 0, breach: false, actual: 0, theoretical: 0 };
    }

    const variance = actualTotal.minus(theoreticalTotal).abs();
    const variancePercent = variance.div(actualTotal).times(100).toNumber();
    const breach = variancePercent > 1.0;

    return {
      period,
      costPool,
      actual: actualTotal.toNumber(),
      theoretical: theoreticalTotal.toNumber(),
      variancePercent,
      breach,
    };
  }

  /**
   * Check purity across all cost pools for a period.
   */
  async checkAllPools(period) {
    const pools = ['DL', 'FO', 'SD', 'ADMIN'];
    const results = [];
    let anyBreach = false;

    for (const pool of pools) {
      const result = await this.checkPurity(period, pool);
      results.push(result);
      if (result.breach) anyBreach = true;
    }

    return {
      period,
      pools: results,
      overallPure: !anyBreach,
    };
  }

  /**
   * Log a purity breach to the audit trail.
   */
  async logBreach(period, costPool, variancePercent) {
    logger.warn('PURITY_BREACH', {
      period,
      costPool,
      variancePercent: variancePercent.toFixed(4),
      threshold: '1.0%',
    });

    await db.query(
      `INSERT INTO audit_logs 
       (user_id, user_name, user_role, action_type, target_module, description, old_value, new_value)
       VALUES (0, 'SYSTEM', 'SYSTEM', 'PURITY_BREACH', 'RECONCILIATION', $1, NULL, $2)`,
      [
        `Purity breach detected for ${costPool}`,
        JSON.stringify({ period, costPool, variancePercent }),
      ]
    );
  }
}

module.exports = new PurityService();