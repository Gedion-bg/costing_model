const db = require('../config/database');
const { Decimal } = require('../utils/decimal');
const logger = require('../config/logger');

class SPCService {
  /**
   * Calculate rolling statistics (mean, stddev) for a given variance metric.
   * @param {number} skuId
   * @param {string} componentId - e.g., 'PF-200' or 'USAGE' for aggregate
   * @param {string} varianceType - 'USAGE' or 'PRICE'
   * @param {number} lookbackMonths - Default 6
   */
  async calculateControlLimits(skuId, componentId, varianceType, lookbackMonths = 6) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - lookbackMonths);
    const startPeriod = startDate.toISOString().slice(0, 7) + '-01';
    const endPeriod = endDate.toISOString().slice(0, 7) + '-01';

    let query;
    let params;

    if (varianceType === 'USAGE') {
      query = `
        SELECT usage_variance as value
        FROM variance_summary
        WHERE sku_id = $1 AND component_id = $2 AND period BETWEEN $3 AND $4
        ORDER BY period
      `;
      params = [skuId, componentId, startPeriod, endPeriod];
    } else {
      query = `
        SELECT price_variance as value
        FROM variance_summary
        WHERE sku_id = $1 AND component_id = $2 AND period BETWEEN $3 AND $4
        ORDER BY period
      `;
      params = [skuId, componentId, startPeriod, endPeriod];
    }

    const [rows] = await db.query(query, params);
    if (rows.length < 3) {
      logger.warn(`Insufficient data for SPC: SKU ${skuId}, ${componentId}, ${varianceType}`);
      return null;
    }

    const values = rows.map(r => new Decimal(r.value));
    const mean = values.reduce((sum, v) => sum.plus(v), new Decimal(0)).div(values.length);
    
    const squaredDiffs = values.map(v => v.minus(mean).pow(2));
    const variance = squaredDiffs.reduce((sum, v) => sum.plus(v), new Decimal(0)).div(values.length);
    const stddev = variance.sqrt();

    const ucl = mean.plus(stddev.times(2));
    const lcl = mean.minus(stddev.times(2));
    const uwl = mean.plus(stddev.times(1.5));
    const lwl = mean.minus(stddev.times(1.5));

    return {
      mean: mean.toNumber(),
      stddev: stddev.toNumber(),
      ucl: ucl.toNumber(),
      lcl: lcl.toNumber(),
      uwl: uwl.toNumber(),
      lwl: lwl.toNumber(),
    };
  }

  /**
   * Update control limits in the database for all SKU/component combinations.
   * Should be run monthly after variance_summary is populated.
   */
  async refreshAllControlLimits() {
    const [skus] = await db.query('SELECT id FROM sku_master WHERE is_active = TRUE');
    
    for (const sku of skus) {
      // For each SKU, monitor overall usage and price variance (component_id = 'ALL')
      const usageLimits = await this.calculateControlLimits(sku.id, 'ALL', 'USAGE');
      const priceLimits = await this.calculateControlLimits(sku.id, 'ALL', 'PRICE');

      const today = new Date().toISOString().slice(0, 10);

      if (usageLimits) {
        await db.query(
          `INSERT INTO spc_control_limits 
           (sku_id, component_id, variance_type, calculation_date, lookback_months, mean_value, stddev_value, upper_control_limit, lower_control_limit, upper_warning_limit, lower_warning_limit)
           VALUES ($1, 'ALL', 'USAGE', $2, 6, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (sku_id, component_id, variance_type) DO UPDATE SET
             mean_value = EXCLUDED.mean_value, stddev_value = EXCLUDED.stddev_value,
             upper_control_limit = EXCLUDED.upper_control_limit, lower_control_limit = EXCLUDED.lower_control_limit,
             upper_warning_limit = EXCLUDED.upper_warning_limit, lower_warning_limit = EXCLUDED.lower_warning_limit`,
          [sku.id, today, usageLimits.mean, usageLimits.stddev, usageLimits.ucl, usageLimits.lcl, usageLimits.uwl, usageLimits.lwl]
        );
      }

      if (priceLimits) {
        await db.query(
          `INSERT INTO spc_control_limits 
           (sku_id, component_id, variance_type, calculation_date, lookback_months, mean_value, stddev_value, upper_control_limit, lower_control_limit, upper_warning_limit, lower_warning_limit)
           VALUES ($1, 'ALL', 'PRICE', $2, 6, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (sku_id, component_id, variance_type) DO UPDATE SET
             mean_value = EXCLUDED.mean_value, stddev_value = EXCLUDED.stddev_value,
             upper_control_limit = EXCLUDED.upper_control_limit, lower_control_limit = EXCLUDED.lower_control_limit,
             upper_warning_limit = EXCLUDED.upper_warning_limit, lower_warning_limit = EXCLUDED.lower_warning_limit`,
          [sku.id, today, priceLimits.mean, priceLimits.stddev, priceLimits.ucl, priceLimits.lcl, priceLimits.uwl, priceLimits.lwl]
        );
      }
    }
    logger.info('SPC control limits refreshed for all SKUs');
  }

  /**
   * Check a single variance value against control limits and log anomalies.
   * @param {number} skuId
   * @param {string} componentId
   * @param {string} varianceType
   * @param {string} period - YYYY-MM-01
   * @param {number} actualValue
   */
  async checkAndLogAnomaly(skuId, componentId, varianceType, period, actualValue) {
    const [limits] = await db.query(
      `SELECT * FROM spc_control_limits 
       WHERE sku_id = $1 AND component_id = $2 AND variance_type = $3
       ORDER BY calculation_date DESC LIMIT 1`,
      [skuId, componentId, varianceType]
    );

    if (!limits.length) {
      return null; // No control limits established yet
    }

    const limit = limits[0];
    const actual = new Decimal(actualValue);
    const mean = new Decimal(limit.mean_value);
    const stddev = new Decimal(limit.stddev_value);
    
    const zScore = actual.minus(mean).div(stddev).toNumber();
    const absZ = Math.abs(zScore);

    let severity = null;
    if (absZ >= 3.0) severity = 'CRITICAL';
    else if (absZ >= 2.0) severity = 'ALERT';
    else if (absZ >= 1.5) severity = 'WARNING';

    if (severity) {
      // Check if already logged for this period
      const [existing] = await db.query(
        `SELECT id FROM spc_anomaly_log WHERE sku_id = $1 AND component_id = $2 AND variance_type = $3 AND period = $4`,
        [skuId, componentId, varianceType, period]
      );
      if (existing.length) return severity;

      await db.query(
        `INSERT INTO spc_anomaly_log 
         (sku_id, component_id, variance_type, period, actual_value, expected_mean, stddev_value, z_score, severity)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [skuId, componentId, varianceType, period, actualValue, limit.mean_value, limit.stddev_value, zScore, severity]
      );
      logger.warn(`SPC Anomaly detected: SKU ${skuId}, ${varianceType}, severity ${severity}, z-score ${zScore.toFixed(2)}`);
    }

    return severity;
  }

  /**
   * Scan the most recent month's variance_summary for anomalies.
   * Called after monthly close.
   */
  async scanRecentAnomalies(period) {
    const [rows] = await db.query(
      `SELECT sku_id, component_id, usage_variance, price_variance 
       FROM variance_summary WHERE period = $1`,
      [period]
    );

    for (const row of rows) {
      await this.checkAndLogAnomaly(row.sku_id, row.component_id, 'USAGE', period, row.usage_variance);
      await this.checkAndLogAnomaly(row.sku_id, row.component_id, 'PRICE', period, row.price_variance);
    }

    // Also check aggregate 'ALL' per SKU
    const [aggRows] = await db.query(
      `SELECT sku_id, SUM(usage_variance) as total_usage, SUM(price_variance) as total_price
       FROM variance_summary WHERE period = $1 GROUP BY sku_id`,
      [period]
    );
    for (const row of aggRows) {
      await this.checkAndLogAnomaly(row.sku_id, 'ALL', 'USAGE', period, row.total_usage);
      await this.checkAndLogAnomaly(row.sku_id, 'ALL', 'PRICE', period, row.total_price);
    }
  }

  /**
   * Get pending anomalies for dashboard widget.
   */
  async getPendingAnomalies(limit = 10) {
    const [rows] = await db.query(
      `SELECT a.*, s.sku_code 
       FROM spc_anomaly_log a
       JOIN sku_master s ON a.sku_id = s.id
       WHERE a.acknowledged = FALSE
       ORDER BY a.severity DESC, a.detection_time DESC
       LIMIT $1`,
      [limit]
    );
    return rows;
  }

  /**
   * Acknowledge an anomaly.
   */
  async acknowledgeAnomaly(anomalyId, userId, notes = null) {
    await db.query(
      `UPDATE spc_anomaly_log 
       SET acknowledged = TRUE, acknowledged_by = $1, acknowledged_at = NOW(), notes = $2
       WHERE id = $3`,
      [userId, notes, anomalyId]
    );
  }

  /**
   * Get control chart data for a specific SKU/variance combination.
   */
  async getControlChartData(skuId, componentId, varianceType, months = 12) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    const startPeriod = startDate.toISOString().slice(0, 7) + '-01';
    const endPeriod = endDate.toISOString().slice(0, 7) + '-01';

    let query;
    if (varianceType === 'USAGE') {
      query = `SELECT period, usage_variance as value FROM variance_summary WHERE sku_id = $1 AND component_id = $2 AND period BETWEEN $3 AND $4 ORDER BY period`;
    } else {
      query = `SELECT period, price_variance as value FROM variance_summary WHERE sku_id = $1 AND component_id = $2 AND period BETWEEN $3 AND $4 ORDER BY period`;
    }
    const [values] = await db.query(query, [skuId, componentId, startPeriod, endPeriod]);

    const [limits] = await db.query(
      `SELECT * FROM spc_control_limits WHERE sku_id = $1 AND component_id = $2 AND variance_type = $3 ORDER BY calculation_date DESC LIMIT 1`,
      [skuId, componentId, varianceType]
    );

    return {
      values,
      limits: limits.length ? limits[0] : null,
    };
  }
}

module.exports = new SPCService();