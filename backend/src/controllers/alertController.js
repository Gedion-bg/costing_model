const db = require('../config/database');

const alertController = {
  /**
   * GET /api/v1/alerts/pet-index
   * Returns month-over-month PET resin price change for the primary preform (PF-200).
   */
  async getPetIndexChange(req, res, next) {
    try {
      // Get the latest two distinct monthly prices for PF-200
      const [rows] = await db.query(
        `SELECT price_per_unit, effective_date 
         FROM material_price_history 
         WHERE material_id = (SELECT id FROM material_registry WHERE component_id = 'PF-200')
         ORDER BY effective_date DESC 
         LIMIT 2`
      );

      if (rows.length < 2) {
        return res.json({ changePercent: 0, message: 'Insufficient data for PET index comparison.' });
      }

      const currentPrice = parseFloat(rows[0].price_per_unit);
      const previousPrice = parseFloat(rows[1].price_per_unit);
      const changePercent = ((currentPrice - previousPrice) / previousPrice) * 100;

      let alertActive = false;
      let message = '';
      if (Math.abs(changePercent) >= 3) {
        alertActive = true;
        message = `Preform (PET) price has ${changePercent > 0 ? 'increased' : 'decreased'} by ${Math.abs(changePercent).toFixed(1)}% this month. ${changePercent > 0 ? 'Consider reviewing selling prices.' : 'Opportunity to negotiate supplier contract.'}`;
      }

      res.json({
        changePercent: parseFloat(changePercent.toFixed(2)),
        alertActive,
        message,
        currentPrice,
        previousPrice,
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = alertController;